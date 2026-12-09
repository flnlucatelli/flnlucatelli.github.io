// Compile once in this worker. A fresh guest instance evaluates each revision.
'use strict';

async function compileResponse(response) {
  if (typeof WebAssembly.compileStreaming === 'function' &&
      (response.headers.get('Content-Type') || '').split(';')[0].trim() === 'application/wasm') {
    return WebAssembly.compileStreaming(response);
  }
  return WebAssembly.compile(await response.arrayBuffer());
}

async function loadTarget() {
  importScripts('wasi.js');
  if (typeof DecompressionStream === 'function') {
    try {
      const compressed = await fetch('target.wasm.gz');
      if (compressed.ok) {
        const bytes = new Uint8Array(await compressed.arrayBuffer());
        // A host may already have decoded the file via HTTP Content-Encoding.
        if (bytes[0] === 0 && bytes[1] === 0x61) return await WebAssembly.compile(bytes);
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return await compileResponse(new Response(stream, { headers: { 'Content-Type': 'application/wasm' } }));
      }
    } catch (_) {
      // Hosts and browsers without the compressed path can serve ordinary WASM.
    }
  }
  const response = await fetch('target.wasm');
  if (!response.ok) throw new Error('Interpreter download returned HTTP ' + response.status + '.');
  return compileResponse(response);
}

let compiled;
loadTarget().then(module => {
  compiled = module;
  self.postMessage({type: 'ready'});
}).catch(error => self.postMessage({
  type: 'unavailable',
  message: 'The WebAssembly interpreter could not be loaded. ' + (error.message || String(error))
}));

self.onmessage = event => {
  const job = event.data;
  if (!job || job.type !== 'run') return;
  if (!compiled || typeof job.source !== 'string') {
    self.postMessage({type: 'result', id: job.id, ok: false, stdout: '', stderr: 'The interpreter is not ready.'});
    return;
  }
  const result = self.runTarget(compiled, job.source, job.check === true);
  self.postMessage({type: 'result', id: job.id, ...result});
};
