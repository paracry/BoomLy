// CALLA LILIES — spiral-wrapped spathe with a golden spadix.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'calla',
    mix: { scale: 0.95, pts: 34000 },   // lets this flower join "Make your own"
    colors: {
      petal:  (P) => P.calla,
      spadix: (P, pal) => ({ lo: [0.76, 0.44, 0.04], hi: pal.stamen })
    },
    air: (P) => P.calla
  };

  function head(K, C, ptsBudget, ci) {
    // Sculpted Calla Lily (Zantedeschia): glossy spiral-wrapped velvet flute (spathe)
    // with a sweeping recurved pointed tip + slender golden pollen spadix inside
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, pushPt, pushHair, makeFrame, clamp, lerp, norm3, cross3, dot3, WAIST_Y } = K;
    const fr = makeFrame([C.hx, C.hy, C.hz], C.axis);
    const sc = C.scale;
    const sway = clamp((C.hy - WAIST_Y) * 1.06, 0.24, 1.25);
    const spathePts = Math.round(ptsBudget * 0.84);
    const spadixPts = Math.round(ptsBudget * 0.16);
    const pPhase = nextOrganPhase();
    const rollAng = C.roll || 0;
    const cRoll = Math.cos(rollAng), sRoll = Math.sin(rollAng);

    // Spiral-wrapped funnel evaluation: u in [0,1] (base -> rim), v in [-1,1] (wrap around 1.32 turns)
    function evalCallaSpathe(u, v) {
      const uc = clamp(u, 0, 1);
      // Wrap angle spans ~1.30 full turns so the two edges gracefully overlap at the front (v = ±1)
      const wrapSpan = Math.PI * 1.32;
      const theta = v * wrapSpan;
      // Spiral overlap offset: one edge tucks smoothly inside the other without Z-fighting
      const spiralOff = (v * 0.009 * (1.0 - uc * 0.55) + Math.abs(v) * 0.004 * uc) * sc;

      // Back peak (v near 0) extends tall and tapers into a graceful pointed recurved tip;
      // front overlap (v near ±1) dips lower to reveal the glowing golden spadix
      const backFactor = Math.exp(-v * v * 2.4);
      const hMax = (0.215 + 0.145 * backFactor) * sc;
      const z = uc * hMax;

      // Trumpet flare: slender base -> sculptural curved funnel -> wide recurved lip
      const flare = Math.pow(uc, 1.55);
      const lipCurl = Math.pow(Math.max(0, (uc - 0.62) / 0.38), 2.1);
      const rBase = (0.014 + 0.088 * flare + 0.056 * lipCurl * (0.55 + 0.75 * backFactor)) * sc;
      // Slight graceful taper at very tip of the back point (acuminate apex)
      const tipTaper = 1.0 - 0.22 * Math.pow(Math.max(0, (uc - 0.76) / 0.24), 1.8) * (1.0 - backFactor);
      const r = Math.max(0.010 * sc, (rBase + spiralOff) * tipTaper);

      // Recurved droop at the pointed back apex
      const apexDrop = -lipCurl * 0.044 * backFactor * sc;
      // Position back apex along -Y (so looking at +Z/front opens right into the funnel!)
      const lx0 = Math.sin(theta) * r;
      const ly0 = -Math.cos(theta) * r;
      const lx = lx0 * cRoll - ly0 * sRoll;
      const ly = lx0 * sRoll + ly0 * cRoll;
      return [lx, ly, z + apexDrop];
    }

    for (let k = 0; k < spathePts; k++) {
      const isRim = rng() < 0.22;
      let u, v;
      if (isRim) {
        if (rng() < 0.65) { u = 0.88 + rng() * 0.12; v = rng() * 2 - 1; }
        else { u = 0.08 + rng() * 0.92; v = (rng() < 0.5 ? -1 : 1) * (0.90 + rng() * 0.10); }
      } else {
        u = Math.pow(rng(), 0.82);
        v = rng() * 2 - 1;
      }

      const eps = 0.025;
      const pC = evalCallaSpathe(u, v);
      const pU = evalCallaSpathe(Math.min(1, u + eps), v);
      const pV = evalCallaSpathe(u, clamp(v + eps, -1, 1));
      const du = [pU[0] - pC[0], pU[1] - pC[1], pU[2] - pC[2]];
      const dv = [pV[0] - pC[0], pV[1] - pC[1], pV[2] - pC[2]];
      let nLoc = norm3(cross3(du, dv));
      // Orient normal outward/upward so both inner funnel & outer scroll catch silky 3-point light
      if (dot3(nLoc, [pC[0], pC[1], 0.32 * sc]) < 0) nLoc = [-nLoc[0], -nLoc[1], -nLoc[2]];

      const wPos = fr.pt(pC);
      const wNorm = fr.dir(nLoc);

      // Subtle botanical emerald throat at very base blending smoothly into luminous spathe
      const isBaseGreen = (u < 0.12 && rng() < (1.0 - u / 0.12));
      const tRamp = isBaseGreen ? (0.30 + u * 2.5) : clamp(0.10 + Math.pow(u, 0.72) * 0.90);
      const ao = lerp(0.46, 1.0, Math.pow(u, 0.45));
      const ptSz = isRim ? (1.76 + rng() * 0.58) : (1.52 + rng() * 0.56);
      const tipW = Math.pow(u, 1.65) * 0.88;
      const seed = rng();

      pushPt(wPos, wNorm, isBaseGreen ? CAT.leaf : COL.petal, tRamp, ao, ptSz, sway, 0.24 + ci * 0.02 + u * 0.16, seed, tipW, pPhase);

      if (isRim && u > 0.76 && rng() < 0.16) {
        const hl = (0.008 + rng() * 0.007) * sc;
        const tipP = [wPos[0] + wNorm[0] * hl, wPos[1] + wNorm[1] * hl, wPos[2] + wNorm[2] * hl];
        pushHair(wPos, tipP, COL.petal, tRamp, ao, 0.44, COL.petal, 1.0, 1.18, 0.08, sway, 0.28 + u * 0.14, seed, null, wNorm, tipW, pPhase);
      }
    }

    // Glowing golden cylindrical spadix curving gently inside the spiral funnel
    for (let i = 0; i < spadixPts; i++) {
      const u = Math.pow(rng(), 0.90);
      const ang = rng() * Math.PI * 2;
      const taper = u > 0.86 ? Math.sqrt(Math.max(0.02, 1.0 - Math.pow((u - 0.86) / 0.14, 2.0))) : 1.0;
      const r = (0.0155 * (1.0 - 0.22 * u) * taper) * sc;
      const bendY = (Math.sin(u * Math.PI * 0.7) * 0.016) * sc;
      const lx0 = Math.cos(ang) * r;
      const ly0 = Math.sin(ang) * r + bendY;
      const lx = lx0 * cRoll - ly0 * sRoll;
      const ly = lx0 * sRoll + ly0 * cRoll;
      const lz = (0.032 + u * 0.175) * sc;
      const ln = norm3([Math.cos(ang), Math.sin(ang), 0.35 + u * 0.45]);
      const tSp = clamp(0.28 + u * 0.64 + (rng() - 0.5) * 0.16);
      pushPt(fr.pt([lx, ly, lz]), fr.dir(ln), COL.spadix, tSp, 1.02, 1.62 + rng() * 0.52, sway, 0.44 + u * 0.12, rng());
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    // 8 Sculptural Calla Lily flutes fanning gracefully with luminous golden spadices
    const specs = [
      { hx: -0.02, hy: 0.54, hz: -0.02, axis: [ 0.02, 0.80,  0.60], scale: 1.14, roll:  0.00 },
      { hx:  0.26, hy: 0.46, hz:  0.04, axis: [ 0.36, 0.76,  0.54], scale: 1.06, roll: -0.28 },
      { hx: -0.28, hy: 0.48, hz:  0.08, axis: [-0.36, 0.74,  0.56], scale: 1.06, roll:  0.28 },
      { hx: -0.22, hy: 0.42, hz: -0.24, axis: [-0.32, 0.76, -0.56], scale: 1.02, roll:  2.85 },
      { hx:  0.24, hy: 0.40, hz: -0.22, axis: [ 0.32, 0.76, -0.56], scale: 1.02, roll: -2.85 },
      { hx:  0.46, hy: 0.26, hz: -0.04, axis: [ 0.56, 0.66,  0.50], scale: 0.96, roll: -0.52 },
      { hx: -0.45, hy: 0.28, hz:  0.06, axis: [-0.56, 0.66,  0.50], scale: 0.96, roll:  0.52 },
      { hx: -0.20, hy: 0.22, hz:  0.22, axis: [-0.26, 0.66,  0.70], scale: 0.94, roll:  0.18 }
    ];
    const headPts = Math.round(37500 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.017, false); });
    addArchingLeaves(8, Math.round(5000 * scaleB), 'lance', -0.05);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
