// Builds one flower without a browser and saves its points for render.py (thumbnail maker).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(__dirname, 'tmp');
fs.mkdirSync(OUT, { recursive: true });
globalThis.self = globalThis;
for (const f of ['js/config.js','js/core/math.js','js/data/palettes.js','js/data/wraps.js','flowers/manifest.js','js/engine/colors.js','js/engine/points.js','js/engine/kit.js','js/engine/bouquet.js'])
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
const id = process.argv[2], wrapId = process.argv[3] || 'midnight', out = process.argv[4] || id, density = +(process.argv[5] || 750000);
function load(fid) { const m = FLOWERS[FLOWER_INDEX[fid]]; for (const d of m.uses) load(d); if (!Bloom.flowers[fid]) vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'flowers', fid + '.js'), 'utf8')); }
load(id);
const meta = FLOWERS[FLOWER_INDEX[id]];
const pal = PALETTES[meta.defaultPalette];
const W = WRAPS[wrapIndex(wrapId)];
const look = W.paper ? { paper: W.paper, line: TRIMS[trimIndex(W.line)].lo ? TRIMS[trimIndex(W.line)] : null, ribbon: TRIMS[trimIndex(W.ribbon)] } : { ribbon: TRIMS[1] };
generateBouquet(id, density);
buildColorLUT(pal, !!meta.natural, look);
const skipWrap = !W.paper;
const n = ptsCount, arr = [];
const S = PT_POS_SCALE / 32767;
for (let i = 0; i < n; i++) {
  if (skipWrap && i >= wrapPointStart && i < wrapPointStart + wrapPointCount) continue;
  const h = i * 12, b = i * 24, key = ptsU16[i * 12 + 10];
  let r, g, bl;
  if (key) { const m = ptsU8[b + 19] / 255 * 1.5, o = key * 3; r = Math.min(1, colorLUT[o] / 255 * m); g = Math.min(1, colorLUT[o+1] / 255 * m); bl = Math.min(1, colorLUT[o+2] / 255 * m); }
  else { r = ptsU8[b + 16] / 255; g = ptsU8[b + 17] / 255; bl = ptsU8[b + 18] / 255; }
  arr.push(ptsI16[h] * S, ptsI16[h+1] * S, ptsI16[h+2] * S, ptsI8[b+8] / 127, ptsI8[b+9] / 127, ptsI8[b+10] / 127, r, g, bl, Math.abs(ptsI8[b+12]) / 127 * PT_SIZE_SCALE);
}
fs.writeFileSync(path.join(OUT, out + '.bin'), Buffer.from(new Float32Array(arr).buffer));
console.log(id, wrapId, 'pts', n, 'wrap', wrapPointCount, 'nan', nanCount);
