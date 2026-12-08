// Page side of bouquet building. When you pick a flower:
//   1. the old bouquet folds away (about half a second),
//   2. the background builder sends the new one in PIECES: the ribbon bundle first, then each
//      flower with its stem, then leaves, threads and sparkles,
//   3. every piece is uploaded to the graphics card in small slices (no frozen frames) and
//      blooms on its own timer, one after another: it looks like the bouquet is being arranged.
//      The reveal is PACED to the builder: it waits for a small head start, then spaces the pieces
//      by how fast they actually arrive, so something is always blooming (no mid-way stall).
// Colours are looked up on the GPU, so a palette change never touches the 750k points.
'use strict';

const BUILD = CONFIG.build;
const GROW_SEC = BUILD.growSec;
const GAP_SEC = BUILD.gapSec;
const FOLD_SEC = BUILD.foldSec;
const UPLOAD_BUDGET = 1100000;          // bytes sent to the graphics card per frame (~1-2 ms on phones)
const HEAD_START = 3;                   // pieces to have ready before the first one blooms...
const HEAD_START_SEC = 0.7;             // ...or this long after the request, whichever comes first
const MAX_GAP_SEC = 0.34;               // slowest pacing between two pieces
const LOADING_AFTER_SEC = 0.9;          // show "Loading flowers…" if nothing has arrived by then
const DEBUG_PERF = /[?&]debug\b/.test(location.search);

let currentReq = 0;
let lutBytes = null;
let uploadJobs = [];

// sets.active = the bouquet being built / shown, sets.old = the previous one while it folds away
const sets = { active: null, old: null };

function newSet(req, flowerId, minStart) {
  return {
    req, flowerId,
    pieces: [],          // finished pieces: { nPts, nHair, vboPts, vaoPts, hair, start, data }
    conn: null,          // botanical threads
    dust: null,          // sparkles
    final: false,        // last piece received and uploaded
    nextStart: minStart, // earliest time the next piece may start blooming
    queue: [],           // uploaded pieces waiting for their bloom time (paced reveal)
    going: false,        // head start reached: pieces are being scheduled
    t0: state.simTime,   // when this bouquet was requested
    arrivals: 0, firstArrival: 0,
    lutApplied: false,
    folding: false, foldStart: 0,
    released: false
  };
}

// ---------------------------------------------------------------------------------------
// GPU objects
// ---------------------------------------------------------------------------------------
function makePointVAO(vbo) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.SHORT, true, PT_BYTES, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.BYTE, true, PT_BYTES, 8);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.BYTE, true, PT_BYTES, 12);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 3, gl.UNSIGNED_BYTE, true, PT_BYTES, 13);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, PT_BYTES, 16);
  gl.enableVertexAttribArray(5);
  gl.vertexAttribIPointer(5, 1, gl.UNSIGNED_SHORT, PT_BYTES, 20);
  gl.bindVertexArray(null);
  return vao;
}

function makeLineVAO() {
  const vboGeom = gl.createBuffer();
  const vboCol = gl.createBuffer();
  const vao = gl.createVertexArray();
  const S = LINE_GEOM_STRIDE * 4;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vboGeom);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, S, 24);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 2, gl.FLOAT, false, S, 36);
  gl.bindBuffer(gl.ARRAY_BUFFER, vboCol);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  gl.bindVertexArray(null);
  return { vao, vboGeom, vboCol };
}

function makeDustVAO() {
  const vbo = gl.createBuffer();
  const vao = gl.createVertexArray();
  const S = DUST_STRIDE * 4;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, S, 24);
  gl.bindVertexArray(null);
  return { vao, vbo };
}

function freeLines(L) {
  if (!L) return;
  gl.deleteBuffer(L.vboGeom);
  gl.deleteBuffer(L.vboCol);
  gl.deleteVertexArray(L.vao);
}

