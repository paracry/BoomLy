// ORCHIDS — Phalaenopsis sprays: sepals, broad petals, coloured lip.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'orchids',
    colors: {
      petal: (P) => Bloom.ramp.lift(P.lily, 0.12),
      lip:   (P) => ({ ...Bloom.ramp.lift(P.lily, 0.12), mult: [0.62, 0.30, 0.46] })
    },
    air: (P) => Bloom.ramp.lift(P.lily, 0.12)
  };

  // ORCHID (Phalaenopsis): 3 sepals, 2 broad petals, a coloured lip and a column
  function bloom(K, center, axis, sc, ptsBudget, oi) {
    const COL = F.cat;
    const { rng, nextOrganPhase, pushPtFixed, petalSurface, headSway, makeFrame } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    const H = Math.PI * 0.5;
    const parts = [
      { az: H,           L: 0.074, W: 0.020, wp: 0.55, wq: 0.45, cat: COL.petal,     share: 0.15, phi0: 1.48, a1: -0.10 },
      { az: H + 2.25,    L: 0.070, W: 0.020, wp: 0.55, wq: 0.45, cat: COL.petal,     share: 0.14, phi0: 1.46, a1: -0.06 },
      { az: H - 2.25,    L: 0.070, W: 0.020, wp: 0.55, wq: 0.45, cat: COL.petal,     share: 0.14, phi0: 1.46, a1: -0.06 },
      { az: 0.28,        L: 0.068, W: 0.040, wp: 0.45, wq: 0.35, cat: COL.petal,     share: 0.22, phi0: 1.50, a1: -0.04 },
      { az: Math.PI - 0.28, L: 0.068, W: 0.040, wp: 0.45, wq: 0.35, cat: COL.petal,  share: 0.22, phi0: 1.50, a1: -0.04 },
      { az: -H,          L: 0.042, W: 0.020, wp: 0.50, wq: 0.40, cat: COL.lip, share: 0.08, phi0: 1.15, a1: -0.70 }
    ];
    const ph = nextOrganPhase();
    for (const pt of parts) {
      petalSurface({
        fr, az: pt.az, r0: 0.006 * sc, z0: 0.0, L: pt.L * sc, W: pt.W * sc, wp: pt.wp, wq: pt.wq,
        phi0: pt.phi0, a1: pt.a1, a2: -0.12, cup: 0.004 * sc, groove: 0.002 * sc, outwardZ: true,
        colCat: pt.cat, baseAO: 0.62, pts: Math.floor(ptsBudget * pt.share * 0.94), hairProb: 0,
        sway, stage: 0.3 + oi * 0.012, flutterGain: 0.45, phase: ph
      });
    }
    // column + yellow throat spot
    const cPts = Math.round(ptsBudget * 0.05);
    for (let i = 0; i < cPts; i++) {
      const yellow = i % 3 === 0;
      const ang = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (yellow ? 0.007 : 0.006) * sc;
      const lp = yellow
        ? [Math.cos(ang) * r, -0.014 * sc + Math.sin(ang) * r, 0.006 * sc]
        : [Math.cos(ang) * r, 0.004 * sc + Math.sin(ang) * r * 1.6, 0.012 * sc + rng() * 0.004 * sc];
      pushPtFixed(fr.pt(lp), fr.dir([0, 0.2, 1]), yellow ? [1.0, 0.82, 0.22] : [0.98, 0.95, 0.88], 1.5, sway, 0.42, rng(), 0.2, ph);
    }
  }

  function spray(K, ctrl, bot, nBlooms, bloomPts, sprayIdx, faceBack) {
    const COL = F.cat;
    const { rng, scaleB, CAT, pushPt, addCurveTube, headSway, makeFrame, lerp, mix3, norm3 } = K;
    addCurveTube([bot, mix3(bot, ctrl[0], 0.36), mix3(bot, ctrl[0], 0.72), ctrl[0]], Math.round(2600 * scaleB), 0.0085, 0.008, CAT.stem, false);
    const curve = addCurveTube(ctrl, Math.round(5200 * scaleB), 0.008, 0.0042, CAT.stem, false);
    for (let b = 0; b < nBlooms; b++) {
      const t = 0.40 + (b / nBlooms) * 0.50;
      const p = curve.evalCubic(t);
      const alt = b % 2 === 0 ? 1 : -1;
      const axis = norm3([p[0] * 0.7 + alt * 0.22, 0.22, faceBack ? -0.9 : 0.9]);
      const pos = [p[0] + axis[0] * 0.03, p[1] - 0.025, p[2] + axis[2] * 0.03];
      bloom(K, pos, axis, lerp(1.04, 0.80, b / Math.max(1, nBlooms - 1)), bloomPts, sprayIdx * 8 + b);
    }
    // buds at the tip
    [0.93, 0.985].forEach((t, k) => {
      const p = curve.evalCubic(t);
      const fr = makeFrame(p, curve.evalTan(t));
      const sway = headSway(p[1]);
      const n = Math.round(900 * scaleB);
      for (let i = 0; i < n; i++) {
        const u = rng(), ang = rng() * Math.PI * 2;
        const r = Math.sin(u * Math.PI) * (0.013 - k * 0.004);
        pushPt(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, u * (0.03 - k * 0.008)]), fr.dir(norm3([Math.cos(ang), Math.sin(ang), 0.3])),
          COL.petal, 0.3 + u * 0.4, 0.9, 1.45, sway, 0.34, rng());
      }
    });
  }

  function build(K) {
    const { scaleB, addArchingLeaves, WAIST_Y } = K;
    const bpts = Math.round(10500 * scaleB);
    spray(K, [[0.01, WAIST_Y, 0.02], [0.03, 0.10, 0.06], [0.12, 0.56, 0.12], [0.44, 0.70, 0.16]], [-0.06, -0.84, -0.02], 6, bpts, 0, false);
    spray(K, [[-0.01, WAIST_Y, 0.00], [-0.04, 0.12, 0.04], [-0.17, 0.50, 0.08], [-0.47, 0.60, 0.12]], [0.06, -0.84, 0.00], 6, bpts, 1, false);
    spray(K, [[0.00, WAIST_Y, -0.03], [0.00, 0.16, -0.08], [0.04, 0.64, -0.14], [0.16, 0.90, -0.10]], [0.00, -0.84, 0.04], 5, bpts, 2, false);
    spray(K, [[0.01, WAIST_Y, 0.03], [0.05, 0.00, 0.12], [-0.08, 0.22, 0.24], [-0.30, 0.28, 0.28]], [-0.02, -0.84, -0.04], 4, bpts, 3, false);
    addArchingLeaves(6, Math.round(7000 * scaleB), 'heart', -0.06);

  }

  F.parts = { bloom, spray };
  F.build = build;
  Bloom.flower(F);
})();
