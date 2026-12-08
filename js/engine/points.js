// Point / hair / thread / dust storage used while a bouquet is being generated.
// Shared by the page and the background builder. Flower files never touch this directly:
// they call the kit (js/engine/kit.js), which writes here.
'use strict';

// Compact point record (24 bytes instead of 48), decoded in the vertex shader:
//   0-7   int16 x4  position / PT_POS_SCALE, seed (-1..1)
//   8-11  int8  x4  normal xyz, tip weight / PT_TIP_SCALE
//   12    int8      size / PT_SIZE_SCALE (negative = closed surface)
//   13-15 uint8 x3  sway / PT_SWAY_SCALE, stage, phase / 2PI
//   16-19 uint8 x4  fixed rgb, colour multiplier / 1.5
//   20-21 uint16    colour key (category << 6 | ramp step); 0 = fixed rgb
const PT_BYTES       = 24;
const PT_POS_SCALE   = 1.25;
const PT_SIZE_SCALE  = 3.2;
const PT_SWAY_SCALE  = 1.5;
const PT_TIP_SCALE   = 1.25;
const LINE_GEOM_STRIDE = 11; // pos(3) + normal(3) + meta(3) + flutter(2: tipWeight, phase)
const DUST_STRIDE      = 10;

const MAX_POINTS     = 1200000;
const MAX_HAIR_VERTS = 200000;
const MAX_CONN_VERTS = 95000;
const MAX_DUST       = 1800;

// Builder scratch buffers: allocated only where the bouquet is actually generated
// (the background worker), so the page itself never holds them.
let ptsBuf = null, ptsI16 = null, ptsI8 = null, ptsU8 = null, ptsU16 = null;
let hairGeom = null, connGeom = null, dustMaster = null;
let hairCol = null, connCol = null, hairColKey = null, hairColMul = null;
function ensureBuilderBuffers() {
  if (ptsBuf) return;
  ptsBuf = new ArrayBuffer(MAX_POINTS * PT_BYTES);
  ptsI16 = new Int16Array(ptsBuf);
  ptsI8 = new Int8Array(ptsBuf);
  ptsU8 = new Uint8Array(ptsBuf);
  ptsU16 = new Uint16Array(ptsBuf);
  hairGeom = new Float32Array(MAX_HAIR_VERTS * LINE_GEOM_STRIDE);
  connGeom = new Float32Array(MAX_CONN_VERTS * LINE_GEOM_STRIDE);
  dustMaster = new Float32Array(MAX_DUST * DUST_STRIDE);
  hairCol = new Uint8Array(MAX_HAIR_VERTS * 4);
  connCol = new Uint8Array(MAX_CONN_VERTS * 4);
  hairColKey = new Uint16Array(MAX_HAIR_VERTS);
  hairColMul = new Uint8Array(MAX_HAIR_VERTS); // 0..255 maps to 0.0..1.5
}

let nanCount = 0; // bad numbers seen while writing points (the check tool reports these)
const q16 = (v) => { const r = Math.round(v * 32767); if (r !== r) { nanCount++; return 0; } return r < -32767 ? -32767 : r > 32767 ? 32767 : r; };
const q8s = (v) => { const r = Math.round(v * 127); if (r !== r) { nanCount++; return 0; } return r < -127 ? -127 : r > 127 ? 127 : r; };
const q8u = (v) => { const r = Math.round(v * 255); if (r !== r) { nanCount++; return 0; } return r < 0 ? 0 : r > 255 ? 255 : r; };
const TWO_PI = Math.PI * 2;

function writePoint(idx, p, n, sz, sway, stage, seed, tipW, phase, key, mulByte, rgb) {
  const h = idx * 12, b = idx * PT_BYTES;
  ptsI16[h] = q16(p[0] / PT_POS_SCALE);
  ptsI16[h + 1] = q16(p[1] / PT_POS_SCALE);
  ptsI16[h + 2] = q16(p[2] / PT_POS_SCALE);
  ptsI16[h + 3] = q16(seed * 2 - 1);
  ptsI8[b + 8] = q8s(n[0]);
  ptsI8[b + 9] = q8s(n[1]);
  ptsI8[b + 10] = q8s(n[2]);
  ptsI8[b + 11] = q8s(tipW / PT_TIP_SCALE);
  ptsI8[b + 12] = q8s(sz / PT_SIZE_SCALE);
  ptsU8[b + 13] = q8u(sway / PT_SWAY_SCALE);
  ptsU8[b + 14] = q8u(stage);
  const ph = phase / TWO_PI;
  ptsU8[b + 15] = q8u(ph - Math.floor(ph));
  ptsU8[b + 16] = rgb ? q8u(rgb[0]) : 0;
  ptsU8[b + 17] = rgb ? q8u(rgb[1]) : 0;
  ptsU8[b + 18] = rgb ? q8u(rgb[2]) : 0;
  ptsU8[b + 19] = mulByte;
  ptsU16[idx * 12 + 10] = key;
}

let ptsCount = 0;
let hairVertCount = 0;
let connVertCount = 0;
let dustCount = 0;

function packColKey(cat, t) {
  const step = Math.min(63, Math.max(0, (t * 63 + 0.5) | 0));
  return (cat << 6) | step;
}

function packColMul(m) {
  const v = ((m / 1.5) * 255 + 0.5) | 0;
  return v < 0 ? 0 : v > 255 ? 255 : v;
}
