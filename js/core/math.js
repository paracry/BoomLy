// Small math helpers + seeded random. Shared by the page, the background builder and the
// check tool. No DOM access here.
'use strict';

const WAIST_Y = -0.34; // height of the ribbon tie (bouquet + card meshes are placed around it)
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function makeFrame(center, axis) {
  const Z = norm3(axis);
  let X = cross3([0, 1, 0], Z);
  if (Math.hypot(X[0], X[1], X[2]) < 1e-3) X = [1, 0, 0];
  else X = norm3(X);
  const Y = norm3(cross3(Z, X));
  return {
    pt: (p) => [
      center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]
    ],
    dir: (p) => norm3([
      X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]
    ])
  };
}

// Bouquet presets. `id` is what goes into share links, so never rename an id.

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
