// HYDRANGEA — domes of ~80 tiny four-petal florets.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'hydrangea',
    mix: { scale: 1.08, pts: 49000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.mix(P.sakura, P.calla, 0.5)
    },
    air: (P) => Bloom.ramp.mix(P.sakura, P.calla, 0.5)
  };

  // HYDRANGEA: a dome of ~80 tiny four-petal florets
  function head(K, Hs, ptsBudget, hi) {
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, setClosed, pushPt, pushPtFixed, sampleSurface, headSway, makeFrame, lerp } = K;
    const fr = makeFrame([Hs.hx, Hs.hy, Hs.hz], Hs.axis);
    const sc = Hs.scale;
    const sway = headSway(Hs.hy);
    const Rh = 0.15 * sc;
    const nFl = 80;
    const capCos = Math.cos(1.38);
    const perPetal = Math.max(20, Math.floor((ptsBudget * 0.86) / (nFl * 4)));
    for (let f = 0; f < nFl; f++) {
      const zz = 1 - ((f + 0.5) / nFl) * (1 - capCos);
      const rr = Math.sqrt(Math.max(0, 1 - zz * zz));
      const th = f * 2.39996323 + hi;
      const d = [rr * Math.cos(th), rr * Math.sin(th), zz];
      const rad = Rh * (0.95 + rng() * 0.08);
      const c = [d[0] * rad, d[1] * rad, d[2] * rad - Rh * 0.55];
      const ffr = makeFrame(fr.pt(c), fr.dir(d));
      const flSc = (0.85 + rng() * 0.35) * sc;
      const rot = rng() * Math.PI * 2;
      const tShift = (rng() - 0.5) * 0.32;
      const mulF = 0.84 + rng() * 0.26;
      const ph = nextOrganPhase();
      for (let q = 0; q < 4; q++) {
        const az = rot + q * Math.PI * 0.5;
        sampleSurface({
          fr: ffr, cat: COL.petal, sway, stage: 0.26 + (1 - zz) * 0.2, ao: 0.62, flutter: 0.22, phase: ph, rimFrac: 0.12,
          f: (u, v) => {
            const r = (0.003 + u * 0.029) * flSc;
            const thp = az + v * 0.66 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * u))), 0.5);
            return [r * Math.cos(thp), r * Math.sin(thp), (0.004 * u * u - 0.005 * v * v * u) * flSc];
          },
          ramp: (u) => 0.22 + u * 0.62 + tShift,
          mul: () => mulF
        }, perPetal);
      }
      for (let k = 0; k < 4; k++) {
        pushPtFixed(ffr.pt([(rng() - 0.5) * 0.003 * sc, (rng() - 0.5) * 0.003 * sc, 0.003 * sc]), fr.dir(d), [0.96, 0.92, 0.80], 1.3, sway, 0.4, rng());
      }
    }
    // green underside so the dome never looks hollow
    const underPts = Math.round(ptsBudget * 0.10);
    setClosed(true);
    for (let i = 0; i < underPts; i++) {
      const zz = lerp(capCos + 0.05, -0.35, rng());
      const rr = Math.sqrt(Math.max(0, 1 - zz * zz));
      const th = rng() * Math.PI * 2;
      const d = [rr * Math.cos(th), rr * Math.sin(th), zz];
      const rad = Rh * 0.86;
      pushPt(fr.pt([d[0] * rad, d[1] * rad, d[2] * rad - Rh * 0.55]), fr.dir(d), CAT.leaf, 0.15 + rng() * 0.3, 0.8, 1.6, sway, 0.2, rng());
    }
    setClosed(false);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    // Same balanced 6-head dome as the dahlias; big rounded mopheads
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.30 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.16 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.16 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.34,  0.82], scale: 1.10 }
    ];
    const headPts = Math.round(54000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.018, false); });
    addArchingLeaves(9, Math.round(5400 * scaleB), 'heart', -0.06);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
