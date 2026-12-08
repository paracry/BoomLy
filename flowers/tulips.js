// TULIPS — six cupped tepals with a soft flared lip.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'tulips',
    mix: { scale: 1.03, pts: 27000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => ({ base: P.lily.base, mid: mix3(P.lily.mid, P.hibiscus.mid, 0.4), tip: mix3(P.lily.mid, P.lily.tip, 0.55) })
    },
    air: (P) => ({ base: P.lily.base, mid: P.lily.mid, tip: P.lily.tip })
  };

  // TULIP: six cupped tepals (3 outer + 3 inner) with a soft flared lip.
  // Normals are bent toward the flower's face so the outside of the cup catches light from the
  // side and below (no dark, glassy bottoms); faint ribs and darker seams separate the tepals.
  function head(K, T, ptsBudget, ti) {
    const COL = F.cat;
    const { rng, pushPtFixed, sampleSurface, addHeadBulb, headSway, makeFrame, clamp, norm3 } = K;
    const fr = makeFrame([T.hx, T.hy, T.hz], T.axis);
    const sc = T.scale;
    const sway = headSway(T.hy);
    const per = Math.floor((ptsBudget * 0.90) / 6);
    for (let p = 0; p < 6; p++) {
      const inner = p >= 3;
      const az = (p % 3) * (Math.PI * 2 / 3) + (inner ? Math.PI / 3 : 0) + ti * 0.7;
      const rK = inner ? 0.90 : 1.0;
      const hK = inner ? 0.95 : 1.0;
      const half = inner ? 1.08 : 1.20;
      const flare = inner ? 0.006 : 0.016;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.26 + ti * 0.02, orient: 'radial', ao: 0.62, flutter: 0.35, rimFrac: 0.2,
        f: (u, v) => {
          const uc = clamp(u, 0, 1);
          const prof = 0.014 + 0.066 * Math.sin(Math.PI * Math.pow(uc, 0.85) * 0.74);
          const fl = Math.pow(Math.max(0, (uc - 0.76) / 0.24), 2) * flare;
          const r = (prof * (1 + 0.07 * (1 - v * v)) * rK + fl) * sc;
          const we = Math.pow(Math.max(0, Math.sin(Math.PI * (0.2 + 0.8 * Math.pow(uc, 1.4)))), 0.5);
          const th = az + v * half * we;
          return [r * Math.cos(th), r * Math.sin(th), (uc * 0.205 * hK - fl * 0.4) * sc];
        },
        // soft "lit from the side and below" shading: half the geometric normal, half the facing axis
        nrm: (n, q, u) => {
          const rr = Math.hypot(q[0], q[1]) || 1;
          return [n[0] * 0.55 + (q[0] / rr) * 0.25, n[1] * 0.55 + (q[1] / rr) * 0.25, n[2] * 0.55 + 0.62 - u * 0.18];
        },
        ramp: (u, v) => 0.08 + u * 0.80 + Math.pow(Math.abs(v), 3) * u * 0.12,
        mul: (u, v) => (inner ? 0.9 : 1.0) * (0.93 + 0.07 * Math.cos(v * Math.PI * 7)) * (Math.abs(v) > 0.9 ? 0.86 : 1.0)
      }, per);
    }
    // stamens + pistil inside the cup
    const stPts = Math.round(ptsBudget * 0.06);
    for (let i = 0; i < stPts; i++) {
      const s = i % 7;
      const u = rng();
      if (s < 6) {
        const ang = s * Math.PI / 3 + ti;
        const r = (0.006 + u * 0.012) * sc;
        const z = (0.01 + u * 0.085) * sc;
        const tip = u > 0.72;
        pushPtFixed(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, z]), fr.dir([Math.cos(ang), Math.sin(ang), 0.6]),
          tip ? [0.22, 0.14, 0.18] : [0.62, 0.70, 0.30], tip ? 1.7 : 1.3, sway, 0.44, rng());
      } else {
        const ang = rng() * Math.PI * 2, r = (0.004 + rng() * 0.006) * sc;
        pushPtFixed(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, (0.01 + u * 0.07) * sc]), fr.dir([Math.cos(ang), Math.sin(ang), 0.5]),
          [0.80, 0.86, 0.52], 1.4, sway, 0.44, rng());
      }
    }
    addHeadBulb(fr, sc, 0.018, 0.022, Math.round(ptsBudget * 0.04), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    // Same open 8-stem fan as the roses, cups tilted toward the viewer
    const specs = [
      { hx: -0.02, hy: 0.58, hz: -0.02, axis: [ 0.02, 0.86,  0.50], scale: 1.22 },
      { hx:  0.28, hy: 0.46, hz:  0.04, axis: [ 0.42, 0.76,  0.50], scale: 1.14 },
      { hx: -0.30, hy: 0.48, hz:  0.10, axis: [-0.42, 0.74,  0.52], scale: 1.14 },
      { hx: -0.24, hy: 0.44, hz: -0.26, axis: [-0.36, 0.78, -0.50], scale: 1.08 },
      { hx:  0.26, hy: 0.42, hz: -0.24, axis: [ 0.36, 0.78, -0.50], scale: 1.08 },
      { hx:  0.48, hy: 0.26, hz: -0.06, axis: [ 0.64, 0.66,  0.38], scale: 1.04 },
      { hx: -0.47, hy: 0.28, hz:  0.04, axis: [-0.64, 0.66,  0.40], scale: 1.04 },
      { hx: -0.22, hy: 0.26, hz:  0.24, axis: [-0.34, 0.64,  0.68], scale: 1.04 },
      { hx:  0.20, hy: 0.22, hz:  0.26, axis: [ 0.30, 0.62,  0.72], scale: 1.00 }
    ];
    const headPts = Math.round(30000 * scaleB);
    const stemPts = Math.round(5000 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });
    addBabysBreath(Math.round(8000 * scaleB));
    addArchingLeaves(9, Math.round(5600 * scaleB), 'lance', -0.04);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
