// FREESIAS — arching stalks lined with small fragrant trumpets, buds at the tips.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'freesias',
    colors: {
      petal: (P) => Bloom.ramp.lift(Bloom.ramp.mix(P.calla, P.sun, 0.3), 0.1)
    },
    air: (P) => P.calla
  };

  // One trumpet: funnel tube flaring into six rounded lobes
  function trumpet(K, center, axis, sc, pts, ti) {
    const COL = F.cat;
    const { rng, pushPtFixed, sampleSurface, headSway, makeFrame } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    const ph = K.nextOrganPhase();
    for (let k = 0; k < 6; k++) {
      const az = (k / 6) * Math.PI * 2 + ti * 0.5;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.30 + (ti % 7) * 0.015, ao: 0.45, flutter: 0.5, phase: ph, rimFrac: 0.18,
        f: (u, v) => {
          const tube = u < 0.6;
          const s = tube ? u / 0.6 : (u - 0.6) / 0.4;
          let r, z;
          if (tube) { r = 0.006 + 0.020 * s * s; z = 0.060 * s; }
          else { r = 0.026 + 0.032 * Math.sin(s * Math.PI / 2) * (1 - 0.28 * v * v * s); z = 0.060 + 0.016 * Math.sin(s * Math.PI * 0.6) - 0.004 * s * s; }
          const th = az + v * (Math.PI / 6) * 1.08;
          return [r * sc * Math.cos(th), r * sc * Math.sin(th), z * sc];
        },
        ramp: (u) => 0.34 + u * 0.6
      }, Math.floor(pts * 0.15));
    }
    // yellow throat
    for (let i = 0; i < Math.round(pts * 0.06); i++) {
      const a = rng() * Math.PI * 2, u = rng();
      const r = (0.008 + 0.016 * u * u) * sc;
      pushPtFixed(fr.pt([Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0.06 * u * sc]), fr.dir([Math.cos(a), Math.sin(a), 0.6]),
        [1.0, 0.84, 0.22], 1.4, sway, 0.36, rng());
    }
  }

  function bud(K, center, axis, sc, pts) {
    const COL = F.cat;
    const { rng, setClosed, pushPt, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    setClosed(true);
    for (let i = 0; i < pts; i++) {
      const u = rng(), a = rng() * Math.PI * 2;
      const r = Math.sin(Math.pow(u, 0.7) * Math.PI) * 0.010 * sc;
      pushPt(fr.pt([Math.cos(a) * r, Math.sin(a) * r, u * 0.034 * sc]), fr.dir(norm3([Math.cos(a), Math.sin(a), 0.4])),
        COL.petal, 0.3 + u * 0.4, 0.92, 1.45, sway, 0.34, rng());
    }
    setClosed(false);
  }

  function stalk(K, ctrl, bot, nFl, flPts, si) {
    const { scaleB, CAT, addCurveTube, mix3, norm3, cross3 } = K;
    addCurveTube([bot, mix3(bot, ctrl[0], 0.36), mix3(bot, ctrl[0], 0.72), ctrl[0]], Math.round(2200 * scaleB), 0.009, 0.0085, CAT.stem, false);
    const c = addCurveTube(ctrl, Math.round(4600 * scaleB), 0.0085, 0.0045, CAT.stem, true);
    for (let b = 0; b < nFl; b++) {
      const t = 0.30 + (b / nFl) * 0.52;
      const p = c.evalCubic(t), tan = c.evalTan(t);
      const outward = p[2] >= -0.05 ? 0.45 : -0.45;        // face the viewer (or the back for rear stalks)
      const axis = norm3([tan[0] * 0.55 + p[0] * 0.5, 0.85, tan[2] * 0.4 + outward]);
      trumpet(K, [p[0] + axis[0] * 0.012, p[1] + axis[1] * 0.012, p[2] + axis[2] * 0.012], axis, 1.32 - b * 0.07, flPts, si * 8 + b);
    }
    [0.88, 0.94, 0.99].forEach((t, k) => {
      const p = c.evalCubic(t), tan = c.evalTan(t);
      bud(K, p, norm3([tan[0], tan[1] + 0.6, tan[2]]), 1.0 - k * 0.15, Math.round(700 * scaleB));
    });
  }

  function build(K) {
    const { scaleB, addArchingLeaves, WAIST_Y } = K;
    const S = [
      { c: [[0.00, WAIST_Y, 0.02], [0.02, 0.24, 0.06], [0.16, 0.62, 0.12], [0.46, 0.68, 0.18]], b: [-0.04, -0.84, 0.0] },
      { c: [[-0.01, WAIST_Y, 0.02], [-0.03, 0.22, 0.06], [-0.18, 0.60, 0.10], [-0.48, 0.64, 0.16]], b: [0.04, -0.84, 0.0] },
      { c: [[0.00, WAIST_Y, 0.00], [0.00, 0.30, 0.02], [0.06, 0.74, 0.02], [0.24, 0.86, 0.06]], b: [0.00, -0.84, 0.02] },
      { c: [[0.00, WAIST_Y, -0.02], [-0.02, 0.28, -0.06], [-0.12, 0.70, -0.10], [-0.30, 0.80, -0.06]], b: [0.02, -0.84, 0.04] },
      { c: [[0.01, WAIST_Y, -0.02], [0.04, 0.20, -0.08], [0.22, 0.52, -0.20], [0.46, 0.54, -0.22]], b: [-0.02, -0.84, 0.04] },
      { c: [[-0.01, WAIST_Y, -0.02], [-0.04, 0.18, -0.08], [-0.24, 0.48, -0.20], [-0.46, 0.50, -0.20]], b: [0.02, -0.84, 0.04] },
      { c: [[0.00, WAIST_Y, 0.03], [0.04, 0.08, 0.14], [0.02, 0.32, 0.26], [-0.18, 0.40, 0.30]], b: [0.00, -0.84, -0.04] }
    ];
    const flPts = Math.round(6200 * scaleB);
    S.forEach((s, i) => stalk(K, s.c, s.b, 6, flPts, i));
    addArchingLeaves(8, Math.round(4800 * scaleB), 'sword', -0.04);
  }

  F.parts = { trumpet, stalk };
  F.build = build;
  Bloom.flower(F);
})();
