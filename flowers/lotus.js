// LOTUS — pointed boat-shaped petals rising in an open bowl around a seed pod.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'lotus',
    mix: { scale: 1.04, pts: 45000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => ({ base: mix3(P.sakura.tip, [1, 1, 1], 0.55), mid: mix3(P.sakura.mid, P.sakura.tip, 0.35), tip: mix3(P.lily.mid, P.sakura.mid, 0.25) })
    },
    air: (P) => ({ base: P.sakura.tip, mid: P.sakura.mid, tip: P.lily.mid })
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, setClosed, pushPtFixed, petalSurface, addHeadBulb, headSway, makeFrame, mix3, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const layers = [
      { n: 8, L: 0.165, W: 0.040, phi0: 1.05, a1: -0.55, share: 0.36, ph: 0 },
      { n: 8, L: 0.150, W: 0.038, phi0: 0.70, a1: -0.45, share: 0.30, ph: Math.PI / 8 },
      { n: 6, L: 0.124, W: 0.034, phi0: 0.36, a1: -0.30, share: 0.18, ph: 0.3 }
    ];
    layers.forEach((Ly, li) => {
      const per = Math.floor((ptsBudget * Ly.share) / Ly.n);
      for (let p = 0; p < Ly.n; p++) {
        petalSurface({
          fr, az: (p / Ly.n) * Math.PI * 2 + Ly.ph + idx * 0.4, r0: (0.024 - li * 0.004) * sc, z0: li * 0.006 * sc,
          L: Ly.L * sc, W: Ly.W * sc, phi0: Ly.phi0, a1: Ly.a1, a2: -0.15, wp: 0.55, wq: 0.85,
          cup: 0.014 * sc, groove: 0.004 * sc, outwardRadial: true, colCat: COL.petal, baseAO: 0.72,
          // outside of the bowl is lit from the side and below: bend normals toward the bloom's face
          nrm: (n, q) => {
            const rr = Math.hypot(q[0], q[1]) || 1;
            return [n[0] * 0.5 + (q[0] / rr) * 0.22, n[1] * 0.5 + (q[1] / rr) * 0.22, n[2] * 0.5 + 0.6];
          },
          pts: per, hairProb: 0.16, hairLen: 0.009 * sc, sway, stage: 0.26 + li * 0.04 + idx * 0.01, flutterGain: 0.35 - li * 0.08
        });
      }
    });
    // Seed pod: flat-topped cone with darker seed holes, ringed by golden stamens
    const podPts = Math.round(ptsBudget * 0.08);
    const holes = [];
    for (let h = 0; h < 9; h++) { const a = h * 2.39996323, r = Math.sqrt((h + 0.5) / 9) * 0.020 * sc; holes.push([Math.cos(a) * r, Math.sin(a) * r]); }
    setClosed(true);
    for (let i = 0; i < podPts; i++) {
      const top = rng() < 0.55;
      const a = rng() * Math.PI * 2;
      if (top) {
        const r = Math.sqrt(rng()) * 0.026 * sc;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const hole = holes.some((h) => (h[0] - x) ** 2 + (h[1] - y) ** 2 < (0.0034 * sc) ** 2);
        pushPtFixed(fr.pt([x, y, 0.050 * sc]), fr.dir([0, 0, 1]), hole ? [0.30, 0.38, 0.10] : [0.82, 0.84, 0.34], 1.5, sway, 0.44, rng());
      } else {
        const h = rng();
        const r = (0.026 - h * 0.012) * sc;
        pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, (0.050 - h * 0.04) * sc]), fr.dir(norm3([Math.cos(a), Math.sin(a), 0.4])),
          mix3([0.78, 0.82, 0.32], [0.52, 0.66, 0.24], h), 1.5, sway, 0.44, rng());
      }
    }
    setClosed(false);
    const nSt = 70;
    const perSt = Math.max(4, Math.floor((ptsBudget * 0.07) / nSt));
    for (let s = 0; s < nSt; s++) {
      const a = (s / nSt) * Math.PI * 2 + rng() * 0.05;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k < perSt; k++) {
        const t = k / (perSt - 1);
        const r = (0.028 + t * 0.014) * sc;
        pushPtFixed(fr.pt([ca * r, sa * r, (0.012 + t * 0.03) * sc]), fr.dir([ca, sa, 0.6]),
          t > 0.7 ? [1.0, 0.82, 0.26] : [1.0, 0.92, 0.60], t > 0.7 ? 1.6 : 1.15, sway, 0.5, rng());
      }
    }
    addHeadBulb(fr, sc, 0.026, 0.02, Math.round(ptsBudget * 0.03), sway);
  }

  // Closed lotus bud: a pointed teardrop of overlapping petals
  function bud(K, B, pts) {
    const COL = F.cat;
    const { rng, setClosed, pushPt, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([B.hx, B.hy, B.hz], B.axis);
    const sc = B.scale, sway = headSway(B.hy);
    setClosed(true);
    for (let i = 0; i < pts; i++) {
      const u = rng(), a = rng() * Math.PI * 2;
      const r = Math.sin(Math.pow(u, 0.6) * Math.PI) * 0.045 * sc * (1 - u * 0.35);
      const seam = 0.002 * sc * Math.cos(a * 5);
      pushPt(fr.pt([Math.cos(a) * (r + seam), Math.sin(a) * (r + seam), u * 0.15 * sc]), fr.dir(norm3([Math.cos(a), Math.sin(a), 0.5 - u])),
        COL.petal, 0.2 + u * 0.8, 0.95, 1.55, sway, 0.3, rng(), u * 0.3);
    }
    setClosed(false);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.52, hz:  0.04, axis: [ 0.02, 0.70,  0.71], scale: 1.32 },
      { hx:  0.36, hy: 0.36, hz:  0.02, axis: [ 0.46, 0.62,  0.64], scale: 1.16 },
      { hx: -0.37, hy: 0.38, hz:  0.04, axis: [-0.46, 0.62,  0.64], scale: 1.16 },
      { hx: -0.18, hy: 0.42, hz: -0.28, axis: [-0.30, 0.66, -0.68], scale: 1.12 },
      { hx:  0.20, hy: 0.42, hz: -0.26, axis: [ 0.30, 0.66, -0.68], scale: 1.12 }
    ];
    const headPts = Math.round(50000 * scaleB);
    const stemPts = Math.round(5000 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });
    const buds = [
      { hx:  0.12, hy: 0.74, hz: -0.06, axis: [ 0.10, 1.0,  0.05], scale: 1.0 },
      { hx: -0.24, hy: 0.70, hz: -0.10, axis: [-0.20, 1.0, -0.05], scale: 0.9 },
      { hx:  0.42, hy: 0.62, hz: -0.14, axis: [ 0.30, 1.0, -0.10], scale: 0.85 }
    ];
    buds.forEach((b) => { bud(K, b, Math.round(9000 * scaleB)); addStem(b.hx, b.hy, b.hz, Math.round(3800 * scaleB), 0.012, false); });
    addArchingLeaves(8, Math.round(5600 * scaleB), 'heart', -0.06);
  }

  F.parts = { head, bud };
  F.build = build;
  Bloom.flower(F);
})();
