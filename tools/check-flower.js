#!/usr/bin/env node
// Flower checker — builds a flower exactly like the app does (no browser needed) and reports problems.
//
//   node tools/check-flower.js tulips              check one flower from the manifest
//   node tools/check-flower.js --all               check every flower
//   node tools/check-flower.js --file flowers/_template.js   check a file that is not in the manifest yet
//
// Exit code 1 when something must be fixed.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const CORE = ['js/config.js', 'js/core/math.js', 'js/data/palettes.js', 'js/data/wraps.js', 'flowers/manifest.js',
  'js/engine/colors.js', 'js/engine/points.js', 'js/engine/kit.js', 'js/engine/bouquet.js'];
const TARGET = 750000;
const TEST_MIX = ['roses', 'daisies', 'tulips'];

// Everything runs in Node's own global scope (fast), loaded once per process.
let coreLoaded = false;
function makeContext(extraManifestId) {
  if (coreLoaded) return null;
  coreLoaded = true;
  globalThis.self = globalThis;
  for (const f of CORE) {
    let src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f === 'flowers/manifest.js' && extraManifestId) {
      src = src.replace('const FLOWERS = [', `const FLOWERS = [\n  { id: '${extraManifestId}', name: 'Test', icon: '*', palette: 'pink', seed: 12345 },`);
    }
    vm.runInThisContext(src, { filename: f });
  }
  return null;
}

const run = (ctx, code) => vm.runInThisContext(code);

function loadWithDeps(ctx, id, fileOverride, seen = new Set()) {
  if (seen.has(id)) return;
  seen.add(id);
  const meta = run(ctx, `FLOWERS[FLOWER_INDEX[${JSON.stringify(id)}]]`);
  if (!meta) throw new Error(`"${id}" is not in flowers/manifest.js`);
  for (const dep of meta.uses) loadWithDeps(ctx, dep, null, seen);
  if (run(ctx, `!!Bloom.flowers[${JSON.stringify(id)}]`)) return; // already loaded in this process
  const file = fileOverride || path.join(ROOT, 'flowers', id + '.js');
  vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: path.relative(ROOT, file) });
  if (!run(ctx, `!!Bloom.flowers[${JSON.stringify(id)}]`)) throw new Error(`${path.relative(ROOT, file)} did not call Bloom.flower(F) with id "${id}"`);
}

function hash(u8) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < u8.length; i += 7) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16);
}

