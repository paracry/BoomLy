// ANEMONES — six rounded silky petals around a black dome and a ring of dark stamens.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'anemones',
    mix: { scale: 1.1, pts: 40000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.lift(Bloom.ramp.mix(P.sakura, P.calla, 0.5), 0.2)
    },
    air: (P) => Bloom.ramp.lift(Bloom.ramp.mix(P.sakura, P.calla, 0.5), 0.2)
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, setClosed, pushPtFixed, sampleSurface, petalSurface, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const per = Math.floor((ptsBudget * 0.74) / 6);
    for (let p = 0; p < 6; p++) {
      const inner = p >= 3;
      const az = (p % 3) * (Math.PI * 2 / 3) + (inner ? Math.PI / 3 : 0) + idx * 0.7;
      const L = (inner ? 0.110 : 0.122) * sc;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.27 + idx * 0.02, ao: 0.55, flutter: 0.7,
        f: (u, v) => {
          const w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * u))), 0.4);
          const r = (0.010 * sc + u * L) * (1 - 0.15 * v * v * u * u);
          const th = az + v * 0.64 * w;
          const z = (Math.sin(u * Math.PI * 0.6) * 0.030 + v * v * 0.008 * u + (inner ? 0.004 : 0)) * sc;
          return [r * Math.cos(th), r * Math.sin(th), z];
        },
        ramp: (u) => 0.05 + u * 0.9,
        mul: () => (inner ? 0.95 : 1.0)
      }, per);
    }
    // Black velvet dome
    const domePts = Math.round(ptsBudget * 0.09);
    setClosed(true);
    for (let i = 0; i < domePts; i++) {
      const a = rng() * Math.PI * 2, h = Math.sqrt(rng());
      const r = 0.026 * sc * Math.sqrt(1 - h * h * 0.9);
      const z = (0.006 + h * 0.024) * sc;
      pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, z]), fr.dir(norm3([Math.cos(a) * (1 - h), Math.sin(a) * (1 - h), h + 0.2])),
        [0.05, 0.05, 0.08], 1.55, sway, 0.42, rng());
    }
    setClosed(false);
    // Ring of blue-black stamens
    const stam = 80;
    const perS = Math.max(4, Math.floor((ptsBudget * 0.10) / stam));
    for (let s = 0; s < stam; s++) {
      const a = (s / stam) * Math.PI * 2 + rng() * 0.06;
      const ca = Math.cos(a), sa = Math.sin(a);
      const len = (0.016 + rng() * 0.010) * sc;
      for (let k = 0; k < perS; k++) {
        const t = k / (perS - 1);
        const r = 0.026 * sc + t * len;
        const z = (0.010 + t * 0.014) * sc;
        const anther = t > 0.78;
        pushPtFixed(fr.pt([ca * r, sa * r, z]), fr.dir([ca, sa, 0.8]),
          anther ? [0.10, 0.08, 0.20] : [0.08, 0.07, 0.10], anther ? 1.75 : 1.15, sway, 0.48, rng());
      }
    }
    // Frilly green collar a little below the flower
    for (let b = 0; b < 3; b++) {
      petalSurface({
        fr, az: (b / 3) * Math.PI * 2 + idx + 0.5, r0: 0.02 * sc, z0: -0.05 * sc, L: 0.075 * sc, W: 0.022 * sc,
        phi0: 1.35, a1: 0.3, a2: 0.1, ruffle: 0.012 * sc, outwardRadial: true, colCat: CAT.leaf, baseAO: 0.45,
        pts: Math.round(ptsBudget * 0.025), hairProb: 0.05, hairLen: 0.008 * sc, sway: sway * 0.9, stage: 0.2, flutterGain: 0.4
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.58, hz:  0.00, axis: [ 0.02, 0.50,  0.86], scale: 1.30 },
      { hx:  0.34, hy: 0.42, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.22 },
      { hx: -0.35, hy: 0.44, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.22 },
      { hx: -0.26, hy: 0.38, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.18 },
      { hx:  0.28, hy: 0.38, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.18 },
      { hx: -0.30, hy: 0.18, hz:  0.22, axis: [-0.44, 0.34,  0.83], scale: 1.12 },
      { hx:  0.32, hy: 0.18, hz:  0.20, axis: [ 0.46, 0.34,  0.82], scale: 1.12 }
    ];
    const headPts = Math.round(44000 * scaleB);
    const stemPts = Math.round(4400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.012, false); });
    addArchingLeaves(8, Math.round(4400 * scaleB), 'serrated', -0.05);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
