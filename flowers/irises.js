// IRISES — three drooping falls with a golden beard, three upright standards and style arms.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'irises',
    mix: { scale: 1.01, pts: 36000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.lily
    },
    air: (P) => P.lily
  };

  // curved spine: phi(u) = angle from the flower axis (0 = straight up, PI/2 = flat out)
  function makeSpine(phi, L, N = 20) {
    const R = new Float32Array(N + 1), Z = new Float32Array(N + 1);
    let r = 0, z = 0;
    for (let i = 0; i <= N; i++) {
      R[i] = r; Z[i] = z;
      const ph = phi((i + 0.5) / N);
      r += Math.sin(ph) * L / N;
      z += Math.cos(ph) * L / N;
    }
    return (u) => {
      const fi = Math.min(N - 1e-6, Math.max(0, u * N)), i = fi | 0, t = fi - i;
      return [R[i] + (R[i + 1] - R[i]) * t, Z[i] + (Z[i + 1] - Z[i]) * t];
    };
  }

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, pushPtFixed, pushHairFixed, sampleSurface, addHeadBulb, headSway, makeFrame, clamp } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + idx * 0.5;
      parts.push({ az: a, kind: 'fall', spine: makeSpine((u) => 1.05 + 1.35 * Math.pow(u, 1.3), 0.150 * sc), half: 0.050, r0: 0.010 * sc, share: 0.20 });
      parts.push({ az: a + Math.PI / 3, kind: 'std', spine: makeSpine((u) => 0.30 - 0.55 * u, 0.120 * sc), half: 0.040, r0: 0.010 * sc, share: 0.08 });
      parts.push({ az: a, kind: 'arm', spine: makeSpine((u) => 0.95 + 0.25 * u, 0.060 * sc), half: 0.011, r0: 0.006 * sc, share: 0.02, z0: 0.012 * sc });
    }
    parts.forEach((Pt) => {
      const ca = Math.cos(Pt.az), sa = Math.sin(Pt.az);
      const ruf = rng() * 6.28;
      const f = (u, v) => {
        const [r, z] = Pt.spine(clamp(u, 0, 1));
        const wShape = Pt.kind === 'arm' ? Math.sin(Math.PI * Math.min(0.97, 0.2 + 0.8 * u)) : Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.96, 0.06 + 0.9 * Math.pow(u, 0.8)))), 0.5) * (0.35 + 0.65 * Math.min(1, u * 2.2));
        const rr = Pt.r0 + r;
        const lat = v * Pt.half * wShape * sc;
        const ruffle = (Pt.kind === 'arm' ? 0 : 0.006 * sc * Math.sin(v * 8 + ruf) * u * u);
        return [rr * ca - lat * sa, rr * sa + lat * ca, z + (Pt.z0 || 0) + ruffle];
      };
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.28 + idx * 0.02, ao: 0.62, flutter: Pt.kind === 'fall' ? 0.7 : 0.4,
        f,
        // softer, lit-from-below shading (no glassy flecks on the drooping falls)
        nrm: (n) => [n[0] * 0.6, n[1] * 0.6, n[2] * 0.6 + 0.45],
        // falls: pale veined signal patch around the beard, deep velvet toward the tip
        ramp: Pt.kind === 'fall'
          ? (u, v) => 0.16 + u * 0.40 + Math.max(0, 1 - Math.abs(v) * 2.4) * Math.max(0, 1 - u * 2.2) * (0.30 + 0.25 * Math.cos(v * 34))
          : Pt.kind === 'std' ? (u, v) => 0.24 + u * 0.40 + Math.pow(Math.abs(v), 3) * 0.08 : (u) => 0.6 + u * 0.3,
        mul: Pt.kind === 'fall' ? (u, v) => 0.92 + 0.08 * Math.cos(v * 18) : (u, v) => 0.96 + 0.04 * Math.cos(v * 14)
      }, Math.floor(ptsBudget * Pt.share));
      // golden beard along the centre of each fall
      if (Pt.kind === 'fall') {
        const nb = Math.round(ptsBudget * 0.018);
        for (let i = 0; i < nb; i++) {
          const u = 0.04 + rng() * 0.42, v = (rng() - 0.5) * 0.25;
          const p = fr.pt(f(u, v));
          const n = fr.dir([ca * 0.3, sa * 0.3, 1]);
          const col = [1.0, 0.70 + rng() * 0.2, 0.12];
          pushPtFixed([p[0] + n[0] * 0.003, p[1] + n[1] * 0.003, p[2] + n[2] * 0.003], n, col, 1.7, sway, 0.5, rng());
          if (rng() < 0.3) {
            const hl = 0.006 * sc;
            pushHairFixed(p, [p[0] + n[0] * hl, p[1] + n[1] * hl, p[2] + n[2] * hl], col, 0.7, [1, 0.95, 0.6], 0.2, sway, 0.5, rng());
          }
        }
      }
    });
    addHeadBulb(fr, sc, 0.016, 0.05, Math.round(ptsBudget * 0.05), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.66, hz: -0.02, axis: [ 0.02, 0.92,  0.40], scale: 1.18 },
      { hx:  0.30, hy: 0.52, hz:  0.04, axis: [ 0.36, 0.86,  0.36], scale: 1.12 },
      { hx: -0.32, hy: 0.54, hz:  0.10, axis: [-0.36, 0.86,  0.36], scale: 1.12 },
      { hx: -0.24, hy: 0.50, hz: -0.26, axis: [-0.30, 0.88, -0.36], scale: 1.08 },
      { hx:  0.26, hy: 0.48, hz: -0.24, axis: [ 0.30, 0.88, -0.36], scale: 1.08 },
      { hx:  0.50, hy: 0.30, hz: -0.06, axis: [ 0.56, 0.78,  0.28], scale: 1.02 },
      { hx: -0.49, hy: 0.32, hz:  0.04, axis: [-0.56, 0.78,  0.30], scale: 1.02 },
      { hx: -0.10, hy: 0.36, hz:  0.26, axis: [-0.10, 0.80,  0.58], scale: 1.04 }
    ];
    const headPts = Math.round(40000 * scaleB);
    const stemPts = Math.round(5000 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.014, false); });
    addArchingLeaves(9, Math.round(5200 * scaleB), 'sword', -0.02);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
