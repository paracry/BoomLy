// CHRYSANTHEMUMS — a dense, incurved ball of hundreds of slim curling quills.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'chrysanthemums',
    mix: { scale: 1.13, pts: 41000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.sun
    },
    air: (P) => P.sun
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, pushPt, addHeadBulb, headSway, makeFrame, norm3, cross3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const Rb = 0.095 * sc;
    const cz = 0.030 * sc;
    const Q = 150;
    const per = Math.max(20, Math.floor((ptsBudget * 0.90) / Q));
    for (let q = 0; q < Q; q++) {
      const f = (q + 0.5) / Q;
      const polar = Math.acos(1 - f * 1.72);          // from the top down past the equator
      const az = q * 2.39996323 + idx;
      const d = [Math.sin(polar) * Math.cos(az), Math.sin(polar) * Math.sin(az), Math.cos(polar)];
      const t1 = norm3(cross3([0, 0, 1], d[2] > 0.999 ? [1, 0, 0] : d));
      const up = norm3(cross3(d, t1));                 // direction toward the ball's top
      const len = (0.42 + 0.30 * Math.sin(polar)) * Rb;
      const W = 0.017 * sc * (0.8 + 0.4 * Math.sin(polar));
      const phase = rng() * 6.28;
      for (let k = 0; k < per; k++) {
        const u = Math.pow(rng(), 0.8), v = rng() * 2 - 1;
        const rad = Rb * 0.45 + u * len;
        const curl = u * u * 0.85 * len;              // tips curl in toward the top
        const w = W * Math.sin(Math.PI * Math.min(0.96, 0.15 + 0.85 * u));
        const roll = v * v * 0.45 * w;                // spoon: edges roll up
        const p = [
          d[0] * rad + up[0] * curl + t1[0] * v * w + d[0] * roll,
          d[1] * rad + up[1] * curl + t1[1] * v * w + d[1] * roll,
          d[2] * rad + up[2] * curl + t1[2] * v * w + d[2] * roll + cz
        ];
        const n = norm3([d[0] + up[0] * u * 0.8 + t1[0] * v * 0.5, d[1] + up[1] * u * 0.8 + t1[1] * v * 0.5, d[2] + up[2] * u * 0.8 + t1[2] * v * 0.5]);
        const t = 0.22 + (1 - f) * 0.22 + u * 0.5;
        const m = 0.62 + 0.38 * u;
        pushPt(fr.pt(p), fr.dir(n), COL.petal, t, m, 1.45 + rng() * 0.5, sway, 0.26 + f * 0.12 + idx * 0.01, rng(), u * 0.25, phase);
      }
    }
    addHeadBulb(fr, sc, 0.03, 0.03, Math.round(ptsBudget * 0.06), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.58, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.36 },
      { hx:  0.34, hy: 0.42, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.26 },
      { hx: -0.35, hy: 0.44, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.26 },
      { hx: -0.26, hy: 0.38, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.22 },
      { hx:  0.28, hy: 0.38, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.22 },
      { hx: -0.30, hy: 0.18, hz:  0.22, axis: [-0.44, 0.34,  0.83], scale: 1.16 },
      { hx:  0.32, hy: 0.18, hz:  0.20, axis: [ 0.46, 0.34,  0.82], scale: 1.16 }
    ];
    const headPts = Math.round(46000 * scaleB);
    const stemPts = Math.round(4400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.014, false); });
    addArchingLeaves(9, Math.round(4400 * scaleB), 'serrated', -0.05);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
