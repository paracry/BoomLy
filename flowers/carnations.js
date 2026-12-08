// CARNATIONS — a ball of frilly, serrated petals on a long green calyx.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'carnations',
    mix: { scale: 1.12, pts: 31000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.mix(P.rose, P.sakura, 0.45)
    },
    air: (P) => Bloom.ramp.mix(P.rose, P.sakura, 0.45)
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, sampleSurface, petalSurface, addHeadBulb, headSway, makeFrame, clamp, lerp, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    // Five rings of fan-shaped petals; each edge is ruffled and finely toothed
    const layers = [
      { n: 6,  rB: 0.020, L: 0.092, phi0: 1.42, a1: -0.30, half: 0.62, share: 0.25, t0: 0.30 },
      { n: 7,  rB: 0.016, L: 0.082, phi0: 1.12, a1: -0.40, half: 0.56, share: 0.22, t0: 0.26 },
      { n: 8,  rB: 0.012, L: 0.070, phi0: 0.82, a1: -0.40, half: 0.50, share: 0.19, t0: 0.20 },
      { n: 9,  rB: 0.008, L: 0.056, phi0: 0.52, a1: -0.35, half: 0.44, share: 0.14, t0: 0.14 },
      { n: 10, rB: 0.004, L: 0.040, phi0: 0.26, a1: -0.20, half: 0.40, share: 0.06, t0: 0.08 }
    ];
    const N = 20;
    layers.forEach((Ly, li) => {
      const R = new Float32Array(N + 1), Z = new Float32Array(N + 1);
      let r = Ly.rB, z = 0.006 * li;
      for (let i = 0; i <= N; i++) {
        R[i] = r; Z[i] = z;
        const ph = Ly.phi0 + Ly.a1 * (i / N);
        r += Math.sin(ph) * (Ly.L / N);
        z += Math.cos(ph) * (Ly.L / N);
      }
      const per = Math.floor((ptsBudget * 0.84 * Ly.share) / Ly.n);
      for (let p = 0; p < Ly.n; p++) {
        const az = (p / Ly.n) * Math.PI * 2 + li * 0.53 + idx * 0.8 + (rng() - 0.5) * 0.2;
        const sp = rng() * 6.28;
        sampleSurface({
          fr, cat: COL.petal, sway, stage: 0.26 + li * 0.03 + idx * 0.01, ao: 0.72 - li * 0.03,
          flutter: 0.45 - li * 0.06, rimFrac: 0.3,
          f: (u, v) => {
            const uc = clamp(u, 0, 1);
            const fi = uc * N, i0 = Math.min(N - 1, Math.floor(fi)), t = fi - i0;
            const tooth = Math.pow(uc, 5) * Math.abs(Math.sin(v * 11 + sp)) * 0.012;
            const rr = lerp(R[i0], R[i0 + 1], t) - tooth;
            const ruffle = 0.010 * Math.sin(v * 13 + sp + uc * 4) * uc * uc;
            const we = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.98, 0.1 + 0.9 * uc))), 0.3);
            const th = az + v * Ly.half * we;
            const zz = lerp(Z[i0], Z[i0 + 1], t) + ruffle;
            return [rr * sc * Math.cos(th), rr * sc * Math.sin(th), zz * sc];
          },
          // soft pom-pom shading: frills keep their outline, but normals follow the round head
          nrm: (n, q) => {
            const d = norm3([q[0], q[1], q[2] + 0.02 * sc]);
            return [n[0] * 0.35 + d[0] * 0.65, n[1] * 0.35 + d[1] * 0.65, n[2] * 0.35 + d[2] * 0.65 + 0.2];
          },
          ramp: (u, v) => Ly.t0 + 0.04 + u * 0.48 + Math.pow(u, 6) * 0.12,
          mul: (u, v) => (1.0 - li * 0.03) * (0.94 + 0.06 * Math.cos(v * 13 + sp))
        }, per);
      }
    });
    // long green calyx tube + 5 pointed sepal tips
    addHeadBulb(fr, sc, 0.022, 0.07, Math.round(ptsBudget * 0.08), sway);
    for (let s = 0; s < 5; s++) {
      petalSurface({
        fr, az: (s / 5) * Math.PI * 2 + idx, r0: 0.016 * sc, z0: -0.014 * sc, L: 0.03 * sc, W: 0.008 * sc,
        phi0: 0.35, a1: 0.2, a2: 0, wp: 0.4, wq: 1.0, outwardRadial: true, colCat: CAT.leaf, baseAO: 0.5,
        pts: Math.round(ptsBudget * 0.012), hairProb: 0, sway, stage: 0.2, flutterGain: 0.2
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    const specs = [
      { hx: -0.02, hy: 0.60, hz:  0.00, axis: [ 0.02, 0.62,  0.78], scale: 1.36 },
      { hx:  0.32, hy: 0.46, hz:  0.06, axis: [ 0.48, 0.48,  0.72], scale: 1.24 },
      { hx: -0.33, hy: 0.48, hz:  0.08, axis: [-0.48, 0.48,  0.72], scale: 1.24 },
      { hx: -0.26, hy: 0.40, hz: -0.28, axis: [-0.40, 0.52, -0.75], scale: 1.20 },
      { hx:  0.28, hy: 0.40, hz: -0.26, axis: [ 0.40, 0.52, -0.75], scale: 1.20 },
      { hx: -0.30, hy: 0.20, hz:  0.22, axis: [-0.44, 0.36,  0.82], scale: 1.16 },
      { hx:  0.30, hy: 0.20, hz:  0.20, axis: [ 0.44, 0.36,  0.82], scale: 1.16 },
      { hx:  0.52, hy: 0.26, hz: -0.08, axis: [ 0.80, 0.40,  0.42], scale: 1.12 },
      { hx: -0.52, hy: 0.28, hz: -0.06, axis: [-0.80, 0.40,  0.42], scale: 1.12 }
    ];
    const headPts = Math.round(34000 * scaleB);
    const stemPts = Math.round(4200 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.012, false); });
    addBabysBreath(Math.round(6000 * scaleB));
    addArchingLeaves(9, Math.round(4200 * scaleB), 'lance', -0.04);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