function freePiece(p) {
  if (p.vboPts) gl.deleteBuffer(p.vboPts);
  if (p.vaoPts) gl.deleteVertexArray(p.vaoPts);
  freeLines(p.hair);
  p.vboPts = p.vaoPts = p.hair = null;
}

function releaseSet(set) {
  if (!set || set.released) return;
  set.released = true;
  if (gl && !state.contextLost) {
    for (const p of set.pieces) freePiece(p);
    if (set.conn) { freeLines(set.conn.lines); }
    if (set.dust) { gl.deleteBuffer(set.dust.vbo); gl.deleteVertexArray(set.dust.vao); }
  }
  set.pieces = [];
  set.conn = set.dust = null;
}

// ---------------------------------------------------------------------------------------
// Palette: tiny GPU lookup table + CPU recolouring of the (small) hair / thread sets
// ---------------------------------------------------------------------------------------
function uploadLut() {
  if (!useWebGL || !gl || !texLut) return;
  if (!lutBytes) lutBytes = new Uint8Array(LUT_STEPS * CAT_COUNT * 4);
  for (let i = 0, n = LUT_STEPS * CAT_COUNT; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const v = colorLUT[i * 3 + k];
      lutBytes[i * 4 + k] = v >= 255 ? 255 : v <= 0 ? 0 : v;
    }
    lutBytes[i * 4 + 3] = 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, texLut);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LUT_STEPS, CAT_COUNT, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutBytes);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function colourHair(m) {
  const lut = colorLUT;
  const mulScale = 1.5 / 255.0;
  const n = m.hairColKey.length;
  for (let i = 0; i < n; i++) {
    const key = m.hairColKey[i];
    if (key === 0) continue;
    const lo = key * 3;
    const mm = m.hairColMul[i] * mulScale;
    const co = i * 4;
    const r = lut[lo] * mm, g = lut[lo + 1] * mm, b = lut[lo + 2] * mm;
    m.hairCol[co] = r >= 255 ? 255 : r;
    m.hairCol[co + 1] = g >= 255 ? 255 : g;
    m.hairCol[co + 2] = b >= 255 ? 255 : b;
  }
}

function colourConn(m) {
  const pc = PALETTES[state.paletteIdx].conn;
  const cr = Math.min(255, (pc[0] * 255 + 0.5) | 0);
  const cg = Math.min(255, (pc[1] * 255 + 0.5) | 0);
  const cb = Math.min(255, (pc[2] * 255 + 0.5) | 0);
  for (let i = 0; i < m.connCount; i++) {
    m.connCol[i * 4] = cr; m.connCol[i * 4 + 1] = cg; m.connCol[i * 4 + 2] = cb;
  }
}

function uploadHairColours(p) {
  if (!p.hair) return;
  colourHair(p.data);
  gl.bindBuffer(gl.ARRAY_BUFFER, p.hair.vboCol);
  gl.bufferData(gl.ARRAY_BUFFER, p.data.hairCol, gl.DYNAMIC_DRAW);
}

function uploadConnColours(c) {
  colourConn(c.data);
  gl.bindBuffer(gl.ARRAY_BUFFER, c.lines.vboCol);
  gl.bufferData(gl.ARRAY_BUFFER, c.data.connCol, gl.DYNAMIC_DRAW);
}

// Rebuild the palette table and recolour everything that is currently alive.
function recolorCurrentBouquet() {
  refreshColorLUT();
  uploadLut();
  if (state.contextLost) return;
  for (const set of [sets.old, sets.active]) {
    if (!set) continue;
    for (const p of set.pieces) uploadHairColours(p);
    if (set.conn) uploadConnColours(set.conn);
  }
}

// ---------------------------------------------------------------------------------------
// Piece upload (small slices per frame) and timing
// ---------------------------------------------------------------------------------------
function acceptPiece(m) {
  if (m.type === 'error') return;
  const set = sets.active;
  if (!set || set.req !== m.req) return;           // stale: the user already picked something else
  if (m.final) workerBusy = false;
  uploadJobs.push({ set, m, off: 0, piece: null });
}

