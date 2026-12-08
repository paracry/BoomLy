// COSMOS — airy flowers with eight notched petals and a golden centre on thin, wavy stems.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'cosmos',
    mix: { scale: 0.94, pts: 24000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.mix(P.sakura, P.lily, 0.35)
    },
    air: (P) => P.sakura
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, pushPtFixed, sampleSurface, addHeadBulb, headSway, makeFrame, mix3, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const per = Math.floor((ptsBudget * 0.80) / 8);
    for (let p = 0; p < 8; p++) {
      const az = (p / 8) * Math.PI * 2 + idx * 0.4;
      const sp = rng() * 6.28;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.28 + idx * 0.015, ao: 0.6, flutter: 0.9, rimFrac: 0.2,
        f: (u, v) => {
          const notch = u > 0.86 ? 0.014 * ((u - 0.86) / 0.14) * (0.5 + 0.5 * Math.cos(v * Math.PI * 3)) : 0;
          const r = (0.016 + u * 0.118 - notch) * sc;
          const th = az + v * 0.34 * Math.pow(Math.max(0, u), 0.35);
          const z = (Math.sin(u * Math.PI * 0.5) * 0.014 + 0.004 * Math.sin(v * 5 + sp) * u + v * v * 0.006 * u) * sc;
          return [r * Math.cos(th), r * Math.sin(th), z];
        },
        ramp: (u) => 0.30 + u * 0.55
      }, per);
    }
    // golden disk florets
    const nF = 120;
    const perF = Math.max(4, Math.floor((ptsBudget * 0.14) / nF));
    for (let f = 0; f < nF; f++) {
      const frac = (f + 0.5) / nF;
      const r = Math.sqrt(frac) * 0.022 * sc, th = f * 2.39996323;
      const lx = Math.cos(th) * r, ly = Math.sin(th) * r, lz = (0.010 + 0.012 * (1 - frac)) * sc;
      const col = mix3([0.98, 0.84, 0.18], [0.90, 0.56, 0.08], frac);
      for (let k = 0; k < perF; k++) {
        const j = 0.0024 * sc;
        pushPtFixed(fr.pt([lx + (rng() - 0.5) * j, ly + (rng() - 0.5) * j, lz]), fr.dir(norm3([lx * 14, ly * 14, 1])), col, 1.5, sway, 0.44, rng());
      }
    }
    addHeadBulb(fr, sc, 0.018, 0.014, Math.round(ptsBudget * 0.04), sway);
  }

  function bud(K, B, pts) {
    const { rng, CAT, setClosed, pushPt, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([B.hx, B.hy, B.hz], B.axis);
    const sway = headSway(B.hy);
    setClosed(true);
    for (let i = 0; i < pts; i++) {
      const u = rng(), a = rng() * Math.PI * 2;
      const r = Math.sin(u * Math.PI) * 0.016;
      pushPt(fr.pt([Math.cos(a) * r, Math.sin(a) * r, u * 0.03]), fr.dir(norm3([Math.cos(a), Math.sin(a), 0.4])), CAT.leaf, 0.4 + u * 0.4, 1.0, 1.5, sway, 0.3, rng());
    }
    setClosed(false);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.04, hy: 0.72, hz:  0.00, axis: [ 0.00, 0.50,  0.86], scale: 1.08 },
      { hx:  0.30, hy: 0.60, hz:  0.06, axis: [ 0.36, 0.44,  0.82], scale: 1.04 },
      { hx: -0.36, hy: 0.56, hz:  0.06, axis: [-0.40, 0.44,  0.80], scale: 1.04 },
      { hx:  0.10, hy: 0.42, hz:  0.24, axis: [ 0.12, 0.34,  0.93], scale: 1.00 },
      { hx: -0.22, hy: 0.36, hz:  0.20, axis: [-0.26, 0.34,  0.90], scale: 0.98 },
      { hx:  0.46, hy: 0.32, hz:  0.02, axis: [ 0.60, 0.36,  0.71], scale: 0.96 },
      { hx: -0.52, hy: 0.30, hz: -0.02, axis: [-0.64, 0.36,  0.68], scale: 0.96 },
      { hx:  0.20, hy: 0.66, hz: -0.24, axis: [ 0.26, 0.50, -0.82], scale: 1.00 },
      { hx: -0.24, hy: 0.62, hz: -0.22, axis: [-0.28, 0.50, -0.82], scale: 1.00 },
      { hx:  0.02, hy: 0.46, hz: -0.34, axis: [ 0.02, 0.40, -0.92], scale: 0.98 },
      { hx:  0.40, hy: 0.80, hz: -0.10, axis: [ 0.40, 0.70,  0.58], scale: 0.92 }
    ];
    const headPts = Math.round(27000 * scaleB);
    const stemPts = Math.round(3000 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.008, false); });
    const buds = [
      { hx: -0.14, hy: 0.84, hz: -0.04, axis: [-0.1, 1, 0.1] },
      { hx:  0.54, hy: 0.54, hz: -0.06, axis: [ 0.4, 1, 0.1] },
      { hx: -0.48, hy: 0.70, hz: -0.06, axis: [-0.4, 1, 0.1] }
    ];
    buds.forEach((b) => { bud(K, b, Math.round(1600 * scaleB)); addStem(b.hx, b.hy, b.hz, Math.round(2200 * scaleB), 0.006, false); });
    addArchingLeaves(6, Math.round(3200 * scaleB), 'lance', -0.06);
  }

  F.parts = { head, bud };
  F.build = build;
  Bloom.flower(F);
})();
