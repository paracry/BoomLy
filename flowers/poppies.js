// POPPIES — four papery, crinkled cupped petals with a dark heart, seed pod and black stamens.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'poppies',
    mix: { scale: 1.04, pts: 36000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.hibiscus
    },
    air: (P) => P.hibiscus
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, setClosed, pushPt, pushPtFixed, sampleSurface, addHeadBulb, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);

    // 2 outer + 2 inner petals, broad and overlapping, papery crinkles
    const per = Math.floor((ptsBudget * 0.80) / 4);
    for (let p = 0; p < 4; p++) {
      const inner = p >= 2;
      const az = (p % 2) * Math.PI + (inner ? Math.PI / 2 : 0) + idx * 0.9;
      const L = (inner ? 0.122 : 0.136) * sc;
      const lift = inner ? 1.18 : 1.0;
      const crk = rng() * 6.28;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.26 + idx * 0.02, ao: 0.5, flutter: 0.75, rimFrac: 0.2,
        f: (u, v) => {
          const w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.97, 0.1 + 0.9 * u))), 0.35);
          const r = (0.008 * sc + u * L) * (1 - 0.16 * v * v * u * u);
          const th = az + v * 0.98 * w;
          const crinkle = 0.0048 * sc * Math.sin(v * 13 + crk + u * 9) * u;
          const z = ((Math.sin(u * Math.PI * 0.55) * 0.072 - u * u * 0.012) * lift + (inner ? 0.006 : 0)) * sc + crinkle;
          return [r * Math.cos(th), r * Math.sin(th), z];
        },
        ramp: (u) => (u < 0.13 ? 0.0 : 0.22 + u * 0.72),
        mul: (u) => (u < 0.13 ? 0.42 : (inner ? 0.94 : 1.0))
      }, per);
    }

    // Seed pod: grey-green dome with a dark purple star on top
    const podPts = Math.round(ptsBudget * 0.07);
    setClosed(true);
    for (let i = 0; i < podPts; i++) {
      const a = rng() * Math.PI * 2, h = rng();
      const r = (0.016 + Math.sin(h * Math.PI * 0.85) * 0.008) * sc * (1 - h * h * 0.55);
      const z = (0.010 + h * 0.034) * sc;
      const top = h > 0.86;
      const ray = 0.5 + 0.5 * Math.cos(a * 8);
      const col = top && ray > 0.72 ? [0.24, 0.10, 0.28] : [0.46 + h * 0.12, 0.56 + h * 0.1, 0.34];
      pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, z]), fr.dir(norm3([Math.cos(a), Math.sin(a), 0.4 + h])),
        col, 1.5, sway, 0.42, rng());
    }
    setClosed(false);

    // Ring of near-black stamens around the pod
    const stam = 110;
    const perS = Math.max(4, Math.floor((ptsBudget * 0.09) / stam));
    for (let s = 0; s < stam; s++) {
      const a = (s / stam) * Math.PI * 2 + rng() * 0.05;
      const ca = Math.cos(a), sa = Math.sin(a);
      const len = (0.020 + rng() * 0.012) * sc;
      for (let k = 0; k < perS; k++) {
        const t = k / (perS - 1);
        const r = 0.018 * sc + t * len;
        const z = (0.012 + t * 0.018) * sc;
        const anther = t > 0.8;
        pushPtFixed(fr.pt([ca * r, sa * r, z]), fr.dir([ca, sa, 0.7]),
          anther ? [0.06, 0.05, 0.09] : [0.12, 0.10, 0.12], anther ? 1.7 : 1.15, sway, 0.48, rng());
      }
    }

    // Hairy green sepal bulb behind
    addHeadBulb(fr, sc, 0.016, 0.022, Math.round(ptsBudget * 0.04), sway);
    for (let i = 0; i < Math.round(ptsBudget * 0.01); i++) {
      const a = rng() * Math.PI * 2;
      pushPt(fr.pt([Math.cos(a) * 0.014 * sc, Math.sin(a) * 0.014 * sc, -0.01 * sc]), fr.dir([Math.cos(a), Math.sin(a), -0.3]),
        CAT.leaf, 0.6, 0.9, 1.3, sway, 0.2, rng());
    }
  }

  // Nodding hairy bud
  function bud(K, B, pts) {
    const { rng, CAT, setClosed, pushPt, pushHair, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([B.hx, B.hy, B.hz], B.axis);
    const sc = B.scale, sway = headSway(B.hy);
    setClosed(true);
    for (let i = 0; i < pts; i++) {
      const u = rng(), a = rng() * Math.PI * 2;
      const r = Math.sin(u * Math.PI) * 0.026 * sc * (1 - u * 0.25);
      const p = fr.pt([Math.cos(a) * r, Math.sin(a) * r, u * 0.07 * sc]);
      const n = fr.dir(norm3([Math.cos(a), Math.sin(a), 0.3 - u * 0.6]));
      pushPt(p, n, CAT.leaf, 0.3 + u * 0.55, 0.95, 1.5, sway, 0.24, rng());
      if (rng() < 0.05) {
        const hl = 0.008 * sc;
        pushHair(p, [p[0] + n[0] * hl, p[1] + n[1] * hl, p[2] + n[2] * hl], CAT.leaf, 0.8, 1, 0.5, CAT.leaf, 1, 1.1, 0.05, sway, 0.24, rng());
      }
    }
    setClosed(false);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.62, hz:  0.02, axis: [ 0.02, 0.62,  0.78], scale: 1.24 },
      { hx:  0.33, hy: 0.48, hz:  0.06, axis: [ 0.44, 0.54,  0.72], scale: 1.16 },
      { hx: -0.34, hy: 0.46, hz:  0.10, axis: [-0.44, 0.54,  0.72], scale: 1.16 },
      { hx: -0.22, hy: 0.42, hz: -0.28, axis: [-0.34, 0.62, -0.70], scale: 1.10 },
      { hx:  0.24, hy: 0.44, hz: -0.26, axis: [ 0.36, 0.62, -0.70], scale: 1.10 },
      { hx:  0.50, hy: 0.24, hz: -0.04, axis: [ 0.72, 0.45,  0.52], scale: 1.04 },
      { hx: -0.48, hy: 0.22, hz:  0.04, axis: [-0.72, 0.45,  0.52], scale: 1.04 },
      { hx:  0.06, hy: 0.30, hz:  0.28, axis: [ 0.06, 0.42,  0.90], scale: 1.04 }
    ];
    const headPts = Math.round(40000 * scaleB);
    const stemPts = Math.round(4200 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.012, false); });
    const buds = [
      { hx:  0.16, hy: 0.74, hz: -0.10, axis: [ 0.40, -0.55, 0.30], scale: 1.0 },
      { hx: -0.30, hy: 0.66, hz: -0.06, axis: [-0.45, -0.50, 0.35], scale: 0.9 }
    ];
    buds.forEach((b) => { bud(K, b, Math.round(3200 * scaleB)); addStem(b.hx, b.hy + 0.04, b.hz, Math.round(2600 * scaleB), 0.010, false); });
    addArchingLeaves(8, Math.round(4200 * scaleB), 'serrated', -0.05);
  }

  F.parts = { head, bud };
  F.build = build;
  Bloom.flower(F);
})();