function discardJobs() {
  for (const j of uploadJobs) if (j.piece && gl && !state.contextLost) freePiece(j.piece);
  uploadJobs = [];
}

// Upload one job; returns the bytes used (the caller stops when the frame budget is spent).
function stepJob(job, budget) {
  const m = job.m, set = job.set;
  const nPts = m.p1 - m.p0;
  let used = 0;
  if (!job.piece) {
    job.piece = { nPts, nHair: m.h1 - m.h0, vboPts: null, vaoPts: null, hair: null, start: 0, data: m, tag: m.tag || '' };
    if (nPts > 0) {
      const p = job.piece;
      p.vboPts = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, p.vboPts);
      gl.bufferData(gl.ARRAY_BUFFER, nPts * PT_BYTES, gl.STATIC_DRAW);
      p.vaoPts = makePointVAO(p.vboPts);
    }
  }
  const piece = job.piece;
  const total = nPts * PT_BYTES;
  while (job.off < total && used < budget) {
    const n = Math.min(total - job.off, Math.max(PT_BYTES, budget - used));
    gl.bindBuffer(gl.ARRAY_BUFFER, piece.vboPts);
    gl.bufferSubData(gl.ARRAY_BUFFER, job.off, m.pts, job.off, n);
    job.off += n;
    used += n;
  }
  if (job.off < total) return used;
  // the rest of the piece: hairs, and (last piece only) threads + dust. These go in their own
  // frame when this one is already busy, so the last piece never causes one big jump.
  const extra = m.hairGeom.byteLength + (m.final ? (m.connGeom.byteLength + m.dust.byteLength) : 0);
  if (!job.extraOk && used > 0 && used + extra > budget) { job.extraOk = true; return used; }
  if (piece.nHair > 0) {
    piece.hair = makeLineVAO();
    gl.bindBuffer(gl.ARRAY_BUFFER, piece.hair.vboGeom);
    gl.bufferData(gl.ARRAY_BUFFER, m.hairGeom, gl.STATIC_DRAW);
    uploadHairColours(piece);
    used += m.hairGeom.byteLength;
  }
  // bloom time is decided by schedulePieces() (paced reveal); the gift-opening flow uses its own timeline
  if (state.phase === 'bouquet') { piece.start = Infinity; set.queue.push(piece); }
  else piece.start = -1e9;
  if (!set.arrivals++) set.firstArrival = state.simTime;
  set.pieces.push(piece);

  if (m.final) {
    if (m.connCount > 0) {
      const lines = makeLineVAO();
      gl.bindBuffer(gl.ARRAY_BUFFER, lines.vboGeom);
      gl.bufferData(gl.ARRAY_BUFFER, m.connGeom, gl.STATIC_DRAW);
      set.conn = { lines, n: m.connCount, data: m, start: state.phase === 'bouquet' ? Infinity : -1e9 };
      uploadConnColours(set.conn);
    }
    if (m.dustCount > 0) {
      const d = makeDustVAO();
      gl.bindBuffer(gl.ARRAY_BUFFER, d.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, m.dust, gl.STATIC_DRAW);
      set.dust = { vao: d.vao, vbo: d.vbo, n: m.dustCount };
    }
    set.final = true;
    resetPerfProbe();
  }
  job.done = true;
  return used + 1;
}

function pumpUploads(budget) {
  if (!useWebGL || !gl || state.contextLost) return;
  const t0 = DEBUG_PERF ? performance.now() : 0;
  while (uploadJobs.length && budget > 0) {
    const job = uploadJobs[0];
    if (job.set.released) { if (job.piece) freePiece(job.piece); uploadJobs.shift(); continue; }
    budget -= stepJob(job, budget);
    if (!job.done) break;
    uploadJobs.shift();
  }
  if (DEBUG_PERF) perfInfo.pump = Math.max(perfInfo.pump, performance.now() - t0);
}

