// Background builder (Web Worker). Builds bouquets off the main thread and sends them back piece
// by piece, so the page can start showing the bundle and the first flowers while the rest is built.
'use strict';

importScripts(
  '../config.js',
  '../core/math.js',
  '../data/palettes.js',
  '../../flowers/manifest.js',
  './colors.js',
  './points.js',
  './kit.js',
  './bouquet.js'
);

const loadedFiles = new Set();

self.onmessage = (e) => {
  const { req, flowerId, files, density, mix } = e.data;
  try {
    for (const f of files) {
      if (!loadedFiles.has(f)) { importScripts(f); loadedFiles.add(f); }
    }
    streamBouquet(req, flowerId, density, (msg) => self.postMessage(msg, pieceTransfer(msg)), mix);
  } catch (err) {
    self.postMessage({ type: 'error', req, error: String((err && err.stack) || err) });
  }
};
