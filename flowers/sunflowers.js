// SUNFLOWERS — golden ray petals, seed-spiral disk and a bud.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'sunflowers',
    mix: { scale: 0.94, pts: 42000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.sun
    },
    air: (P) => P.sun
  };

  function head(K, S, ptsBudget, si) {
    const COL = F.cat;
    const { rng, CAT, pushPt, pushPtFixed, pushHairFixed, petalSurface, makeFrame, clamp, lerp, mix3, norm3, WAIST_Y } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = clamp((S.hy - WAIST_Y) * 1.08, 0.25, 1.25);

    const petalBudget = Math.round(ptsBudget * 0.56);
    const rings = [
      { count: 16, r0: 0.106 * sc, z0:  0.008 * sc, L: 0.215 * sc, W: 0.044 * sc, phi0: 1.38, a1: 0.20, a2: 0.18, ph: 0.0 },
      { count: 16, r0: 0.102 * sc, z0: -0.010 * sc, L: 0.228 * sc, W: 0.042 * sc, phi0: 1.48, a1: 0.24, a2: 0.22, ph: Math.PI / 16 }
    ];
    for (const rg of rings) {
      const perP = Math.floor((petalBudget * 0.5) / rg.count);
      for (let p = 0; p < rg.count; p++) {
        const az = (p / rg.count) * Math.PI * 2 + rg.ph + si * 0.15;
        petalSurface({
          fr, az, r0: rg.r0, z0: rg.z0, L: rg.L, W: rg.W,
          phi0: rg.phi0, a1: rg.a1, a2: rg.a2, wp: 0.65, wq: 0.68,
          cup: 0.008 * sc, groove: 0.011 * sc, ruffle: 0.005 * sc, outwardZ: true,
          colCat: COL.petal, baseAO: 0.34,
          pts: perP, hairProb: 0.06, hairLen: 0.012 * sc, sway, stage: 0.26 + si * 0.025
        });
      }
    }

    const diskPts = Math.round(ptsBudget * 0.24);
    const goldenAngle = 2.39996323;
    const diskR = 0.112 * sc;
    const seedCount = 300;
    const ptsPerSeed = Math.max(6, Math.floor(diskPts / seedCount));
    for (let s = 0; s < seedCount; s++) {
      const frac = (s + 0.5) / seedCount;
      const r = Math.sqrt(frac) * diskR;
      const th = s * goldenAngle;
      const lx = Math.cos(th) * r, ly = Math.sin(th) * r;
      const lz = Math.cos(Math.sqrt(frac) * 1.15) * 0.036 * sc;
      const ln = norm3([lx * 1.8, ly * 1.8, 0.40 * sc]);
      const col = frac < 0.07 ? [0.68, 0.78, 0.22] : [lerp(0.08, 0.26, frac), lerp(0.03, 0.11, frac), lerp(0.01, 0.03, frac)];
      for (let k = 0; k < ptsPerSeed; k++) {
        const j = 0.004 * sc;
        pushPtFixed(fr.pt([lx + (rng() - 0.5) * j, ly + (rng() - 0.5) * j, lz + (rng() - 0.5) * j]),
          fr.dir(ln), col, 1.48 + rng() * 0.52, sway, 0.42 + frac * 0.10, rng());
      }
    }

    const coronaPts = Math.round(ptsBudget * 0.09);
    for (let i = 0; i < coronaPts; i++) {
      const th = rng() * Math.PI * 2, band = rng();
      const r = (0.098 + band * 0.024) * sc;
      const lz = (0.018 + Math.sin(band * Math.PI) * 0.014) * sc;
      const wPos = fr.pt([Math.cos(th) * r, Math.sin(th) * r, lz]);
      const wNorm = fr.dir([Math.cos(th) * 0.4, Math.sin(th) * 0.4, 0.9]);
      const col = mix3([0.92, 0.48, 0.04], [1.00, 0.92, 0.34], band);
      const seed = rng();
      pushPtFixed(wPos, wNorm, col, 1.70 + rng() * 0.65, sway, 0.48, seed);
      if (rng() < 0.05) {
        const hl = 0.010 * sc;
        pushHairFixed(wPos, [wPos[0] + wNorm[0] * hl, wPos[1] + wNorm[1] * hl, wPos[2] + wNorm[2] * hl], col, 0.50, [1.0, 0.96, 0.55], 0.12, sway, 0.48, seed);
      }
    }

    const calyxPts = Math.round(ptsBudget * 0.11);
    const domePts = Math.round(calyxPts * 0.48);
    for (let i = 0; i < domePts; i++) {
      const frac = rng(), th = rng() * Math.PI * 2;
      const r = Math.sqrt(frac) * 0.116 * sc;
      const lz = (-0.014 - (1.0 - frac) * 0.042) * sc;
      pushPt(fr.pt([Math.cos(th) * r, Math.sin(th) * r, lz]), fr.dir(norm3([Math.cos(th) * 0.5, Math.sin(th) * 0.5, -0.85])),
        CAT.leaf, (0.25 + frac * 0.70) * 0.5, 1.0, 1.55, sway, 0.22, rng());
    }
    const bractPer = Math.floor((calyxPts - domePts) / 12);
    for (let b = 0; b < 12; b++) {
      const az = (b / 12) * Math.PI * 2 + si * 0.3;
      petalSurface({
        fr, az, r0: 0.060 * sc, z0: -0.022 * sc, L: 0.115 * sc, W: 0.028 * sc,
        phi0: 1.85, a1: -0.25, a2: 0.15, outwardRadial: true,
        colCat: CAT.leaf, baseAO: 0.45,
        pts: bractPer, hairProb: 0.38, hairLen: 0.016 * sc, sway, stage: 0.20
      });
    }
  }

  function budHead(K, B, ptsBudget) {
    const { CAT, petalSurface, makeFrame, clamp, WAIST_Y } = K;
    const fr = makeFrame([B.hx, B.hy, B.hz], B.axis);
    const sc = B.scale;
    const sway = clamp((B.hy - WAIST_Y) * 1.08, 0.25, 1.25);
    const sepPts = Math.floor(ptsBudget / 9);
    for (let s = 0; s < 9; s++) {
      const az = (s / 9) * Math.PI * 2;
      petalSurface({
        fr, az, r0: 0.024 * sc, z0: -0.01 * sc, L: 0.14 * sc, W: 0.032 * sc,
        phi0: 0.62, a1: -0.35, a2: 0.45, outwardRadial: true,
        colCat: CAT.leaf, baseAO: 0.40,
        pts: sepPts, hairProb: 0.42, hairLen: 0.017 * sc, sway, stage: 0.24
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.18, hy: 0.54, hz:  0.02, axis: [-0.14, 0.26,  0.96], scale: 1.24 },
      { hx:  0.34, hy: 0.30, hz:  0.00, axis: [ 0.30, 0.22,  0.93], scale: 1.12 },
      { hx: -0.38, hy: 0.08, hz:  0.08, axis: [-0.36, 0.14,  0.92], scale: 0.98 },
      { hx:  0.26, hy: -0.06, hz: -0.22, axis: [ 0.58, 0.16, -0.80], scale: 0.96 }
    ];
    const headPts = Math.round(62000 * scaleB);
    const stemPts = Math.round(6800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.020, false); });
    const bud = { hx: 0.18, hy: 0.68, hz: -0.16, axis: [0.22, 0.92, -0.18], scale: 0.92 };
    budHead(K, bud, Math.round(15500 * scaleB));
    addStem(bud.hx, bud.hy, bud.hz, Math.round(4600 * scaleB), 0.015, false);
    addArchingLeaves(8, Math.round(6400 * scaleB), 'heart', -0.08);

  }

  F.parts = { head, budHead };
  F.build = build;
  Bloom.flower(F);
})();