// Paced reveal: hold the first bloom until a few pieces are ready, then space the pieces by how
// fast the builder is delivering them (never slower than MAX_GAP_SEC). Threads open last.
function schedulePieces(set) {
  if (!set || state.phase !== 'bouquet') return;
  if (!set.going) {
    if (set.queue.length >= HEAD_START || set.final || state.simTime - set.t0 > HEAD_START_SEC) set.going = true;
    else return;
  }
  let gap = GAP_SEC;
  if (!set.final && set.arrivals > 1) {
    const rate = (state.simTime - set.firstArrival) / (set.arrivals - 1);   // seconds per piece so far
    gap = clamp(rate * 0.9, GAP_SEC, MAX_GAP_SEC);
  }
  while (set.queue.length) {
    const p = set.queue.shift();
    p.start = Math.max(state.simTime, set.nextStart);
    set.nextStart = p.start + gap;
  }
  if (set.final && set.conn && set.conn.start === Infinity) set.conn.start = Math.max(state.simTime, set.nextStart);
}

// "Loading flowers…" only when a flower is slow to arrive (e.g. its file is still downloading).
let loadingShown = false;
function syncLoading(a) {
  const show = !!(a && !a.pieces.length && state.phase === 'bouquet' && state.simTime - a.t0 > LOADING_AFTER_SEC);
  if (show === loadingShown) return;
  loadingShown = show;
  const el = document.getElementById('build-status');
  if (el) el.classList.toggle('visible', show);
}

// Called every frame: uploads, palette swap for the new flower, and cleaning up the folded bouquet.
// A slow frame (slow phone, busy page) gets a bigger upload budget, so building never crawls.
function tickStream(rawDt) {
  const slow = Math.min(4, Math.max(1, rawDt * 60));
  pumpUploads(UPLOAD_BUDGET * slow);
  schedulePieces(sets.active);
  syncLoading(sets.active);
  const old = sets.old, a = sets.active;
  if (old && (state.phase !== 'bouquet' || state.simTime - old.foldStart >= FOLD_SEC)) {
    releaseSet(old);
    sets.old = null;
  }
  // The new flower's own colours are applied the moment its first piece starts to appear
  // (the old bouquet is gone by then), so nothing ever flashes in the wrong colours.
  if (a && !a.lutApplied && a.pieces.length && (state.phase !== 'bouquet' || state.simTime >= a.pieces[0].start)) {
    a.lutApplied = true;
    recolorCurrentBouquet();
  }
}

// ---------------------------------------------------------------------------------------
// Drawing helpers (called from gl.js)
// ---------------------------------------------------------------------------------------
// How far along (0..1) is a piece? While the gift is opening the gift's own timeline `g` is used.
function pieceProg(set, start, g) {
  if (state.phase !== 'bouquet') return set.folding ? 0 : g;
  if (set.folding) {
    const t = (state.simTime - set.foldStart) / FOLD_SEC;
    return t >= 1 ? 0 : 1 - t;
  }
  const t = (state.simTime - start) / GROW_SEC;
  return t <= 0 ? 0 : t >= 1 ? 1 : t;
}

function hasBouquet() {
  return (sets.active && sets.active.pieces.length > 0) || (sets.old && sets.old.pieces.length > 0);
}

// The wrapping paper is its own piece, so "No wrap" just skips drawing it (no rebuild).
function pieceVisible(p) {
  return p.tag !== 'wrap' || state.wrap > 0;
}

function drawBouquetPoints(g) {
  for (const set of [sets.old, sets.active]) {
    if (!set) continue;
    for (const p of set.pieces) {
      if (!p.nPts || !pieceVisible(p)) continue;
      const prog = pieceProg(set, p.start, g);
      if (prog <= 0.001) continue;
      gl.uniform1f(uLoc.pBloom, prog);
      gl.bindVertexArray(p.vaoPts);
      gl.drawArrays(gl.POINTS, 0, p.nPts);
    }
  }
}

