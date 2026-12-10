'use strict';

(() => {
  const byId = name => document.getElementById(name);
  const examples = byId('examples');
  const programs = JSON.parse(byId('programs').textContent);
  const source = byId('source');
  const result = byId('output');
  const live = byId('live');
  const run = byId('run');
  const status = byId('status');
  const numbers = byId('numbers');
  const locate = byId('locate');
  const notice = byId('confirmation');
  let current, original, worker, active, timer, watchdog, serial = 0;

  function report(state, message, value = '') {
    status.dataset.state = state;
    status.textContent = message;
    result.textContent = value;
    result.setAttribute('aria-busy', String(state === 'running'));
    result.scrollTop = 0;
    run.textContent = state === 'running' ? 'Stop' : 'Run';
    locate.hidden = state !== 'error' || !/^\d+:\d+:/.test(value);
  }

  function cancel() {
    clearTimeout(timer);
    clearTimeout(watchdog);
    if (active) {
      worker.terminate();
      worker = undefined;
      active = undefined;
    }
  }

  function evaluate() {
    cancel();
    if (!source.value.trim()) return report('idle', 'Ready');
    report('running', 'Evaluating…');
    try {
      // The compiled Haskell interpreter is shared. Only evaluate Sprig terms here.
      worker ??= new Worker('/lab/klei-ad/studio/assets/worker.js');
      const id = active = ++serial;
      worker.onmessage = ({data}) => {
        if (active !== id || data.id !== id) return;
        clearTimeout(watchdog);
        active = undefined;
        if (!data.ok) return report('error', 'Error', (data.stderr || 'Evaluation failed.').trim());
        const text = data.stdout.trimEnd();
        report('ok', text ? 'Evaluated' : 'Typechecked', text || 'Add eval or typeof to inspect a term.');
      };
      worker.onerror = () => {
        if (active !== id) return;
        cancel();
        report('error', 'Unavailable', 'Could not load the interpreter. Check your connection and run again.');
      };
      watchdog = setTimeout(() => {
        if (active !== id) return;
        cancel();
        report('error', 'Stopped', 'The evaluation took longer than 20 seconds.');
      }, 20000);
      worker.postMessage({id, operation: 'source', source: source.value});
    } catch (e) {
      cancel();
      report('error', 'Error', e.message);
    }
  }

  function change() {
    cancel();
    notice.textContent = '';
    numbers.textContent = source.value.split('\n').map((_, i) => i + 1).join('\n');
    numbers.scrollTop = source.scrollTop;
    const edited = source.value !== original;
    examples.value = edited ? 'custom' : current;
    byId('reset').disabled = !edited;
    byId('hint').textContent = edited || current === 'custom'
      ? 'End each declaration with a semicolon. A comment begins with --.'
      : programs[current].note;
    report('idle', 'Ready');
    if (live.checked) timer = setTimeout(evaluate, 300);
  }

  function openProgram() {
    const params = new URLSearchParams(location.hash.slice(1));
    const hash = params.get('example') || '';
    const imported = params.get('source');
    current = imported !== null ? 'custom' : Object.prototype.hasOwnProperty.call(programs, hash) ? hash : 'area';
    original = imported ?? programs[current].code;
    source.value = original;
    source.scrollTop = source.scrollLeft = 0;
    change();
    if (live.checked) evaluate();
  }

  source.addEventListener('input', change);
  source.addEventListener('scroll', () => { numbers.scrollTop = source.scrollTop; });
  examples.addEventListener('change', () => {
    history.replaceState(null, '', '#example=' + examples.value);
    openProgram();
  });
  byId('reset').addEventListener('click', openProgram);
  live.addEventListener('change', () => {
    clearTimeout(timer);
    if (live.checked) evaluate();
  });
  run.addEventListener('click', () => {
    if (!active) return evaluate();
    cancel();
    report('idle', 'Stopped');
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      evaluate();
    }
  });
  locate.addEventListener('click', () => {
    const [row,col] = result.textContent.split(':',2).map(Number);
    const lines = source.value.split('\n');
    const start = lines.slice(0,row-1).reduce((n,s) => n+s.length+1, 0) + col-1;
    source.focus();
    source.setSelectionRange(start, start+1);
    source.scrollTop = Math.max(0, row-3)*parseFloat(getComputedStyle(source).lineHeight);
  });
  byId('copy').addEventListener('click', async () => {
    const url = new URL(location.href);
    url.hash = source.value === original && current !== 'custom' ? 'example=' + current : new URLSearchParams({source: source.value});
    try {
      await navigator.clipboard.writeText(url.href);
      notice.textContent = 'Link copied. The link contains your program.';
    } catch {
      window.prompt('Copy the link to this program', url.href);
    }
  });
  window.addEventListener('hashchange', openProgram);
  window.addEventListener('pagehide', () => { cancel(); worker?.terminate(); worker = undefined; });
  window.addEventListener('pageshow', event => { if (event.persisted && live.checked) evaluate(); });
  openProgram();
})();
