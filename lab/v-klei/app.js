import { examples } from "./examples.js";

const byId = id => document.getElementById(id);
const editor = byId("editor");
const highlight = byId("highlight");
const gutter = byId("gutter");
const select = byId("example");
const status = byId("run-status");
const output = byId("output");
const run = byId("run");
const stop = byId("stop");
const live = byId("live");
const copy = byId("copy");
const reset = byId("reset");
const filename = byId("filename");
const note = byId("example-note");
const position = byId("position");
const panel = byId("output-panel");
const keywords = new Set("type arrow value eval typeof let in if then else case of assume split as fold calls zero id true false".split(" "));
const types = new Set("Q Nat Int Unit Void Bool Zero Calls Empty One".split(" "));
const primitives = new Set("identity ambient project embed first second fst snd curry pair cases left right leftMap rightMap projectMap embedMap global terminal initial const evalMap decide dist compose absurd sin cos tanh sigmoid softplus relu abs square lt vadd vsub vscale sum mean dot mse softmax".split(" "));
const tokens = /--[^\n]*|[A-Za-z_][A-Za-z_0-9']*|\d+(?:\/\d+|\.\d+)?|->|=>|[=|*:;+\-→⇒×∘]/g;
const drafts = new Map();
const debounceMs = 380;
const startupTimeout = 45000;
const runTimeout = 15000;
const sharedExample = new URLSearchParams(location.search).get("example");
let current = examples.find(example => example.id === sharedExample) || examples[0];
let sequence = 0;
let worker = null;
let ready = false;
let pending = null;
let active = null;
let debounceTimer, startupTimer, executionTimer, copyTimer;
let composing = false;
let lineCount = 0;

function tokenClass(token) {
  if (token.startsWith("--")) return "comment";
  if (keywords.has(token)) return "keyword";
  if (types.has(token) || /^[A-Z]/.test(token)) return "type";
  if (primitives.has(token)) return "name";
  if (/^\d/.test(token)) return "number";
  if (!/^[A-Za-z_]/.test(token)) return "symbol";
  return "";
}

function syncScroll() {
  highlight.scrollTop = editor.scrollTop;
  highlight.scrollLeft = editor.scrollLeft;
  gutter.scrollTop = editor.scrollTop;
}

function updatePosition() {
  if (!position) return;
  const offset = editor.selectionDirection === "backward" ? editor.selectionStart : editor.selectionEnd;
  const before = editor.value.slice(0, offset);
  const line = before.split("\n").length;
  const column = offset - before.lastIndexOf("\n");
  position.textContent = "Ln " + line + ", Col " + column;
}

function drawEditor() {
  const source = editor.value;
  const fragment = document.createDocumentFragment();
  let last = 0;
  // Very long listings stay editable as plain text without allocating a DOM node per token.
  if (source.length <= 80000) {
    tokens.lastIndex = 0;
    let match;
    while ((match = tokens.exec(source)) !== null) {
      const kind = tokenClass(match[0]);
      if (!kind) continue;
      if (last < match.index) fragment.append(source.slice(last, match.index));
      const span = document.createElement("span");
      span.className = "tok-" + kind;
      span.textContent = match[0];
      fragment.append(span);
      last = tokens.lastIndex;
    }
  }
  fragment.append(source.slice(last), "\u200b");
  highlight.replaceChildren(fragment);
  const count = source.split("\n").length;
  if (count !== lineCount) {
    lineCount = count;
    gutter.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
  }
  syncScroll();
  updatePosition();
}

function state(kind, label) {
  status.dataset.state = kind;
  if (panel) panel.dataset.state = kind;
  if (status.textContent !== label) status.textContent = label;
  stop.hidden = !(kind === "running" || kind === "loading");
  run.disabled = kind === "running" || kind === "loading";
  output.setAttribute("aria-busy", kind === "running" || kind === "loading" ? "true" : "false");
}

function closeWorker() {
  clearTimeout(startupTimer);
  clearTimeout(executionTimer);
  if (worker) worker.terminate();
  worker = null;
  ready = false;
  active = null;
}

function failure(label, message) {
  closeWorker();
  pending = null;
  output.textContent = message;
  state("error", label);
}

function dispatch() {
  if (!ready || !pending) return;
  active = pending;
  pending = null;
  const id = active.id;
  state("running", "Running");
  executionTimer = setTimeout(() => {
    if (active && active.id === id) {
      failure("Time limit", "Evaluation exceeded 15 seconds. Edit the program or run it again.");
    }
  }, runTimeout);
  try {
    worker.postMessage({ type: "run", id, source: active.source });
  } catch (error) {
    failure("Interpreter unavailable", String(error.message || error));
  }
}

function startWorker() {
  if (worker) return;
  try {
    const instance = new Worker(new URL("./runtime/worker.js", import.meta.url));
    worker = instance;
    startupTimer = setTimeout(() => {
      if (instance === worker && !ready) {
        if (pending) failure("Interpreter unavailable", "The interpreter took too long to load. Press Run to retry.");
        else closeWorker();
      }
    }, startupTimeout);
    instance.onmessage = ({ data }) => {
      if (worker !== instance || !data) return;
      if (data.type === "ready") {
        clearTimeout(startupTimer);
        ready = true;
        dispatch();
        return;
      }
      if (data.type === "unavailable") {
        if (pending || active) failure("Interpreter unavailable", data.message || "The interpreter could not load. Press Run to retry.");
        else closeWorker();
        return;
      }
      if (data.type !== "result" || !active || data.id !== active.id || data.id !== sequence) return;
      clearTimeout(executionTimer);
      active = null;
      const stdout = data.stdout || "";
      const stderr = data.stderr || "";
      const join = stdout && stderr && !stdout.endsWith("\n") ? "\n" : "";
      const text = (stdout + join + stderr).replace(/\n$/, "");
      output.textContent = text || (data.ok ? "No observations. Add an eval or a seeded call." : "Evaluation failed.");
      state(data.ok ? "success" : "error", data.ok ? "Evaluated" : "Program error");
    };
    instance.onerror = event => {
      if (worker === instance) {
        if (pending || active) failure("Interpreter unavailable", event.message || "The interpreter stopped unexpectedly. Press Run to retry.");
        else closeWorker();
      }
    };
  } catch (error) {
    failure("Interpreter unavailable", "This playground needs Web Workers and WebAssembly. " + String(error.message || error));
  }
}

function invalidate() {
  clearTimeout(debounceTimer);
  sequence += 1;
  pending = null;
  if (active) closeWorker();
  output.textContent = "";
}

function evaluate() {
  invalidate();
  pending = { id: sequence, source: editor.value };
  if (ready) dispatch();
  else {
    state("loading", "Loading interpreter");
    startWorker();
  }
}

function afterEdit() {
  invalidate();
  drafts.set(current.id, editor.value);
  if (live.checked && !composing) {
    state("queued", "Waiting for input");
    debounceTimer = setTimeout(evaluate, debounceMs);
  } else state("ready", "Ready to run");
}

function choose(example) {
  current = example;
  editor.value = drafts.has(example.id) ? drafts.get(example.id) : example.source;
  if (filename) filename.textContent = example.file;
  if (note) note.textContent = example.note;
  editor.setSelectionRange(0, 0);
  editor.scrollTop = editor.scrollLeft = 0;
  drawEditor();
  if (live.checked) evaluate();
  else {
    invalidate();
    state("ready", "Ready to run");
  }
}

function stopExecution() {
  invalidate();
  closeWorker();
  state("stopped", "Stopped");
}

select.replaceChildren();
for (const example of examples) {
  const option = document.createElement("option");
  option.value = example.id;
  option.textContent = example.title;
  select.append(option);
}
select.value = current.id;
select.addEventListener("change", () => {
  const chosen = examples.find(example => example.id === select.value);
  if (!chosen) return;
  choose(chosen);
  const url = new URL(location.href);
  url.searchParams.set("example", chosen.id);
  history.replaceState(null, "", url);
});
for (const link of document.querySelectorAll("a[data-example]")) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const example = examples.find(item => item.id === link.dataset.example);
    if (!example) return;
    event.preventDefault();
    select.value = example.id;
    choose(example);
    history.pushState(null, "", link.href);
    byId("playground-title").scrollIntoView();
    editor.focus({ preventScroll: true });
  });
}
window.addEventListener("popstate", () => {
  const id = new URLSearchParams(location.search).get("example");
  const example = examples.find(item => item.id === id) || examples[0];
  if (current === example) return;
  select.value = example.id;
  choose(example);
});
editor.addEventListener("input", () => { drawEditor(); afterEdit(); });
editor.addEventListener("compositionstart", () => { composing = true; afterEdit(); });
editor.addEventListener("compositionend", () => { composing = false; drawEditor(); afterEdit(); });
editor.addEventListener("scroll", syncScroll);
editor.addEventListener("select", updatePosition);
document.addEventListener("selectionchange", () => { if (document.activeElement === editor) updatePosition(); });
editor.addEventListener("keyup", updatePosition);
editor.addEventListener("click", updatePosition);
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    evaluate();
  }
});
live.addEventListener("change", () => {
  if (live.checked) evaluate();
  else if (!active && (pending || status.dataset.state === "queued")) {
    invalidate();
    state("ready", "Ready to run");
  }
});
run.addEventListener("click", evaluate);
stop.addEventListener("click", stopExecution);
reset.addEventListener("click", () => {
  drafts.delete(current.id);
  choose(current);
});
copy.addEventListener("click", async () => {
  const label = copy.querySelector(".control-label") || copy;
  const original = label.dataset.original || label.textContent;
  label.dataset.original = original;
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(editor.value);
      copied = true;
    }
  } catch (_) { /* A browser may disable Clipboard on this origin. */ }
  if (!copied) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.focus();
    editor.select();
    try { copied = document.execCommand("copy"); } catch (_) { /* Keep the selection for manual copy. */ }
    if (copied) { editor.setSelectionRange(start, end); copy.focus(); }
  }
  label.textContent = copied ? "Copied" : "Select & copy";
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { label.textContent = original; }, 1600);
});

choose(current);
