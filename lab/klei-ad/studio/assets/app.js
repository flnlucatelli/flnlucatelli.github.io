'use strict';

(() => {
  const page = document.body.dataset.page;
  const source = document.querySelector('#source');
  if (!source) return;

  const macro = page === 'to-v' || page === 'to-p';
  const examples = document.querySelector('#examples');
  const presets = JSON.parse(document.querySelector('#presets').textContent);
  const run = document.querySelector('#run');
  const live = document.querySelector('#live');
  const status = document.querySelector('#status');
  const output = document.querySelector('#output');
  const generated = document.querySelector('#generated');
  const query = document.querySelector('#query');
  const test = document.querySelector('#test');
  const openTarget = document.querySelector('#open-target');
  const compileLabel = run.textContent.trim();
  const testLabel = test?.textContent.trim();
  const target = page === 'to-v' ? 'v' : 'p';
  // The website groups the three studios under the same lab/ directory.
  const inStudioGroup = location.pathname.includes('/klei-ad/studio/');
  const sibling = target === 'v'
    ? '../../../v-klei/studio/klei/index.html'
    : '../../../p-klei/studio/point/index.html';
  const destination = document.body.dataset.targetUrl || (inStudioGroup ? sibling : '');
  let active;
  let delay;
  let pending;
  let worker;
  let nextId = 0;

  function message(text, state) {
    status.dataset.state = state;
    status.textContent = text;
  }

  function showResult(text) {
    output.textContent = text;
  }

  function targetProgram() {
    return [generated.value.trimEnd(), query.value.trim()].filter(Boolean).join('\n');
  }

  function refreshLinks() {
    if (!macro) {
      for (const route of ['to-v', 'to-p']) {
        const link = document.getElementById(route);
        if (link) link.href = '../' + route + '/index.html#' + new URLSearchParams({source: source.value});
      }
      return;
    }
    const available = Boolean(generated.value.trim());
    test.disabled = !available;
    openTarget.hidden = !available || !destination;
    if (openTarget.hidden) {
      openTarget.removeAttribute('href');
      openTarget.setAttribute('aria-disabled', 'true');
      return;
    }
    const fragment = target === 'v' ? {edit: targetProgram(), mode: 'klei'} : {program: generated.value, observe: query.value.trim()};
    const address = new URL(destination, location.href);
    address.hash = new URLSearchParams(fragment).toString();
    openTarget.href = address.href;
    openTarget.removeAttribute('aria-disabled');
  }

  function finish() {
    if (active) clearTimeout(active.timeout);
    active = undefined;
    output.setAttribute('aria-busy', 'false');
    run.textContent = compileLabel;
    if (test) test.textContent = testLabel;
  }

  function stop() {
    clearTimeout(delay);
    pending = undefined;
    if (active) {
      worker?.terminate();
      worker = undefined;
    }
    finish();
  }

  function schedule(stage, action) {
    pending = stage;
    delay = setTimeout(() => {
      pending = undefined;
      action();
    }, 350);
  }

  function execute(operation, program, onSuccess) {
    stop();
    showResult('');
    const compiling = operation === 'to-v' || operation === 'to-p';
    const probing = operation === 'v' || operation === 'p';
    message(compiling ? 'Translating…' : 'Evaluating…', 'running');
    const button = probing ? test : run;
    button.textContent = 'Stop';
    const id = ++nextId;
    output.setAttribute('aria-busy', 'true');

    function failure(error) {
      if (active && active.id !== id) return;
      stop();
      showResult(error);
      message('The program could not be run.', 'error');
    }

    try {
      worker ??= new Worker('../assets/worker.js');
      active = {id, operation, timeout: setTimeout(() => {
        failure('The run took longer than 20 seconds.');
      }, 20000)};
      worker.onmessage = ({data}) => {
        if (active?.id !== id || data.id !== id) return;
        if (!data.ok) {
          failure(data.stderr || 'The interpreter reported an error.');
          return;
        }
        finish();
        onSuccess(data.stdout || '');
      };
      worker.onerror = event => {
        if (active?.id === id) failure(event.message || 'The interpreter could not be loaded.');
      };
      worker.postMessage({id, operation, source: program,
        observation: operation === 'p' ? query.value.trim() : ''});
    } catch (error) {
      failure(error.message || String(error));
    }
  }

  function probe() {
    if (!generated.value.trim()) return;
    execute(target, target === 'p' ? generated.value : targetProgram(), text => {
      showResult(text.trimEnd());
      message(text.trim() ? 'Evaluation complete.' : 'The target declarations checked.', 'ok');
    });
  }

  function evaluate() {
    if (!macro) {
      execute('source', source.value, text => {
        showResult(text.trimEnd());
        message(text.trim() ? 'Evaluation complete.' : 'The source declarations checked.', 'ok');
      });
      return;
    }
    generated.value = '';
    refreshLinks();
    execute(page, source.value, code => {
      generated.value = code.trimEnd();
      refreshLinks();
      if (live.checked) probe();
      else message('Translation complete.', 'ok');
    });
  }

  function sourceChanged() {
    stop();
    if (macro) generated.value = '';
    showResult('');
    refreshLinks();
    message('Source edited.', 'idle');
    if (live.checked) schedule(page, evaluate);
  }

  function targetChanged() {
    refreshLinks();
    if (active?.operation === page || pending === page) return;
    stop();
    showResult('');
    message('Target edited.', 'idle');
    if (live.checked && generated.value.trim()) schedule(target, probe);
  }

  function choose(index, imported) {
    const preset = presets[index];
    source.value = imported ?? preset?.source ?? '';
    examples.selectedIndex = index;
    if (macro) query.value = preset?.query ?? '';
    sourceChanged();
  }

  function receive() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.has('source')) return false;
    const text = params.get('source');
    const index = presets.findIndex(preset => preset.source.trimEnd() === text.trimEnd());
    choose(index, text);
    if (macro && params.has('query')) query.value = params.get('query');
    return true;
  }

  function manual(action, operations) {
    if (active && operations.includes(active.operation)) {
      stop();
      message('Stopped.', 'idle');
    } else action();
  }

  source.addEventListener('input', () => {
    examples.selectedIndex = presets.findIndex(preset => preset.source.trimEnd() === source.value.trimEnd());
    sourceChanged();
  });
  examples.addEventListener('change', () => choose(examples.selectedIndex));
  run.addEventListener('click', () => manual(evaluate, [page]));
  if (macro) {
    query.addEventListener('input', targetChanged);
    generated.addEventListener('input', () => {
      if (active?.operation === page || pending === page) stop();
      targetChanged();
    });
    test.addEventListener('click', () => manual(probe, [target]));
  }
  live.addEventListener('change', () => {
    clearTimeout(delay);
    pending = undefined;
    if (live.checked) (macro && generated.value.trim() ? probe : evaluate)();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      (macro && (event.target === query || event.target === generated) ? probe : evaluate)();
    }
  });
  window.addEventListener('hashchange', receive);
  window.addEventListener('pagehide', () => {
    stop();
    worker?.terminate();
    worker = undefined;
  });
  if (!receive()) choose(0);
})();
