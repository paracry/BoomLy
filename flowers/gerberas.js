// GERBERAS — flat daisy with a big double ring of broad rays and a dark disk.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'gerberas',
    mix: { scale: 0.94, pts: 40000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => ({ base: P.hibiscus.base, mid: P.hibiscus.mid, tip: mix3(P.hibiscus.mid, P.hibiscus.tip, 0.3) })
    },
    air: (P) => P.hibiscus
  };

  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, CAT, pushPtFixed, pushHairFixed, petalSurface, addHeadBulb, headSway, makeFrame, mix3, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const rings = [
      { n: 26, r0: 0.046, z0: 0.000, L: 0.150, W: 0.0078, phi0: 1.47, a1: 0.10, share: 0.46, ph: 0 },
      { n: 24, r0: 0.042, z0: 0.006, L: 0.100, W: 0.0060, phi0: 1.28, a1: 0.18, share: 0.20, ph: Math.PI / 22 }
    ];
    rings.forEach((rg) => {
      const per = Math.floor((ptsBudget * rg.share) / rg.n);
      for (let p = 0; p < rg.n; p++) {
        petalSurface({
          fr, az: (p / rg.n) * Math.PI * 2 + rg.ph + idx * 0.3 + (rng() - 0.5) * 0.04,
          r0: rg.r0 * sc, z0: rg.z0 * sc, L: rg.L * sc * (0.95 + rng() * 0.08), W: rg.W * sc,
          phi0: rg.phi0, a1: rg.a1, a2: 0.05, wp: 0.30, wq: 0.18, cup: 0.004 * sc, groove: 0.004 * sc,
          outwardZ: true, colCat: COL.petal, baseAO: 0.6, pts: per, hairProb: 0,
          sway, stage: 0.28 + idx * 0.015, flutterGain: 0.55
        });
      }
    });
    // Disk: dark green-brown centre, ring of tiny yellow florets, fuzzy pale rim
    const florets = 300;
    const perF = Math.max(4, Math.floor((ptsBudget * 0.22) / florets));
    const diskR = 0.046 * sc;
    for (let f = 0; f < florets; f++) {
      const frac = (f + 0.5) / florets;
      const r = Math.sqrt(frac) * diskR;
      const th = f * 2.39996323;
      const lx = Math.cos(th) * r, ly = Math.sin(th) * r;
      const lz = (0.008 + 0.010 * (1 - frac)) * sc;
      let col;
      if (frac < 0.42) col = mix3([0.10, 0.12, 0.04], [0.20, 0.16, 0.04], frac / 0.42);
      else if (frac < 0.8) col = mix3([0.92, 0.72, 0.12], [1.0, 0.86, 0.32], (frac - 0.42) / 0.38);
      else col = [0.98, 0.94, 0.70];
      const n = fr.dir(norm3([lx * 10, ly * 10, 1]));
      for (let k = 0; k < perF; k++) {
        const j = 0.0026 * sc;
        const pos = fr.pt([lx + (rng() - 0.5) * j, ly + (rng() - 0.5) * j, lz + (rng() - 0.5) * j]);
        pushPtFixed(pos, n, col, 1.45 + rng() * 0.4, sway, 0.42, rng());
        if (frac > 0.8 && k === 0 && rng() < 0.6) {
          const hl = 0.008 * sc;
          pushHairFixed(pos, [pos[0] + n[0] * hl, pos[1] + n[1] * hl, pos[2] + n[2] * hl], col, 0.6, [1, 1, 0.9], 0.1, sway, 0.42, rng());
        }
      }
    }
    // Green bracts + bulb behind
    for (let b = 0; b < 14; b++) {
      petalSurface({
        fr, az: (b / 14) * Math.PI * 2 + idx, r0: 0.030 * sc, z0: -0.010 * sc, L: 0.040 * sc, W: 0.007 * sc,
        phi0: 1.7, a1: 0.1, a2: 0, wp: 0.4, wq: 0.9, outwardRadial: true, colCat: CAT.leaf, baseAO: 0.5,
        pts: Math.round(ptsBudget * 0.004), hairProb: 0.1, hairLen: 0.006 * sc, sway, stage: 0.2, flutterGain: 0.2
      });
    }
    addHeadBulb(fr, sc, 0.030, 0.022, Math.round(ptsBudget * 0.05), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.64, hz:  0.00, axis: [ 0.00, 0.40,  0.92], scale: 1.10 },
      { hx:  0.35, hy: 0.48, hz:  0.02, axis: [ 0.40, 0.32,  0.86], scale: 1.04 },
      { hx: -0.37, hy: 0.46, hz:  0.04, axis: [-0.40, 0.32,  0.86], scale: 1.04 },
      { hx:  0.17, hy: 0.30, hz:  0.22, axis: [ 0.20, 0.26,  0.94], scale: 0.98 },
      { hx: -0.19, hy: 0.32, hz:  0.20, axis: [-0.22, 0.26,  0.94], scale: 0.98 },
      { hx: -0.20, hy: 0.54, hz: -0.26, axis: [-0.30, 0.42, -0.86], scale: 1.02 },
      { hx:  0.22, hy: 0.52, hz: -0.26, axis: [ 0.30, 0.42, -0.86], scale: 1.02 }
    ];
    const headPts = Math.round(44000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.014, false); });
    addArchingLeaves(8, Math.round(4800 * scaleB), 'lance', -0.06);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