function check(id, fileOverride) {
  let mixArg = 'undefined';
  const errors = [], warns = [], info = [];
  const file = fileOverride || path.join(ROOT, 'flowers', id + '.js');
  const rel = path.relative(ROOT, file);
  if (!fs.existsSync(file)) return { id, errors: [`missing file ${rel}`], warns, info };
  const src = fs.readFileSync(file, 'utf8');

  // ---- static rules ----
  if (/Math\.random\s*\(/.test(src)) errors.push('uses Math.random() — use K.rng() so links always rebuild the same bouquet');
  if (/\b(document|window|localStorage|fetch|XMLHttpRequest)\b/.test(src)) errors.push('touches the page (document/window/fetch) — flower files must only build geometry');
  if (/\bDate\.now\b|performance\.now/.test(src)) errors.push('uses time — geometry must be the same every time');
  if (!/^\(\(\) => \{/m.test(src)) warns.push('file is not wrapped in (() => { ... })(); — helper names may clash with other flowers');
  if (!/Bloom\.flower\(F\)/.test(src)) errors.push('missing Bloom.flower(F) at the end');

  let ctx;
  try {
    ctx = makeContext(fileOverride ? id : null);
    loadWithDeps(ctx, id, fileOverride);
    if (run(ctx, `!!FLOWERS[FLOWER_INDEX[${JSON.stringify(id)}]].custom`)) {   // "Make your own": test with a sample mix
      for (const m of TEST_MIX) loadWithDeps(ctx, m, null);
      mixArg = JSON.stringify(TEST_MIX);
    }
  } catch (e) {
    errors.push('load failed: ' + e.message);
    return { id, errors, warns, info };
  }

  // ---- colours ----
  try {
    const bad = run(ctx, `(() => {
      const def = Bloom.flowers[${JSON.stringify(id)}]; const out = [];
      const okC = (c) => Array.isArray(c) && c.length === 3 && c.every((x) => typeof x === 'number' && isFinite(x) && x >= 0 && x <= 1.5);
      for (const P of PALETTES) for (const k in def.colors) {
        const r = def.colors[k](P, P);
        const ok = r && (r.lo ? okC(r.lo) && okC(r.hi) : okC(r.base) && okC(r.mid) && okC(r.tip));
        if (!ok) out.push(k + ' @ ' + P.id);
      }
      if (def.air) for (const P of PALETTES) { const r = def.air(P, P); if (!r || !okC(r.mid) || !okC(r.tip)) out.push('air @ ' + P.id); }
      return out.slice(0, 6).join(', ');
    })()`);
    if (bad) errors.push('colour function returns an invalid ramp for: ' + bad);
  } catch (e) { errors.push('colour function threw: ' + e.message); }

  // ---- build ----
  let a, ms;
  try {
    const t0 = Date.now();
    a = run(ctx, `buildPacked('full', 1, ${JSON.stringify(id)}, ${TARGET}, ${mixArg})`);
    ms = Date.now() - t0;
  } catch (e) {
    errors.push('build() threw: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '));
    return { id, errors, warns, info };
  }
  const nan = run(ctx, 'nanCount');
  if (nan) errors.push(`${nan} points have NaN/Infinity values (check divisions and Math.pow of negatives)`);

  // ---- determinism ----
  const b = run(ctx, `buildPacked('full', 1, ${JSON.stringify(id)}, ${TARGET}, ${mixArg})`);
  if (hash(a.pts) !== hash(b.pts) || a.ptsCount !== b.ptsCount) errors.push('not deterministic: two builds differ (use only K.rng)');

  // ---- streaming: does it appear part by part? ----
  try {
    const sp = run(ctx, `(() => { const sizes = []; let total = 0; streamBouquet(1, ${JSON.stringify(id)}, ${TARGET}, (m) => { sizes.push(m.p1 - m.p0); total += m.p1 - m.p0; }, ${mixArg}); return { sizes, total }; })()`);
    const real = sp.sizes.filter((n) => n > 0);
    info.push(`pieces ${real.length} (largest ${Math.round(Math.max(...real) / 1000)}k points)`);
    if (sp.total !== a.ptsCount) errors.push(`streamed build has ${sp.total} points but the normal build has ${a.ptsCount}`);
    if (real.length < 4) warns.push('builds in very few pieces — call K.flush() after each flower head + stem so the bouquet can appear part by part');
  } catch (e) { errors.push('streaming build threw: ' + e.message); }
  // ---- size & bounds ----
  const wrapPts = run(ctx, 'wrapPointCount');
  const pts = a.ptsCount - wrapPts;        // the flower itself (wrapping paper is shared, counted apart)
  const pScale = run(ctx, `Bloom.flowers[${JSON.stringify(id)}].pointScale || 1`);
  info.push(`points ${pts.toLocaleString()} (target ~${TARGET.toLocaleString()}) + wrap ${wrapPts.toLocaleString()}, hairs ${(a.hairCount / 2) | 0}, threads ${(a.connCount / 2) | 0}, build ${ms} ms`);
  if (a.ptsCount >= run(ctx, 'MAX_POINTS')) errors.push('hit the point cap — lower the budgets or pointScale');
  else if (pts > TARGET * 1.25 || pts < TARGET * 0.75) {
    const suggest = Math.round(pScale * TARGET / pts * 100) / 100;
    warns.push(`point total is far from ${TARGET.toLocaleString()} — try pointScale: ${suggest}`);
  }
  if (a.hairCount / 2 > 150000) warns.push('very many hairs — may look fuzzy and cost speed');

  const i16 = new Int16Array(a.pts.buffer, a.pts.byteOffset, a.pts.byteLength / 2);
  const S = run(ctx, 'PT_POS_SCALE') / 32767;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], clipped = 0;
  const wrapStart = run(ctx, 'wrapPointStart');
  for (let i = 0; i < wrapStart; i++) {
    for (let k = 0; k < 3; k++) {
      const q = i16[i * 12 + k];
      if (q === 32767 || q === -32767) clipped++;
      const v = q * S;
      if (v < mn[k]) mn[k] = v;
      if (v > mx[k]) mx[k] = v;
    }
  }
  const f2 = (v) => v.toFixed(2);
  info.push(`extent x ${f2(mn[0])}..${f2(mx[0])}, y ${f2(mn[1])}..${f2(mx[1])}, z ${f2(mn[2])}..${f2(mx[2])}`);
  if (clipped) errors.push(`${clipped} coordinates are outside the allowed space (±1.25) and got squashed`);
  if (mx[1] > 1.05) warns.push('reaches above y 1.05 — may be cut off at the top of phone screens');
  if (Math.max(-mn[0], mx[0]) > 0.85) warns.push('wider than ±0.85 — may be cut off at the sides of phone screens');
  return { id, errors, warns, info };
}

// ---- main ----
const args = process.argv.slice(2);
let jobs = [];
if (args[0] === '--all') {
  const ctx = makeContext();
  jobs = run(ctx, 'FLOWERS.map((f) => f.id)').map((id) => [id, null]);
} else if (args[0] === '--file' && args[1]) {
  const file = path.resolve(args[1]);
  const m = fs.readFileSync(file, 'utf8').match(/id:\s*'([^']+)'/);
  if (!m) { console.error('Could not find  id: \'...\'  in ' + args[1]); process.exit(1); }
  jobs = [[m[1], file]];
} else if (args[0]) {
  jobs = [[args[0], null]];
} else {
  console.log('usage: node tools/check-flower.js <id> | --all | --file <path>');
  process.exit(1);
}

let failed = 0;
for (const [id, file] of jobs) {
  const r = check(id, file);
  const status = r.errors.length ? 'FAIL' : (r.warns.length ? 'WARN' : 'OK  ');
  console.log(`\n${status} ${id}`);
  r.info.forEach((s) => console.log('   ' + s));
  r.warns.forEach((s) => console.log('   ! ' + s));
  r.errors.forEach((s) => console.log('   X ' + s));
  if (r.errors.length) failed++;
}
console.log(failed ? `\n${failed} flower(s) need fixing.` : '\nAll good.');
process.exit(failed ? 1 : 0);