function drawBouquetLines(g) {
  for (const set of [sets.old, sets.active]) {
    if (!set) continue;
    for (const p of set.pieces) {
      if (!p.hair) continue;
      const prog = pieceProg(set, p.start, g);
      if (prog <= 0.001) continue;
      gl.uniform1f(uLoc.lBloom, prog);
      gl.bindVertexArray(p.hair.vao);
      gl.drawArrays(gl.LINES, 0, p.nHair);
    }
    if (set.conn) {
      const prog = pieceProg(set, set.conn.start, g);
      if (prog > 0.001) {
        gl.uniform1f(uLoc.lBloom, prog);
        gl.bindVertexArray(set.conn.lines.vao);
        gl.drawArrays(gl.LINES, 0, set.conn.n);
      }
    }
  }
}

// Sparkles: from the new bouquet once it has them, otherwise from the old one (no flicker).
function dustSource() {
  if (sets.active && sets.active.dust) return sets.active.dust;
  if (sets.old && sets.old.dust) return sets.old.dust;
  return null;
}

// True once the whole bouquet has arrived and finished blooming (used to pause the speed probe)
function streamSettled() {
  const a = sets.active;
  if (!a || !a.final || sets.old) return false;
  let last = 0;
  if (a.queue.length) return false;
  for (const p of a.pieces) if (p.start > last) last = p.start;
  return state.phase !== 'bouquet' || state.simTime >= last + GROW_SEC;
}

// ---------------------------------------------------------------------------------------
// Loading flower files (only the ones actually needed)
// ---------------------------------------------------------------------------------------
const flowerLoads = {};

function flowerUrl(id) {
  return new URL('flowers/' + id + '.js', document.baseURI).href;
}

// The flower plus everything it reuses (`uses` in the manifest), dependencies first.
function flowerOrder(id, out = []) {
  const meta = FLOWERS[FLOWER_INDEX[id]];
  const deps = meta.custom ? state.mix.map((i) => FLOWERS[i].id) : meta.uses;   // "Make your own" loads the chosen flowers
  for (const dep of deps) flowerOrder(dep, out);
  if (!out.includes(id)) out.push(id);
  return out;
}

function loadFlowerFile(id) {
  if (Bloom.flowers[id]) return Promise.resolve();
  if (!flowerLoads[id]) {
    flowerLoads[id] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = flowerUrl(id);
      s.onload = () => (Bloom.flowers[id] ? resolve() : reject(new Error('flowers/' + id + '.js did not register')));
      s.onerror = () => { delete flowerLoads[id]; reject(new Error('Could not load flowers/' + id + '.js')); };
      document.head.appendChild(s);
    });
  }
  return flowerLoads[id];
}

function ensureFlower(id) {
  return Promise.all(flowerOrder(id).map(loadFlowerFile));
}

// ---------------------------------------------------------------------------------------
// The background builder
// ---------------------------------------------------------------------------------------
let geoWorker = null;
let workerBusy = false;
let workerFailed = false;

function startWorker() {
  const w = new Worker('js/engine/worker.js');
  w.worked = false;
  w.onmessage = (e) => {
    if (w !== geoWorker) return;                   // a worker we already replaced: ignore it
    w.worked = true;
    if (e.data && e.data.type === 'error') { fallBackToMainThread(w, e.data.error); return; }
    acceptPiece(e.data);
  };
  w.onerror = (err) => {
    if (err && err.preventDefault) err.preventDefault();
    if (w !== geoWorker) return;                   // e.g. a download cut short because we replaced it
    fallBackToMainThread(w, err && err.message);
  };
  return w;
}

// Opened from a file:// path or an old browser: build on the page instead.
// The page pauses while it builds, then the pieces still appear one after another.
function fallBackToMainThread(w, why) {
  console.warn('Background builder unavailable; building on the main thread.', why || '');
  if (!w.worked) workerFailed = true;   // never produced anything (e.g. file://): stop trying workers
  workerBusy = false;
  try { w.terminate(); } catch (_) {}
  if (geoWorker === w) geoWorker = null;
  buildOnMainThread(currentReq, FLOWERS[state.flowerIdx].id);
}

