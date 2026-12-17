'use strict';
importScripts('./wasi.js');
const modules = new Map();

async function interpreter(url) {
  if (!modules.has(url)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('The interpreter could not be loaded.');
    modules.set(url, await WebAssembly.compile(await response.arrayBuffer()));
  }
  return modules.get(url);
}

self.onmessage = async ({data}) => {
  try {
    // Sprig emits the arrow. Edited P-KLEI runs in the playground's interpreter.
    const pointed = data.operation === 'p';
    const module = await interpreter(pointed
      ? '/lab/p-klei/studio/runtime/interpreter-6b082215f1ce.wasm'
      : './sprig.wasm');
    const args = pointed ? ['p-klei'] : [data.operation];
    if (pointed && data.observation) args.push(data.observation);
    const result = self.runStudio(module, data.source, args);
    self.postMessage({...result, id: data.id});
  } catch (error) {
    self.postMessage({id: data.id, ok: false, stderr: String(error.message || error)});
  }
};
