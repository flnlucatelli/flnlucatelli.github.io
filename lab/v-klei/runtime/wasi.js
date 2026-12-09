// A WASI Preview 1 process with arguments and three byte streams. Every run
// receives a new process, a new WebAssembly store and its own Haskell session.
(function (root) {
  'use strict';

  const encoder = new TextEncoder();
  const BADF = 8, INVAL = 28, SPIPE = 70;
  const MAX_OUTPUT_BYTES = 512 * 1024;

  class Exit {
    constructor(code) { this.code = code; }
  }

  function runTarget(module, program, check = false) {
    const argv = (check ? ['kar-target', 'check', '-'] : ['kar-target', '-'])
      .map(arg => encoder.encode(arg + '\0'));
    const input = encoder.encode(program);
    const streams = [null, [], []];
    let readOffset = 0, outputBytes = 0, instance;
    const memory = () => new Uint8Array(instance.exports.memory.buffer);
    const words = () => new DataView(instance.exports.memory.buffer);
    const u32 = (ptr, n) => words().setUint32(ptr, n, true);
    const u64 = (ptr, n) => words().setBigUint64(ptr, n, true);
    const standard = fd => fd === 0 || fd === 1 || fd === 2;
    const clear = (ptr, n) => memory().fill(0, ptr, ptr + n);

    function nanoseconds(clock) {
      if (clock === 0) return BigInt(Date.now()) * 1000000n;
      return BigInt(Math.floor(performance.now() * 1000000));
    }

    const wasi = {
      args_sizes_get(count, size) {
        u32(count, argv.length);
        u32(size, argv.reduce((sum, arg) => sum + arg.length, 0));
        return 0;
      },
      args_get(addresses, data) {
        for (const arg of argv) {
          u32(addresses, data);
          memory().set(arg, data);
          addresses += 4;
          data += arg.length;
        }
        return 0;
      },
      environ_sizes_get(count, size) { u32(count, 0); u32(size, 0); return 0; },
      environ_get() { return 0; },
      clock_time_get(clock, precision, result) {
        if (clock < 0 || clock > 3) return INVAL;
        u64(result, nanoseconds(clock));
        return 0;
      },
      fd_fdstat_get(fd, stat) {
        if (!standard(fd)) return BADF;
        clear(stat, 24);
        memory()[stat] = 2; // __WASI_FILETYPE_CHARACTER_DEVICE
        // FD_READ or FD_WRITE, POLL_FD_READWRITE and FD_FILESTAT_GET.
        u64(stat + 8, (fd === 0 ? 2n : 64n) | (1n << 27n) | (1n << 21n));
        return 0;
      },
      fd_filestat_get(fd, stat) {
        if (!standard(fd)) return BADF;
        clear(stat, 64);
        memory()[stat + 16] = 2;
        u64(stat + 24, 1n);
        return 0;
      },
      fd_read(fd, iov, count, result) {
        if (fd !== 0) return BADF;
        const start = readOffset;
        for (let i = 0; i < count; ++i) {
          const ptr = words().getUint32(iov + 8 * i, true);
          const size = words().getUint32(iov + 8 * i + 4, true);
          const len = Math.min(size, input.length - readOffset);
          memory().set(input.subarray(readOffset, readOffset + len), ptr);
          readOffset += len;
          if (len < size) break;
        }
        u32(result, readOffset - start);
        return 0;
      },
      fd_write(fd, iov, count, result) {
        if (fd !== 1 && fd !== 2) return BADF;
        const start = outputBytes;
        for (let i = 0; i < count; ++i) {
          const ptr = words().getUint32(iov + 8 * i, true);
          const size = words().getUint32(iov + 8 * i + 4, true);
          if (size > MAX_OUTPUT_BYTES - outputBytes) {
            throw new Error('Output exceeds 512 KiB. Run fewer observations at a time.');
          }
          if (size) streams[fd].push(memory().slice(ptr, ptr + size));
          outputBytes += size;
        }
        u32(result, outputBytes - start);
        return 0;
      },
      fd_close(fd) { return standard(fd) ? 0 : BADF; },
      fd_fdstat_set_flags(fd, flags) { return standard(fd) && !flags ? 0 : BADF; },
      fd_filestat_set_size(fd) { return standard(fd) ? INVAL : BADF; },
      fd_seek(fd) { return standard(fd) ? SPIPE : BADF; },
      // There is no preopened filesystem. The editor is the only input.
      fd_prestat_get() { return BADF; },
      fd_prestat_dir_name() { return BADF; },
      path_create_directory() { return BADF; },
      path_open() { return BADF; },
      path_filestat_get() { return BADF; },
      poll_oneoff(subscriptions, events, count, result) {
        // Standard input, output and their end-of-file conditions are immediate.
        // The pure target evaluator never requests a sleep timer.
        let ready = 0;
        for (let i = 0; i < count; ++i) {
          const sub = subscriptions + 48 * i;
          const tag = memory()[sub + 8];
          const evt = events + 32 * ready;
          const fd = words().getUint32(sub + 16, true);
          clear(evt, 32);
          u64(evt, words().getBigUint64(sub, true));
          memory()[evt + 10] = tag;
          if (tag === 1 && fd === 0) u64(evt + 16, BigInt(input.length - readOffset));
          else if (tag === 2 && (fd === 1 || fd === 2)) u64(evt + 16, 65536n);
          else words().setUint16(evt + 8, tag === 1 || tag === 2 ? BADF : INVAL, true);
          ready++;
        }
        u32(result, ready);
        return ready ? 0 : INVAL;
      },
      proc_exit(code) { throw new Exit(code); }
    };

    function output(fd) {
      const decoder = new TextDecoder();
      return streams[fd].map(bytes => decoder.decode(bytes, {stream: true})).join('') + decoder.decode();
    }

    let code = 0, failure = '';
    try {
      instance = new WebAssembly.Instance(module, {wasi_snapshot_preview1: wasi});
      instance.exports._start();
    } catch (error) {
      if (error instanceof Exit) code = error.code;
      else {
        code = 1;
        failure = error.message || String(error);
      }
    }
    const stderr = output(2);
    return {ok: code === 0, stdout: output(1), stderr: stderr + (failure ? (stderr && !stderr.endsWith('\n') ? '\n' : '') + failure : '')};
  }

  root.runTarget = runTarget;
})(globalThis);
