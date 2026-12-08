// LILIES — six recurved, speckled petals with long stamens.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'lilies',
    mix: { scale: 1.04, pts: 40000 },   // lets this flower join "Make your own"
    colors: {
      petal:   (P) => P.lily,
      speckle: (P) => ({ ...P.lily, mult: [0.22, 0.08, 0.16] })
    },
    air: (P) => P.lily
  };

  function head(K, L, ptsBudget, li) {
    const COL = F.cat;
    const { rng, pushPtFixed, petalSurface, makeFrame, clamp, lerp, mix3, WAIST_Y } = K;
    const fr = makeFrame([L.hx, L.hy, L.hz], L.axis);
    const sc = L.scale;
    const sway = clamp((L.hy - WAIST_Y) * 1.08, 0.25, 1.25);
    const perPetal = Math.floor((ptsBudget * 0.86) / 6);

    for (let p = 0; p < 6; p++) {
      const isInner = p < 3;
      const az = ((p % 3) * (Math.PI * 2 / 3)) + (isInner ? 0 : Math.PI / 3) + li * 0.35;
      petalSurface({
        fr, az, r0: 0.016 * sc, z0: 0.0,
        L: (isInner ? 0.32 : 0.305) * sc, W: (isInner ? 0.072 : 0.062) * sc,
        phi0: 0.56, a1: 0.85, a2: 0.92, wp: 0.65, wq: 0.72,
        cup: 0.014 * sc, groove: 0.008 * sc, ruffle: 0.009 * sc, outwardZ: true, speckleCat: COL.speckle,
        colCat: COL.petal, baseAO: 0.34,
        pts: perPetal, hairProb: 0.32, hairLen: 0.016 * sc, sway, stage: 0.26 + li * 0.025
      });
    }

    const stamPts = Math.round(ptsBudget * 0.14);
    const perSt = Math.floor(stamPts / 6);
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + li * 0.35 + 0.26;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = 0; i < perSt; i++) {
        const isAnther = i > perSt * 0.68;
        if (!isAnther) {
          const u = rng();
          const r = (0.010 + Math.pow(u, 1.3) * 0.095) * sc;
          const z = (0.02 + u * 0.22 - u * u * 0.03) * sc;
          pushPtFixed(fr.pt([r * ca, r * sa, z]), fr.dir([ca, sa, 0.5]), mix3([0.36, 0.74, 0.22], [0.84, 0.96, 0.44], u),
            1.42, sway, 0.48 + u * 0.10, rng());
        } else {
          const t = (rng() - 0.5) * 0.036 * sc;
          const r = 0.105 * sc, z = 0.21 * sc;
          const pos = [r * ca - t * sa + (rng() - 0.5) * 0.007 * sc, r * sa + t * ca + (rng() - 0.5) * 0.007 * sc, z + (rng() - 0.5) * 0.009 * sc];
          pushPtFixed(fr.pt(pos), fr.dir([ca, sa, 0.8]), [1.0, lerp(0.46, 0.76, rng()), 0.08], 1.88 + rng() * 0.65, sway, 0.55, rng());
        }
      }
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.54, hz: -0.02, axis: [ 0.04, 0.72,  0.68], scale: 1.12 },
      { hx:  0.32, hy: 0.42, hz: -0.02, axis: [ 0.46, 0.64,  0.60], scale: 1.04 },
      { hx: -0.34, hy: 0.44, hz:  0.08, axis: [-0.46, 0.64,  0.60], scale: 1.06 },
      { hx: -0.24, hy: 0.38, hz: -0.26, axis: [-0.38, 0.68, -0.62], scale: 1.00 },
      { hx:  0.26, hy: 0.38, hz: -0.24, axis: [ 0.38, 0.68, -0.62], scale: 1.00 },
      { hx: -0.30, hy: 0.22, hz:  0.20, axis: [-0.42, 0.58,  0.68], scale: 0.96 }
    ];
    const headPts = Math.round(45000 * scaleB);
    const stemPts = Math.round(5400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });
    addArchingLeaves(10, Math.round(5200 * scaleB), 'lance', -0.04);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
