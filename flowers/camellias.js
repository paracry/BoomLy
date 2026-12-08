// CAMELLIAS — formal rows of rounded, waxy petals around a crown of golden stamens.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'camellias',
    mix: { scale: 1.08, pts: 40000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.dahlia
    },
    air: (P) => P.dahlia
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, pushPtFixed, sampleSurface, petalSurface, addHeadBulb, headSway, makeFrame, mix3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const rows = [
      { n: 8, rB: 0.014, L: 0.112, half: 0.42, z0: 0.000, lift: 0.020, droop: 0.012, share: 0.32, t: 0.42 },
      { n: 8, rB: 0.012, L: 0.092, half: 0.44, z0: 0.012, lift: 0.026, droop: 0.008, share: 0.26, t: 0.36 },
      { n: 7, rB: 0.010, L: 0.070, half: 0.50, z0: 0.022, lift: 0.032, droop: 0.004, share: 0.18, t: 0.30 },
      { n: 6, rB: 0.009, L: 0.048, half: 0.56, z0: 0.030, lift: 0.036, droop: 0.000, share: 0.10, t: 0.24 }
    ];
    rows.forEach((Rw, ri) => {
      const per = Math.floor((ptsBudget * Rw.share) / Rw.n);
      for (let p = 0; p < Rw.n; p++) {
        const az = (p / Rw.n) * Math.PI * 2 + (ri % 2) * (Math.PI / Rw.n) + idx * 0.7;
        sampleSurface({
          fr, cat: COL.petal, sway, stage: 0.26 + ri * 0.03 + idx * 0.01, ao: 0.5 - ri * 0.06, flutter: 0.4 - ri * 0.08,
          f: (u, v) => {
            const w = Math.pow(Math.sin(Math.min(1, 0.08 + u / 0.6) * Math.PI / 2), 0.6);
            const r = (Rw.rB + u * Rw.L) * sc * (1 - 0.34 * v * v * u * u * u);
            const th = az + v * Rw.half * w;
            const z = (Rw.z0 + Math.sin(u * Math.PI * 0.5) * Rw.lift - u * u * Rw.droop + v * v * 0.008 * u) * sc;
            return [r * Math.cos(th), r * Math.sin(th), z];
          },
          ramp: (u) => Rw.t + u * 0.36
        }, per);
      }
    });
    // Golden stamen crown: cream filaments with gold anthers
    const nSt = 60;
    const perSt = Math.max(5, Math.floor((ptsBudget * 0.10) / nSt));
    for (let s = 0; s < nSt; s++) {
      const a = s * 2.39996323 + idx;
      const rr = Math.sqrt((s + 0.5) / nSt) * 0.016 * sc;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k < perSt; k++) {
        const t = k / (perSt - 1);
        const anther = t > 0.8;
        const r = rr + t * 0.008 * sc;
        pushPtFixed(fr.pt([ca * r, sa * r, (0.026 + t * 0.034) * sc]), fr.dir([ca * 0.5, sa * 0.5, 1]),
          anther ? mix3([1.0, 0.78, 0.18], [1.0, 0.9, 0.4], (s % 5) / 5) : [0.98, 0.92, 0.72], anther ? 1.75 : 1.2, sway, 0.5, rng());
      }
    }
    // Green sepals + bulb behind
    for (let s = 0; s < 5; s++) {
      petalSurface({
        fr, az: (s / 5) * Math.PI * 2 + idx, r0: 0.02 * sc, z0: -0.012 * sc, L: 0.05 * sc, W: 0.016 * sc,
        phi0: 1.6, a1: 0.2, a2: 0, wp: 0.5, wq: 0.6, outwardRadial: true, colCat: CAT.leaf, baseAO: 0.45,
        pts: Math.round(ptsBudget * 0.008), hairProb: 0, sway, stage: 0.2, flutterGain: 0.2
      });
    }
    addHeadBulb(fr, sc, 0.024, 0.02, Math.round(ptsBudget * 0.03), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.30 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.16 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.16 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.34,  0.82], scale: 1.10 },
      { hx:  0.32, hy: 0.16, hz:  0.18, axis: [ 0.46, 0.34,  0.82], scale: 1.10 }
    ];
    const headPts = Math.round(44000 * scaleB);
    const stemPts = Math.round(4400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.015, false); });
    addArchingLeaves(10, Math.round(4600 * scaleB), 'heart', -0.04);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
