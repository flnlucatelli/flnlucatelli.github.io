'use strict';
importScripts('./wasi.js');
let moduleReady;
self.onmessage = async ({data}) => {
  try {
    moduleReady ??= fetch('./sprig.wasm').then(async response => {
      if (!response.ok) throw new Error('The interpreter could not be loaded.');
      return WebAssembly.compile(await response.arrayBuffer());
    }).catch(error => {
      moduleReady = null;
      throw error;
    });
    const module = await moduleReady;
    const args = data.observation ? [data.operation, '-', data.observation] : [data.operation];
    const result = self.runStudio(module, data.source, args);
    self.postMessage({...result, id: data.id});
  } catch (error) {
    self.postMessage({id: data.id, ok: false, stderr: String(error.message || error)});
  }
};
