// MARIGOLDS — ruffled orange pom-poms of short, crinkled petals.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'marigolds',
    mix: { scale: 1.15, pts: 25000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.sun
    },
    air: (P) => P.sun
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, sampleSurface, addHeadBulb, headSway, makeFrame, lerp } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const n = 96;
    const per = Math.floor((ptsBudget * 0.88) / n);
    for (let p = 0; p < n; p++) {
      const f = (p + 0.5) / n;                       // 0 = centre, 1 = rim
      const az = p * 2.39996323 + idx;
      const tilt = lerp(0.15, 1.55, Math.pow(f, 0.75));
      const r0 = Math.sqrt(f) * 0.040 * sc;
      const z0 = 0.040 * (1 - f * f) * sc;
      const L = (0.030 + 0.026 * f) * sc;
      const half = 0.30 + 0.12 * (1 - f);
      const sp = rng() * 6.28;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.26 + f * 0.12 + idx * 0.01, ao: 0.55, flutter: 0.3, rimFrac: 0.3,
        f: (u, v) => {
          const rr = r0 + Math.sin(tilt) * u * L;
          const zz = z0 + Math.cos(tilt) * u * L + 0.006 * sc * Math.sin(v * 10 + sp) * u * u;
          const th = az + v * half * Math.pow(Math.max(0, u), 0.4) * (0.6 + 0.4 * f);
          const crinkle = 1 - 0.10 * Math.abs(Math.sin(v * 6 + sp)) * u * u;
          return [rr * crinkle * Math.cos(th), rr * crinkle * Math.sin(th), zz];
        },
        ramp: (u) => 0.20 + f * 0.25 + u * 0.45
      }, per);
    }
    addHeadBulb(fr, sc, 0.024, 0.02, Math.round(ptsBudget * 0.06), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.60, hz:  0.00, axis: [ 0.02, 0.50,  0.86], scale: 1.36 },
      { hx:  0.33, hy: 0.46, hz:  0.06, axis: [ 0.48, 0.40,  0.78], scale: 1.28 },
      { hx: -0.34, hy: 0.48, hz:  0.08, axis: [-0.48, 0.40,  0.78], scale: 1.30 },
      { hx: -0.26, hy: 0.42, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.24 },
      { hx:  0.28, hy: 0.40, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.24 },
      { hx: -0.30, hy: 0.20, hz:  0.22, axis: [-0.44, 0.32,  0.84], scale: 1.20 },
      { hx:  0.30, hy: 0.18, hz:  0.20, axis: [ 0.44, 0.32,  0.84], scale: 1.18 },
      { hx:  0.04, hy: 0.32, hz:  0.28, axis: [ 0.06, 0.30,  0.95], scale: 1.12 },
      { hx:  0.52, hy: 0.26, hz: -0.10, axis: [ 0.80, 0.40,  0.42], scale: 1.10 },
      { hx: -0.52, hy: 0.28, hz: -0.08, axis: [-0.80, 0.40,  0.42], scale: 1.10 },
      { hx:  0.02, hy: 0.44, hz: -0.36, axis: [ 0.02, 0.46, -0.89], scale: 1.20 }
    ];
    const headPts = Math.round(28000 * scaleB);
    const stemPts = Math.round(3600 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.012, false); });
    addArchingLeaves(9, Math.round(4400 * scaleB), 'serrated', -0.04);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
