// RANUNCULUS — many thin, tightly layered petals spiralling into a rounded rose-like dome.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'ranunculus',
    mix: { scale: 1.19, pts: 40000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.mix(P.rose, P.sakura, 0.4)
    },
    air: (P) => P.rose
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, pushPtFixed, sampleSurface, addHeadBulb, headSway, makeFrame, clamp, lerp, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const LAYERS = 13;
    const N = 16;
    // weights so outer layers (bigger) get more points
    const plan = [];
    let wSum = 0;
    for (let k = 0; k < LAYERS; k++) {
      const f = k / (LAYERS - 1);          // 0 = centre, 1 = outside
      const n = 5 + Math.round(f * 6);
      const L = (0.026 + f * 0.060);
      const w = n * L;
      plan.push({ f, n, L, w });
      wSum += w;
    }
    plan.forEach(({ f, n, L, w }, k) => {
      // centre petals stand up and curl inward, outer ones open out
      const phi0 = lerp(0.10, 1.30, Math.pow(f, 1.1));
      const curl = lerp(0.85, 0.45, f);
      const rB = 0.004 + f * 0.030;
      const zB = 0.040 * (1 - f) * (1 - f);
      const R = new Float32Array(N + 1), Z = new Float32Array(N + 1);
      let r = rB, z = zB;
      for (let i = 0; i <= N; i++) {
        R[i] = r; Z[i] = z;
        const ph = phi0 - curl * (i / N);
        r += Math.sin(ph) * (L / N);
        z += Math.cos(ph) * (L / N);
      }
      const per = Math.floor((ptsBudget * 0.86 * w / wSum) / n);
      const half = (Math.PI / n) * 1.35;
      for (let p = 0; p < n; p++) {
        const az = (p / n) * Math.PI * 2 + k * 0.618 * 2.4 + idx;
        sampleSurface({
          fr, cat: COL.petal, sway, stage: 0.24 + f * 0.14 + idx * 0.01,
          ao: lerp(0.62, 0.8, f), flutter: 0.15 + f * 0.3, rimFrac: 0.26,
          f: (u, v) => {
            const uc = clamp(u, 0, 1);
            const fi = uc * N, i0 = Math.min(N - 1, Math.floor(fi)), t = fi - i0;
            const we = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.98, 0.15 + 0.85 * uc))), 0.4);
            const th = az + v * half * we;
            const rr = lerp(R[i0], R[i0 + 1], t) - v * v * 0.004 * uc;
            const zz = lerp(Z[i0], Z[i0 + 1], t);
            return [rr * sc * Math.cos(th), rr * sc * Math.sin(th), zz * sc];
          },
          // soft rose-ball shading (no glassy sparkle): petal normal blended with the bloom's dome
          nrm: (n, q) => {
            const d = norm3([q[0], q[1], q[2] + 0.03 * sc]);
            return [n[0] * 0.35 + d[0] * 0.65, n[1] * 0.35 + d[1] * 0.65, n[2] * 0.35 + d[2] * 0.65 + 0.2];
          },
          ramp: (u, v) => 0.04 + f * 0.30 + u * 0.32 + Math.pow(Math.abs(v), 4) * u * 0.08,
          mul: () => 0.9 + f * 0.1
        }, per);
      }
    });
    // small green eye in the very centre
    for (let i = 0; i < Math.round(ptsBudget * 0.012); i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.006 * sc;
      pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, 0.046 * sc]), fr.dir([0, 0, 1]), [0.40, 0.58, 0.22], 1.4, sway, 0.4, rng());
    }
    addHeadBulb(fr, sc, 0.026, 0.024, Math.round(ptsBudget * 0.05), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    const specs = [
      { hx: -0.02, hy: 0.58, hz:  0.00, axis: [ 0.02, 0.56,  0.83], scale: 1.42 },
      { hx:  0.34, hy: 0.42, hz:  0.04, axis: [ 0.48, 0.44,  0.76], scale: 1.32 },
      { hx: -0.35, hy: 0.44, hz:  0.08, axis: [-0.48, 0.44,  0.76], scale: 1.32 },
      { hx: -0.26, hy: 0.38, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.28 },
      { hx:  0.28, hy: 0.38, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.28 },
      { hx: -0.30, hy: 0.18, hz:  0.22, axis: [-0.44, 0.36,  0.82], scale: 1.22 },
      { hx:  0.32, hy: 0.18, hz:  0.20, axis: [ 0.46, 0.36,  0.81], scale: 1.22 }
    ];
    const headPts = Math.round(44000 * scaleB);
    const stemPts = Math.round(4400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.014, false); });
    addBabysBreath(Math.round(6000 * scaleB));
    addArchingLeaves(8, Math.round(4400 * scaleB), 'serrated', -0.05);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