function buildOnMainThread(req, flowerId) {
  setTimeout(() => {       // let the fold-away frame paint first
    if (req !== currentReq) return;
    streamBouquet(req, flowerId, state.density, acceptPiece, mixIds());
  }, 30);
}

function dispatchBuild(req, flowerId) {
  if (!workerFailed) {
    try {
      if (geoWorker && workerBusy) { geoWorker.terminate(); geoWorker = null; }  // drop the outdated build
      if (!geoWorker) geoWorker = startWorker();
      workerBusy = true;
      geoWorker.postMessage({ req, flowerId, files: flowerOrder(flowerId).map(flowerUrl), density: state.density, mix: mixIds() });
      return;
    } catch (err) {
      console.warn('No worker available; building on the main thread', err);
      workerFailed = true;
    }
  }
  buildOnMainThread(req, flowerId);
}

function mixIds() { return state.mix.map((i) => FLOWERS[i].id); }

// Ask for the current flower's bouquet. The old one folds away; older requests are dropped.
function requestBouquet(animate) {
  const req = ++currentReq;
  discardJobs();
  if (sets.old) { releaseSet(sets.old); sets.old = null; }
  const prev = sets.active;
  const fold = !!(animate && prev && prev.pieces.length && state.phase === 'bouquet');
  if (prev) {
    if (fold) { prev.folding = true; prev.foldStart = state.simTime; sets.old = prev; }
    else releaseSet(prev);
  }
  const flowerId = FLOWERS[state.flowerIdx].id;
  // the new bundle starts growing just as the old bouquet is almost gone
  sets.active = newSet(req, flowerId, fold ? state.simTime + FOLD_SEC * 0.8 : 0);
  perfMark();
  if (animate) easeCameraTo(0.08, 0.72);
  ensureFlower(flowerId).then(() => {
    if (req === currentReq) dispatchBuild(req, flowerId);
  }, (err) => {
    console.error(err);
    if (req === currentReq) showToast('Could not load this flower', 1800);
  });
}

// After the phone drops the 3D context and gives it back: everything on the card is gone, so start over.
function onContextRestored() {
  sets.old = null;
  sets.active = null;
  uploadJobs = [];
  refreshColorLUT();
  uploadLut();
  requestBouquet(false);
}

// ---------------------------------------------------------------------------------------
// Optional on-screen timing (open the page with ?debug)
// ---------------------------------------------------------------------------------------
const perfInfo = { worst: 0, pump: 0, since: 0, el: null, last: 0 };
function perfMark() { perfInfo.worst = 0; perfInfo.pump = 0; perfInfo.since = performance.now(); }
function perfFrame(rawDt, now) {
  if (!DEBUG_PERF) return;
  perfInfo.worst = Math.max(perfInfo.worst, rawDt * 1000);
  if (!perfInfo.el) {
    perfInfo.el = document.createElement('div');
    perfInfo.el.style.cssText = 'position:fixed;left:8px;top:calc(60px + env(safe-area-inset-top));z-index:99;font:11px/1.3 ui-monospace,monospace;color:#9f9;background:rgba(0,0,0,.6);padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre';
    document.body.appendChild(perfInfo.el);
  }
  if (now - perfInfo.last > 400) {
    perfInfo.last = now;
    const a = sets.active;
    perfInfo.el.textContent =
      `frame ${(rawDt * 1000).toFixed(1)} ms\nworst since switch ${perfInfo.worst.toFixed(1)} ms\n` +
      `worst upload step ${perfInfo.pump.toFixed(1)} ms\n` +
      `pieces ${a ? a.pieces.length : 0}${a && a.final ? ' (done)' : ''}  uploads ${uploadJobs.length}`;
  }
}
