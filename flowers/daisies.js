// DAISIES — two rings of slim rays around a domed golden disk.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'daisies',
    mix: { scale: 1.26, pts: 22000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => Bloom.ramp.lift(P.sakura, 0.35)
    },
    air: (P) => Bloom.ramp.lift(P.sakura, 0.35)
  };

  // DAISY: two rings of slim white rays around a domed golden disk
  function head(K, D, ptsBudget, di) {
    const COL = F.cat;
    const { rng, pushPtFixed, petalSurface, addHeadBulb, headSway, makeFrame, mix3, norm3 } = K;
    const fr = makeFrame([D.hx, D.hy, D.hz], D.axis);
    const sc = D.scale;
    const sway = headSway(D.hy);
    const rings = [
      { n: 21, r0: 0.030, L: 0.112, W: 0.0135, phi0: 1.40, a1: 0.10, z0: 0.004, ph: 0 },
      { n: 21, r0: 0.028, L: 0.104, W: 0.0130, phi0: 1.50, a1: 0.16, z0: -0.003, ph: Math.PI / 21 }
    ];
    const per = Math.floor((ptsBudget * 0.68) / 42);
    rings.forEach((rg) => {
      for (let p = 0; p < rg.n; p++) {
        petalSurface({
          fr, az: (p / rg.n) * Math.PI * 2 + rg.ph + di * 0.4 + (rng() - 0.5) * 0.06,
          r0: rg.r0 * sc, z0: rg.z0 * sc, L: rg.L * sc * (0.94 + rng() * 0.1), W: rg.W * sc,
          phi0: rg.phi0, a1: rg.a1, a2: 0.05, wp: 0.35, wq: 0.28, cup: 0.002 * sc, groove: 0.002 * sc,
          outwardZ: true, colCat: COL.petal, baseAO: 0.55, pts: per, hairProb: 0,
          sway, stage: 0.28 + di * 0.015, flutterGain: 0.6
        });
      }
    });
    const diskPts = Math.round(ptsBudget * 0.24);
    const florets = 190;
    const perF = Math.max(4, Math.floor(diskPts / florets));
    const diskR = 0.034 * sc;
    for (let f = 0; f < florets; f++) {
      const frac = (f + 0.5) / florets;
      const r = Math.sqrt(frac) * diskR;
      const th = f * 2.39996323;
      const lx = Math.cos(th) * r, ly = Math.sin(th) * r;
      const lz = (0.006 + 0.016 * (1 - frac * frac)) * sc;
      const col = frac < 0.12 ? mix3([0.62, 0.66, 0.16], [0.98, 0.78, 0.10], frac / 0.12) : mix3([0.98, 0.76, 0.10], [0.92, 0.52, 0.05], (frac - 0.12) / 0.88);
      const n = fr.dir(norm3([lx * 22, ly * 22, 1]));
      for (let k = 0; k < perF; k++) {
        const j = 0.0026 * sc;
        pushPtFixed(fr.pt([lx + (rng() - 0.5) * j, ly + (rng() - 0.5) * j, lz + (rng() - 0.5) * j * 0.6]), n, col, 1.45 + rng() * 0.45, sway, 0.42, rng());
      }
    }
    addHeadBulb(fr, sc, 0.024, 0.018, Math.round(ptsBudget * 0.06), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    // Full 360° posy: a front-facing dome like the dahlias plus smaller daisies filling the gaps
    const specs = [
      { hx: -0.02, hy: 0.58, hz:  0.00, axis: [ 0.02, 0.50,  0.86], scale: 1.50 },
      { hx:  0.33, hy: 0.44, hz:  0.06, axis: [ 0.48, 0.40,  0.78], scale: 1.40 },
      { hx: -0.34, hy: 0.46, hz:  0.08, axis: [-0.48, 0.40,  0.78], scale: 1.42 },
      { hx: -0.26, hy: 0.40, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.36 },
      { hx:  0.28, hy: 0.38, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.36 },
      { hx: -0.30, hy: 0.18, hz:  0.22, axis: [-0.44, 0.32,  0.84], scale: 1.32 },
      { hx:  0.30, hy: 0.16, hz:  0.20, axis: [ 0.44, 0.32,  0.84], scale: 1.30 },
      { hx:  0.04, hy: 0.30, hz:  0.28, axis: [ 0.06, 0.30,  0.95], scale: 1.24 },
      { hx:  0.52, hy: 0.24, hz: -0.10, axis: [ 0.80, 0.40,  0.42], scale: 1.20 },
      { hx: -0.52, hy: 0.26, hz: -0.08, axis: [-0.80, 0.40,  0.42], scale: 1.20 },
      { hx:  0.02, hy: 0.42, hz: -0.36, axis: [ 0.02, 0.46, -0.89], scale: 1.30 },
      { hx:  0.12, hy: 0.74, hz: -0.10, axis: [ 0.16, 0.86,  0.40], scale: 1.18 }
    ];
    const headPts = Math.round(24000 * scaleB);
    const stemPts = Math.round(3400 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.012, false); });
    addBabysBreath(Math.round(6000 * scaleB));
    addArchingLeaves(9, Math.round(4600 * scaleB), 'serrated', -0.04);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
