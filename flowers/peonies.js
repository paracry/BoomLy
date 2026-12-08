// PEONIES — four layers of broad ruffled petals in a lush bowl.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'peonies',
    mix: { scale: 1.15, pts: 50000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => ({ base: P.rose.base, mid: mix3(P.rose.mid, P.sakura.mid, 0.35), tip: mix3(P.sakura.mid, P.sakura.tip, 0.45) })
    },
    air: (P) => ({ base: P.rose.base, mid: mix3(P.rose.mid, P.sakura.mid, 0.35), tip: mix3(P.sakura.mid, P.sakura.tip, 0.45) })
  };

  // PEONY: four layers of broad ruffled petals forming a lush bowl
  function head(K, P, ptsBudget, pi) {
    const COL = F.cat;
    const { rng, CAT, pushPt, petalSurface, sampleSurface, addHeadBulb, headSway, makeFrame, clamp, lerp, norm3 } = K;
    const fr = makeFrame([P.hx, P.hy, P.hz], P.axis);
    const sc = P.scale;
    const sway = headSway(P.hy);
    const layers = [
      { n: 5,  rB: 0.030, L: 0.150, phi0: 1.32, a1: -0.80, half: 0.80, ruf: 0.010, crk: 0.000, share: 0.27, ao: 0.62, mul: 1.00, t0: 0.10 },
      { n: 7,  rB: 0.022, L: 0.124, phi0: 1.02, a1: -0.78, half: 0.62, ruf: 0.008, crk: 0.003, share: 0.24, ao: 0.60, mul: 0.98, t0: 0.08 },
      { n: 9,  rB: 0.015, L: 0.098, phi0: 0.72, a1: -0.74, half: 0.52, ruf: 0.007, crk: 0.005, share: 0.21, ao: 0.56, mul: 0.95, t0: 0.05 },
      { n: 11, rB: 0.008, L: 0.072, phi0: 0.38, a1: -0.92, half: 0.46, ruf: 0.006, crk: 0.006, share: 0.20, ao: 0.50, mul: 0.90, t0: 0.02 }
    ];
    const N = 24;
    layers.forEach((Ly, li) => {
      const R = new Float32Array(N + 1), Z = new Float32Array(N + 1);
      let r = Ly.rB, z = 0;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        R[i] = r; Z[i] = z;
        const ph = Ly.phi0 + Ly.a1 * u;
        r += Math.sin(ph) * (Ly.L / N);
        z += Math.cos(ph) * (Ly.L / N);
      }
      const per = Math.floor((ptsBudget * Ly.share) / Ly.n);
      for (let p = 0; p < Ly.n; p++) {
        const az = (p / Ly.n) * Math.PI * 2 + li * 0.61 + pi * 0.9 + (rng() - 0.5) * 0.25;
        const seedPh = rng() * 6.28;
        sampleSurface({
          fr, cat: COL.petal, sway, stage: 0.24 + li * 0.04 + pi * 0.02, orient: 'radial', ao: Ly.ao + 0.12, flutter: 0.30 + li * 0.05,
          f: (u, v) => {
            const uc = clamp(u, 0, 1);
            const fi = uc * N, i0 = Math.min(N - 1, Math.floor(fi)), t = fi - i0;
            const rr = lerp(R[i0], R[i0 + 1], t) + Ly.ruf * Math.sin(v * 9.0 + seedPh) * uc * uc;
            const we = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.985, 0.08 + 0.9 * uc))), 0.45);
            const th = az + v * Ly.half * we;
            const zz = lerp(Z[i0], Z[i0 + 1], t) + v * v * 0.010 * uc + Ly.crk * Math.sin(v * 13.0 + uc * 11.0 + seedPh) * uc;
            return [rr * sc * Math.cos(th), rr * sc * Math.sin(th), zz * sc];
          },
          // soft dome shading: the petal normal is blended with the bloom's round shape, so the
          // crinkles stay in the outline but no longer sparkle like glass
          nrm: (n, q) => {
            const d = norm3([q[0], q[1], q[2] + 0.05 * sc]);
            return [n[0] * 0.38 + d[0] * 0.62, n[1] * 0.38 + d[1] * 0.62, n[2] * 0.38 + d[2] * 0.62 + 0.25];
          },
          ramp: (u, v) => 0.12 + Ly.t0 + u * 0.72 + Math.pow(Math.abs(v), 4) * u * 0.1,
          mul: (u, v) => Ly.mul * (0.95 + 0.05 * Math.cos(v * 11 + seedPh))
        }, per);
      }
    });
    // a few golden stamens peeking from the heart
    const stPts = Math.round(ptsBudget * 0.02);
    for (let i = 0; i < stPts; i++) {
      const ang = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.016 * sc;
      pushPt(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, 0.030 * sc + rng() * 0.012 * sc]), fr.dir([Math.cos(ang) * 0.4, Math.sin(ang) * 0.4, 1]),
        CAT.stamen, 0.7 + rng() * 0.3, 1.0, 1.6, sway, 0.5, rng());
    }
    // sepals behind
    const sepPer = Math.floor((ptsBudget * 0.06) / 5);
    for (let s = 0; s < 5; s++) {
      petalSurface({
        fr, az: (s / 5) * Math.PI * 2 + pi, r0: 0.024 * sc, z0: -0.012 * sc, L: 0.10 * sc, W: 0.03 * sc,
        phi0: 1.7, a1: 0.2, a2: 0.1, outwardRadial: true, colCat: CAT.leaf, baseAO: 0.45,
        pts: sepPer, hairProb: 0, sway: sway * 0.92, stage: 0.2, flutterGain: 0.4
      });
    }
    addHeadBulb(fr, sc, 0.026, 0.03, Math.round(ptsBudget * 0.03), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    // Same balanced 6-head dome as the dahlias & hibiscus
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.40 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.28 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.28 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.24 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.24 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.34,  0.82], scale: 1.20 }
    ];
    const headPts = Math.round(56000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.017, false); });
    addBabysBreath(Math.round(7000 * scaleB));
    addArchingLeaves(9, Math.round(4800 * scaleB), 'serrated', -0.05);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
