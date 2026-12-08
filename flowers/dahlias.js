// DAHLIAS — decorative dahlias: 52 fluted petals in a phyllotaxis dome.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'dahlias',
    mix: { scale: 1.02, pts: 44000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.dahlia,
      core:  (P, pal) => ({ lo: P.dahlia.base, hi: pal.stamen })
    },
    air: (P) => P.dahlia
  };

  function head(K, D, ptsBudget, di) {
    // Sculpted Decorative Dahlia: Fibonacci phyllotaxis dome of 52 deeply-fluted,
    // cupped petals radiating from a tight velvety bud heart to a lush reflexed skirt
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, pushPt, pushHair, petalSurface, makeFrame, clamp, lerp, norm3, cross3, dot3, WAIST_Y } = K;
    const fr = makeFrame([D.hx, D.hy, D.hz], D.axis);
    const sc = D.scale;
    const sway = clamp((D.hy - WAIST_Y) * 1.05, 0.24, 1.25);
    const GOLDEN_ANGLE = 2.39996323;

    const petalCount = 52;
    const petalBudget = Math.round(ptsBudget * 0.90);
    let weightSum = 0;
    const pWeights = new Float32Array(petalCount);
    for (let p = 0; p < petalCount; p++) {
      const f = p / (petalCount - 1);
      pWeights[p] = 0.46 + 0.94 * f;
      weightSum += pWeights[p];
    }

    for (let p = 0; p < petalCount; p++) {
      const f = p / (petalCount - 1);
      const az = p * GOLDEN_ANGLE + di * 0.85;
      const ca = Math.cos(az), sa = Math.sin(az);
      const pPts = Math.max(180, Math.round((petalBudget * pWeights[p]) / weightSum));
      const pPhase = nextOrganPhase();

      // Phyllotaxis dome progression: upright tight center -> wide reflexed outer skirt
      const r0 = (0.006 + Math.sqrt(f) * 0.056) * sc;
      const z0 = (0.058 * (1.0 - f * f * 0.92) - 0.012 * f) * sc;
      const L = lerp(0.054, 0.168, Math.pow(f, 0.72)) * sc;
      const W = lerp(0.018, 0.036, Math.pow(f, 0.62)) * sc;
      const tilt = lerp(0.16, 1.62, Math.pow(f, 0.78));
      const bend = lerp(0.24, 0.44, f);
      const cupDepth = lerp(0.014, 0.024, f) * sc;
      const sinT0 = Math.sin(tilt), cosT0 = Math.cos(tilt);
      const flutterGain = 0.25 + 0.75 * f;

      function evalDahliaPetal(u, v) {
        const uc = clamp(u, 0, 1);
        // Smooth quadratic arch along petal length
        const ph = tilt + bend * uc * uc;
        const midPh = tilt + bend * uc * uc * 0.38;
        const rr = r0 + Math.sin(midPh) * uc * L;
        const zz = z0 + Math.cos(midPh) * uc * L;

        // Classic rolled Dahlia canoe/quill width profile: narrow base, full mid, crisp pointed tip
        const wEnv = Math.pow(Math.max(0.001, uc), 0.52) * Math.pow(Math.max(0.001, 1.0 - uc), 0.46) * 2.15;
        const lat = v * W * wEnv;

        // Deep concave trough cupping inward toward the bloom face (catches dramatic rim light)
        const archSin = Math.sin(uc * Math.PI);
        const trough = (v * v) * cupDepth * archSin;
        // Cup vector points toward bloom axis (inward/upward perpendicular to petal spine)
        const cupR = -Math.cos(ph) * trough;
        const cupZ =  Math.sin(ph) * trough;

        const radOut = rr + cupR;
        return [radOut * ca - lat * sa, radOut * sa + lat * ca, zz + cupZ];
      }

      for (let k = 0; k < pPts; k++) {
        const isRim = rng() < 0.28;
        let u, v;
        if (isRim) {
          if (rng() < 0.52) { u = 0.84 + rng() * 0.16; v = rng() * 2 - 1; }
          else { u = 0.10 + rng() * 0.90; v = (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14); }
        } else {
          u = Math.pow(rng(), 0.82);
          v = rng() * 2 - 1;
        }

        const eps = 0.03;
        const pC = evalDahliaPetal(u, v);
        const pU = evalDahliaPetal(Math.min(1, u + eps), v);
        const pV = evalDahliaPetal(u, clamp(v + eps, -1, 1));
        const du = [pU[0] - pC[0], pU[1] - pC[1], pU[2] - pC[2]];
        const dv = [pV[0] - pC[0], pV[1] - pC[1], pV[2] - pC[2]];
        let nLoc = norm3(cross3(du, dv));
        // Orient normal outward/upward toward the visible front dome
        const domDir = [ca * sinT0, sa * sinT0, cosT0 + 0.35];
        if (dot3(nLoc, domDir) < 0) nLoc = [-nLoc[0], -nLoc[1], -nLoc[2]];

        const wPos = fr.pt(pC);
        const wNorm = fr.dir(nLoc);

        // Deep velvety center fading smoothly to luminous rim-lit outer petals
        const tRamp = clamp(f * 0.34 + u * 0.66 + (isRim ? 0.08 : 0.0));
        const ao = lerp(lerp(0.24, 0.42, f), 1.0, Math.pow(u, 0.55));
        const ptSz = isRim ? (1.82 + rng() * 0.64) : (1.54 + rng() * 0.58);
        const tipW = u * (0.20 + 0.80 * u) * flutterGain;
        const seed = rng();

        pushPt(wPos, wNorm, COL.petal, tRamp, ao, ptSz, sway, 0.22 + di * 0.02 + f * 0.16, seed, tipW, pPhase);

        if (isRim && u > 0.72 && rng() < 0.14) {
          const hl = (0.007 + rng() * 0.006) * sc;
          const tipP = [wPos[0] + wNorm[0] * hl, wPos[1] + wNorm[1] * hl, wPos[2] + wNorm[2] * hl];
          pushHair(wPos, tipP, COL.petal, tRamp, ao * 1.08, 0.46, COL.petal, 1.0, 1.18, 0.09, sway, 0.26 + f * 0.16, seed, null, wNorm, tipW, pPhase);
        }
      }
    }

    // Tight glowing inner heart button (gives depth when viewed straight-on)
    const corePts = Math.round(ptsBudget * 0.03);
    for (let i = 0; i < corePts; i++) {
      const frac = rng(), th = rng() * Math.PI * 2;
      const r = Math.sqrt(frac) * 0.024 * sc;
      const z = (0.064 + (1.0 - frac) * 0.014) * sc;
      pushPt(fr.pt([Math.cos(th) * r, Math.sin(th) * r, z]), fr.dir([Math.cos(th) * 0.3, Math.sin(th) * 0.3, 0.95]),
        COL.core, 0.22 + (1.0 - frac) * 0.68, 0.95, 1.60 + rng() * 0.45, sway, 0.44, rng());
    }

    // Crisp green calyx dome & reflexed bracts behind the Dahlia head (clean 360° back view)
    const calBudget = Math.round(ptsBudget * 0.07);
    const domePts = Math.round(calBudget * 0.52);
    for (let i = 0; i < domePts; i++) {
      const frac = rng(), th = rng() * Math.PI * 2;
      const r = Math.sqrt(frac) * 0.088 * sc;
      const lz = (-0.016 - (1.0 - frac) * 0.036) * sc;
      pushPt(fr.pt([Math.cos(th) * r, Math.sin(th) * r, lz]), fr.dir(norm3([Math.cos(th) * 0.5, Math.sin(th) * 0.5, -0.86])),
        CAT.leaf, (0.24 + frac * 0.68) * 0.5, 1.0, 1.54, sway, 0.20, rng());
    }
    const bractPer = Math.floor((calBudget - domePts) / 8);
    for (let b = 0; b < 8; b++) {
      const az = (b / 8) * Math.PI * 2 + di * 0.4;
      petalSurface({
        fr, az, r0: 0.044 * sc, z0: -0.022 * sc, L: 0.098 * sc, W: 0.024 * sc,
        phi0: 1.88, a1: -0.22, a2: 0.14, outwardRadial: true,
        colCat: CAT.leaf, baseAO: 0.42, flutterGain: 0.55,
        pts: bractPer, hairProb: 0.24, hairLen: 0.012 * sc, sway, stage: 0.18
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    // 6 Sculpted Dinnerplate Dahlias arranged in a generous, balanced 360° dome
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.18 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.06 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.08 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.02 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.02 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.34,  0.82], scale: 0.98 }
    ];
    const headPts = Math.round(52000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.017, false); });
    addArchingLeaves(8, Math.round(4800 * scaleB), 'serrated', -0.06);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
