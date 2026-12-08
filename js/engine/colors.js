// Colour categories + the palette lookup table (LUT) the GPU uses to colour every point.
//
// Category ids are fixed numbers, so the page and the background builder always agree:
//   0..11                     shared parts (stem, leaf, bark, ribbon, stamen, thorn, wrap paper, wrap trim)
//   12 + flowerIndex*8 + k    the k-th entry of that flower's `colors` (max 8 per flower)
// A point stores (category << 6 | ramp step). Changing palette only rebuilds this small table.
'use strict';

const CAT_FIXED  = 0;  // colour baked into the point (pushPtFixed)
const CAT_STEM   = 1;
const CAT_LEAF   = 2;
const CAT_BARK   = 3;
const CAT_RIBBON = 4;
const CAT_STAMEN = 5;
const CAT_THORN  = 6;
const CAT_WRAP   = 7;  // wrapping paper (colour from the chosen wrap, not the flower palette)
const CAT_WRAP_LINE = 8;  // trim lines on the paper
const CORE_CATS  = 12;
const CATS_PER_FLOWER = 8;
const CAT = { fixed: CAT_FIXED, stem: CAT_STEM, leaf: CAT_LEAF, bark: CAT_BARK, ribbon: CAT_RIBBON, stamen: CAT_STAMEN, thorn: CAT_THORN, wrap: CAT_WRAP, wrapLine: CAT_WRAP_LINE };

const CAT_COUNT = CORE_CATS + FLOWERS.length * CATS_PER_FLOWER;
if (CAT_COUNT > 1023) throw new Error('Too many flowers for the colour table (max ~127)');
const LUT_STEPS = 64;
const colorLUT  = new Float32Array(CAT_COUNT * LUT_STEPS * 3);

function fillLUT3(cat, cBase, cMid, cTip, multRgb) {
  const baseIdx = cat * LUT_STEPS;
  const mr = multRgb ? multRgb[0] : 1.0;
  const mg = multRgb ? multRgb[1] : 1.0;
  const mb = multRgb ? multRgb[2] : 1.0;
  for (let s = 0; s < LUT_STEPS; s++) {
    const t = s / (LUT_STEPS - 1);
    const col = t < 0.5
      ? mix3(cBase, cMid, t * 2.0)
      : mix3(cMid, cTip, (t - 0.5) * 2.0);
    const o = (baseIdx + s) * 3;
    colorLUT[o + 0] = col[0] * mr * 255.0;
    colorLUT[o + 1] = col[1] * mg * 255.0;
    colorLUT[o + 2] = col[2] * mb * 255.0;
  }
}

function fillLUT2(cat, cLo, cHi) {
  const baseIdx = cat * LUT_STEPS;
  for (let s = 0; s < LUT_STEPS; s++) {
    const t = s / (LUT_STEPS - 1);
    const o = (baseIdx + s) * 3;
    colorLUT[o + 0] = lerp(cLo[0], cHi[0], t) * 255.0;
    colorLUT[o + 1] = lerp(cLo[1], cHi[1], t) * 255.0;
    colorLUT[o + 2] = lerp(cLo[2], cHi[2], t) * 255.0;
  }
}

function fillAny(cat, r) {
  if (!r) return;
  if (r.lo) fillLUT2(cat, r.lo, r.hi);
  else fillLUT3(cat, r.base, r.mid, r.tip, r.mult);
}

// Rebuild the whole table for the current palette.
// natural = a mixed preset shown in its own colours: every flower uses its manifest `mixPalette`.
// look = { paper: {lo,hi}, line: {lo,hi} | null, ribbon: {lo,hi} } from the wrap choices.
function buildColorLUT(pal, natural, look) {
  fillLUT2(CAT_STEM,   pal.stem.lo, pal.stem.hi);
  fillLUT3(CAT_LEAF,   pal.leaf.lo, pal.leaf.hi, pal.leaf.rim);
  fillLUT2(CAT_BARK,   pal.bark.lo, pal.bark.hi);
  const rib = (look && look.ribbon) || pal.ribbon;
  fillLUT2(CAT_RIBBON, rib.lo, rib.hi);
  if (look && look.paper) {
    fillLUT2(CAT_WRAP, look.paper.lo, look.paper.hi);
    const line = look.line || look.paper;   // no trim = lines take the paper colour (invisible)
    fillLUT2(CAT_WRAP_LINE, line.lo, line.hi);
  }
  fillLUT2(CAT_STAMEN, [0.52, 0.32, 0.04], pal.stamen);
  fillLUT2(CAT_THORN,  pal.stem.lo, [0.42, 0.16, 0.14]);
  for (const id in Bloom.flowers) {
    const def = Bloom.flowers[id];
    const meta = FLOWERS[FLOWER_INDEX[id]];
    const P = natural ? PALETTES[meta.mixPaletteIdx] : pal;
    for (const key in def.colors) fillAny(def.cat[key], def.colors[key](P, pal));
  }
}

// Colour ramp for the drifting petals around the bouquet.
function airPetalRamp(meta, pal, natural) {
  const def = Bloom.flowers[meta.id];
  const P = natural ? PALETTES[meta.mixPaletteIdx] : pal;
  if (def && def.air) return def.air(P, pal);
  return P.sakura;
}
