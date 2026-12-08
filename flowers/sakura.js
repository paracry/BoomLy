// SAKURA — cherry blossoms on dark arching branches.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'sakura',
    colors: {
      petal: (P) => P.sakura
    },
    air: (P) => P.sakura
  };

  function bloom(K, center, axis, sc, ptsBudget, si) {
    // 5-petal notched Cherry Blossom (Sakura) with delicate V-notch at tip + starburst stamens
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, pushPt, pushHair, makeFrame, clamp, lerp, norm3, cross3, WAIST_Y } = K;
    const fr = makeFrame(center, axis);
    const sway = clamp((center[1] - WAIST_Y) * 1.02, 0.20, 1.25);
    const perPetal = Math.floor((ptsBudget * 0.80) / 5);

    for (let p = 0; p < 5; p++) {
      const az = (p / 5) * Math.PI * 2 + si * 0.72;
      const ca = Math.cos(az), sa = Math.sin(az);
      const pPhase = nextOrganPhase();
      const L = 0.118 * sc;
      const W = 0.056 * sc;

      function evalSakuraPetal(u, v) {
        const uc = clamp(u, 0, 1);
        // Heart-notched tip (emarginate): indentation in outer edge near v=0
        const notchDepth = Math.exp(-v * v * 16.0) * 0.20 * Math.pow(Math.max(0, (uc - 0.55) / 0.45), 1.6);
        const rEff = (0.010 + (uc - notchDepth) * L);
        const wEnv = Math.pow(Math.max(0.001, uc), 0.58) * Math.pow(Math.max(0.001, 1.0 - uc * 0.88), 0.36) * 1.38;
        const lat = v * W * wEnv;
        const z = (Math.sin(uc * Math.PI * 0.78) * 0.026 + (v * v) * 0.012 * uc) * sc;
        return [rEff * ca - lat * sa, rEff * sa + lat * ca, z];
      }

      for (let k = 0; k < perPetal; k++) {
        const isRim = rng() < 0.26;
        let u, v;
        if (isRim) {
          if (rng() < 0.55) { u = 0.86 + rng() * 0.14; v = rng() * 2 - 1; }
          else { u = 0.10 + rng() * 0.90; v = (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14); }
        } else {
          u = Math.pow(rng(), 0.82);
          v = rng() * 2 - 1;
        }
        const eps = 0.03;
        const pC = evalSakuraPetal(u, v);
        const pU = evalSakuraPetal(Math.min(1, u + eps), v);
        const pV = evalSakuraPetal(u, clamp(v + eps, -1, 1));
        let nLoc = norm3(cross3([pU[0] - pC[0], pU[1] - pC[1], pU[2] - pC[2]], [pV[0] - pC[0], pV[1] - pC[1], pV[2] - pC[2]]));
        if (nLoc[2] < 0) nLoc = [-nLoc[0], -nLoc[1], -nLoc[2]];
        const wPos = fr.pt(pC), wNorm = fr.dir(nLoc);
        const tRamp = clamp(u * 0.92 + Math.abs(v) * 0.08);
        const ao = lerp(0.54, 1.0, Math.pow(u, 0.45));
        const tipW = u * (0.25 + 0.75 * u) * 1.08;
        const seed = rng();
        pushPt(wPos, wNorm, COL.petal, tRamp, ao, isRim ? (1.76 + rng() * 0.62) : (1.50 + rng() * 0.58), sway, 0.28 + (si % 10) * 0.02 + u * 0.12, seed, tipW, pPhase);
        if (isRim && rng() < 0.18) {
          const hl = (0.008 + rng() * 0.007) * sc;
          pushHair(wPos, [wPos[0] + wNorm[0] * hl, wPos[1] + wNorm[1] * hl, wPos[2] + wNorm[2] * hl],
            COL.petal, tRamp, ao, 0.46, COL.petal, 1.0, 1.18, 0.10, sway, 0.30 + u * 0.12, seed, null, wNorm, tipW, pPhase);
        }
      }
    }

    // Delicate starburst of sakura stamens + pollen anthers
    const stamPts = Math.round(ptsBudget * 0.16);
    const nStam = 14;
    const perS = Math.max(4, Math.floor(stamPts / nStam));
    for (let s = 0; s < nStam; s++) {
      const ang = (s / nStam) * Math.PI * 2 + si * 0.3;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = 0; i < perS; i++) {
        const isTip = i >= perS - 3;
        const u = isTip ? (0.86 + rng() * 0.14) : rng() * 0.86;
        const r = (0.006 + u * 0.044) * sc;
        const z = (0.008 + Math.sin(u * Math.PI * 0.65) * 0.048) * sc;
        const lp = [ca * r, sa * r, z];
        const ln = norm3([ca * 0.4, sa * 0.4, 0.9]);
        if (isTip) {
          pushPt(fr.pt(lp), fr.dir(ln), CAT.stamen, 0.92, 1.05, 1.75 + rng() * 0.45, sway, 0.48, rng());
        } else {
          pushPt(fr.pt(lp), fr.dir(ln), COL.petal, 0.15 + u * 0.35, 0.95, 1.32, sway, 0.44, rng());
        }
      }
    }

    // Small burgundy-dark calyx behind bloom
    const calPts = Math.round(ptsBudget * 0.04);
    for (let i = 0; i < calPts; i++) {
      const ang = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.022 * sc;
      pushPt(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, -0.010 * sc]), fr.dir([0, 0, -1]), CAT.bark, 0.65, 1.0, 1.45, sway, 0.22, rng());
    }
  }

  function bud(K, center, axis, sc, ptsBudget) {
    const COL = F.cat;
    const { rng, CAT, pushPt, makeFrame, clamp, norm3, WAIST_Y } = K;
    const fr = makeFrame(center, axis);
    const sway = clamp((center[1] - WAIST_Y) * 1.02, 0.20, 1.25);
    for (let i = 0; i < ptsBudget; i++) {
      const u = rng(), ang = rng() * Math.PI * 2;
      const r = Math.sin(u * Math.PI) * 0.024 * sc;
      const z = u * 0.046 * sc;
      pushPt(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, z]), fr.dir(norm3([Math.cos(ang), Math.sin(ang), 0.4])),
        u < 0.35 ? CAT.bark : COL.petal, u < 0.35 ? 0.55 : 0.18 + u * 0.55, 0.95, 1.52 + rng() * 0.4, sway, 0.36, rng());
    }
  }

  function build(K) {
    const { rng, scaleB, CAT, addArchingLeaves, addCurveTube, lerp, mix3, norm3, WAIST_Y } = K;
    // Cherry Blossoms (Sakura) on dark arching woody branches & forked twigs
    const branches = [
      {
        ctrl: [[0.00, WAIST_Y, 0.00], [-0.08, 0.16, 0.04], [-0.26, 0.56, 0.06], [-0.52, 0.74, 0.10]],
        bot:  [0.14, -0.84, -0.04], r0: 0.022, r1: 0.007,
        twigs: [
          { t0: 0.42, end: [-0.48, 0.34, 0.20], mid: [-0.28, 0.32, 0.14] },
          { t0: 0.66, end: [-0.22, 0.78, 0.16], mid: [-0.24, 0.66, 0.12] }
        ]
      },
      {
        ctrl: [[0.02, WAIST_Y, -0.02], [0.10, 0.20, -0.04], [0.30, 0.54, -0.02], [0.56, 0.68, 0.02]],
        bot:  [-0.14, -0.84, 0.04], r0: 0.021, r1: 0.007,
        twigs: [
          { t0: 0.46, end: [0.54, 0.28, 0.08], mid: [0.36, 0.30, 0.04] },
          { t0: 0.70, end: [0.28, 0.78, -0.10], mid: [0.34, 0.66, -0.06] }
        ]
      },
      {
        ctrl: [[-0.02, WAIST_Y, -0.02], [-0.02, 0.26, -0.08], [0.02, 0.66, -0.14], [0.08, 0.86, -0.06]],
        bot:  [0.02, -0.84, 0.06], r0: 0.020, r1: 0.006,
        twigs: [
          { t0: 0.52, end: [-0.24, 0.58, -0.24], mid: [-0.12, 0.52, -0.18] },
          { t0: 0.68, end: [0.24, 0.64, -0.24], mid: [0.12, 0.60, -0.18] }
        ]
      },
      {
        ctrl: [[0.00, WAIST_Y, -0.04], [-0.10, 0.14, -0.14], [-0.22, 0.44, -0.32], [-0.36, 0.56, -0.38]],
        bot:  [0.08, -0.84, 0.12], r0: 0.018, r1: 0.006,
        twigs: [
          { t0: 0.55, end: [0.18, 0.42, -0.38], mid: [-0.02, 0.38, -0.34] }
        ]
      }
    ];

    const bloomSpots = [];
    const budSpots = [];
    for (let b = 0; b < branches.length; b++) {
      const br = branches[b];
      addCurveTube([br.bot, mix3(br.bot, br.ctrl[0], 0.36), mix3(br.bot, br.ctrl[0], 0.72), br.ctrl[0]], Math.round(3000 * scaleB), br.r0, br.r0 * 0.92, CAT.bark, false);
      const mainCurve = addCurveTube(br.ctrl, Math.round(9400 * scaleB), br.r0, br.r1, CAT.bark, true);

      const mainTs = [0.46, 0.62, 0.78, 0.92];
      for (const t of mainTs) {
        const pt = mainCurve.evalCubic(t);
        bloomSpots.push({ p: pt, sc: lerp(1.06, 0.86, t) });
      }
      budSpots.push({ p: mainCurve.evalCubic(0.99), dir: mainCurve.evalTan(0.99) });

      for (const tw of br.twigs) {
        const startPt = mainCurve.evalCubic(tw.t0);
        const twCurve = addCurveTube([startPt, mix3(startPt, tw.mid, 0.5), tw.mid, tw.end], Math.round(4200 * scaleB), 0.009, 0.0045, CAT.bark, false);
        bloomSpots.push({ p: twCurve.evalCubic(0.45), sc: 0.96 });
        bloomSpots.push({ p: twCurve.evalCubic(0.84), sc: 0.88 });
        budSpots.push({ p: twCurve.evalCubic(0.98), dir: twCurve.evalTan(0.98) });
      }
    }

    const bloomPts = Math.round(9200 * scaleB);
    bloomSpots.forEach((bs, idx) => {
      const outDir = norm3([bs.p[0] * 1.1 + (rng() - 0.5) * 0.4, 0.42 + rng() * 0.45, bs.p[2] * 1.1 + (bs.p[2] >= -0.14 ? 0.65 : -0.45)]);
      const pos = [bs.p[0] + outDir[0] * 0.032, bs.p[1] + outDir[1] * 0.025, bs.p[2] + outDir[2] * 0.032];
      bloom(K, pos, outDir, bs.sc, bloomPts, idx);
    });
    budSpots.forEach((bd) => {
      bud(K, bd.p, bd.dir, 0.92, Math.round(1350 * scaleB));
    });
    addArchingLeaves(5, Math.round(3400 * scaleB), 'lance', -0.06);

  }

  F.parts = { bloom, bud };
  F.build = build;
  Bloom.flower(F);
})();
