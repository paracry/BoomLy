// HIBISCUS — five ruffled saucer petals and a tall staminal spire.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'hibiscus',
    mix: { scale: 0.95, pts: 46000 },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.hibiscus,
      spire: (P) => P.hibiscus
    },
    air: (P) => P.hibiscus
  };

  function head(K, H, ptsBudget, hi) {
    // Sculpted Tropical Hibiscus: 5 broad overlapping velvety saucer petals with
    // deeply fluted scalloped rims, dark throat eye, tall projecting staminal spire
    // ringed with golden pollen anthers, and 5 plush stigma pads at the crown
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, pushPt, pushHair, petalSurface, makeFrame, clamp, lerp, norm3, cross3, WAIST_Y } = K;
    const fr = makeFrame([H.hx, H.hy, H.hz], H.axis);
    const sc = H.scale;
    const sway = clamp((H.hy - WAIST_Y) * 1.06, 0.24, 1.25);

    const petalBudget = Math.round(ptsBudget * 0.78);
    const perPetal = Math.floor(petalBudget / 5);

    for (let p = 0; p < 5; p++) {
      const az = (p / 5) * Math.PI * 2 + hi * 0.55;
      const ca = Math.cos(az), sa = Math.sin(az);
      const pPhase = nextOrganPhase();
      const L = 0.245 * sc;
      const W = 0.148 * sc;

      function evalHibiscusPetal(u, v) {
        const uc = clamp(u, 0, 1);
        // Broad fan-shaped obovate hibiscus petal: narrow claw -> wide overlapping scalloped rim
        const wEnv = Math.pow(Math.max(0.001, uc), 0.58) * Math.pow(Math.max(0.001, 1.0 - uc * 0.82), 0.24) * 1.36;
        // Soft scalloped outer margin
        const scallop = 1.0 + 0.055 * Math.cos(v * Math.PI * 3.0) * Math.pow(uc, 2.2);
        const rRad = (0.014 + uc * L) * scallop;
        const lat = v * W * wEnv;

        // Gently cupped saucer that flares open and softly reflex-curls at the ruffled edge
        const saucerZ = (Math.sin(uc * Math.PI * 0.72) * 0.068 - Math.pow(Math.max(0, uc - 0.58) / 0.42, 2.0) * 0.036) * sc;
        // Radial pleats/crepes + ruffled scalloped lip + slight pinwheel overlap twist so petals never Z-fight
        const pleats = Math.cos(v * Math.PI * 7.0) * 0.0065 * uc * sc;
        const ruffle = Math.sin(v * Math.PI * 4.5 + p * 1.3) * 0.014 * uc * uc * sc;
        const overlap = v * 0.014 * Math.sin(uc * Math.PI * 0.85) * sc;
        const cup = (v * v) * 0.012 * Math.sin(uc * Math.PI) * sc;

        return [rRad * ca - lat * sa, rRad * sa + lat * ca, saucerZ + pleats + ruffle + overlap + cup];
      }

      for (let k = 0; k < perPetal; k++) {
        const isRim = rng() < 0.24;
        let u, v;
        if (isRim) {
          if (rng() < 0.62) { u = 0.86 + rng() * 0.14; v = rng() * 2 - 1; }
          else { u = 0.10 + rng() * 0.90; v = (rng() < 0.5 ? -1 : 1) * (0.87 + rng() * 0.13); }
        } else {
          u = Math.pow(rng(), 0.82);
          v = rng() * 2 - 1;
        }

        const eps = 0.025;
        const pC = evalHibiscusPetal(u, v);
        const pU = evalHibiscusPetal(Math.min(1, u + eps), v);
        const pV = evalHibiscusPetal(u, clamp(v + eps, -1, 1));
        const du = [pU[0] - pC[0], pU[1] - pC[1], pU[2] - pC[2]];
        const dv = [pV[0] - pC[0], pV[1] - pC[1], pV[2] - pC[2]];
        let nLoc = norm3(cross3(du, dv));
        if (nLoc[2] < 0) nLoc = [-nLoc[0], -nLoc[1], -nLoc[2]];

        const wPos = fr.pt(pC);
        const wNorm = fr.dir(nLoc);

        // Deep velvety hibiscus throat eye (u < 0.34) radiating smoothly with delicate veins into luminous ruffled rim
        const veinRay = 0.06 * Math.pow(0.5 + 0.5 * Math.cos(v * Math.PI * 9.0), 3.0) * (1.0 - u * 0.65);
        const tRamp = clamp(Math.pow(u, 0.78) * 0.96 - veinRay + (isRim ? 0.05 : 0.0));
        const ao = lerp(0.28, 1.0, Math.pow(u, 0.52));
        const ptSz = isRim ? (1.78 + rng() * 0.62) : (1.52 + rng() * 0.58);
        const tipW = u * (0.22 + 0.78 * u) * 1.04;
        const seed = rng();

        pushPt(wPos, wNorm, COL.petal, tRamp, ao, ptSz, sway, 0.24 + hi * 0.02 + u * 0.15, seed, tipW, pPhase);

        if (isRim && u > 0.78 && rng() < 0.16) {
          const hl = (0.008 + rng() * 0.007) * sc;
          const tipP = [wPos[0] + wNorm[0] * hl, wPos[1] + wNorm[1] * hl, wPos[2] + wNorm[2] * hl];
          pushHair(wPos, tipP, COL.petal, tRamp, ao * 1.06, 0.44, COL.petal, 1.0, 1.18, 0.08, sway, 0.28 + u * 0.14, seed, null, wNorm, tipW, pPhase);
        }
      }
    }

    // Projecting Hibiscus Staminal Column (tall curved spire) + Golden Pollen Crown + 5 Stigma Pads
    const spireBudget = Math.round(ptsBudget * 0.14);
    const colPts = Math.round(spireBudget * 0.42);
    const antherPts = Math.round(spireBudget * 0.38);
    const stigmaPts = spireBudget - colPts - antherPts;
    const spireLen = 0.215 * sc;
    const spirePhase = nextOrganPhase();

    // 1. Slender tapering staminal column curving subtly upward
    for (let i = 0; i < colPts; i++) {
      const u = rng(), ang = rng() * Math.PI * 2;
      const r = lerp(0.013, 0.006, u) * sc;
      const bendY = Math.sin(u * Math.PI * 0.65) * 0.018 * sc;
      const lp = [Math.cos(ang) * r, Math.sin(ang) * r + bendY, 0.010 * sc + u * spireLen];
      const ln = norm3([Math.cos(ang), Math.sin(ang), 0.30]);
      pushPt(fr.pt(lp), fr.dir(ln), COL.spire, clamp(0.18 + u * 0.74), 1.0, 1.50 + rng() * 0.40, sway, 0.42 + u * 0.12, rng(), u * 0.35, spirePhase);
    }

    // 2. Halo of tiny golden pollen anthers bursting off the upper third of the spire
    const antherCount = 34;
    const perAnther = Math.max(8, Math.floor(antherPts / antherCount));
    const GOLDEN_ANGLE = 2.39996323;
    for (let a = 0; a < antherCount; a++) {
      const frac = a / (antherCount - 1);
      const u = 0.56 + frac * 0.34;
      const th = a * GOLDEN_ANGLE + hi;
      const ca = Math.cos(th), sa = Math.sin(th);
      const bendY = Math.sin(u * Math.PI * 0.65) * 0.018 * sc;
      const baseZ = 0.010 * sc + u * spireLen;
      const filLen = (0.016 + Math.sin(frac * Math.PI) * 0.014) * sc;
      for (let k = 0; k < perAnther; k++) {
        const isPollen = k >= perAnther * 0.38;
        if (!isPollen) {
          const t = rng();
          const r = (0.007 + t * filLen) * sc;
          pushPt(fr.pt([ca * r, sa * r + bendY, baseZ + t * 0.007 * sc]), fr.dir([ca, sa, 0.5]),
            COL.spire, 0.72, 0.96, 1.25, sway, 0.50, rng(), 0.38, spirePhase);
        } else {
          const j = 0.0065 * sc;
          const r = (0.007 + filLen) * sc;
          const lp = [ca * r + (rng() - 0.5) * j, sa * r + bendY + (rng() - 0.5) * j, baseZ + 0.007 * sc + (rng() - 0.5) * j];
          pushPt(fr.pt(lp), fr.dir([ca, sa, 0.75]), CAT.stamen, 0.75 + rng() * 0.25, 1.08, 1.78 + rng() * 0.52, sway, 0.54, rng(), 0.42, spirePhase);
        }
      }
    }

    // 3. Five plush velvety stigma pads crowning the very tip of the spire
    const perStig = Math.max(20, Math.floor(stigmaPts / 5));
    const tipBendY = Math.sin(Math.PI * 0.65) * 0.018 * sc;
    const tipZ = 0.010 * sc + spireLen + 0.010 * sc;
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2 + hi * 0.55;
      const sx = Math.cos(ang) * 0.015 * sc;
      const sy = Math.sin(ang) * 0.015 * sc + tipBendY;
      for (let k = 0; k < perStig; k++) {
        const u = rng(), phi = rng() * Math.PI * 2;
        const rad = Math.cbrt(rng()) * 0.0095 * sc;
        const cz = (u * 2 - 1);
        const sr = Math.sqrt(Math.max(0, 1 - cz * cz));
        const lp = [sx + Math.cos(phi) * sr * rad, sy + Math.sin(phi) * sr * rad, tipZ + cz * rad];
        pushPt(fr.pt(lp), fr.dir(norm3([Math.cos(phi) * sr, Math.sin(phi) * sr, cz + 0.4])),
          COL.petal, 0.08 + rng() * 0.22, 1.10, 1.72 + rng() * 0.45, sway, 0.56, rng(), 0.45, spirePhase);
      }
    }

    // Crisp green Hibiscus calyx cup + narrow epicalyx bracteoles behind the saucer (360° back view)
    const calBudget = Math.round(ptsBudget * 0.08);
    const cupPts = Math.round(calBudget * 0.42);
    for (let i = 0; i < cupPts; i++) {
      const u = rng(), ang = rng() * Math.PI * 2;
      const r = (0.018 + u * 0.044) * sc;
      const lz = (-0.045 + u * 0.048) * sc;
      pushPt(fr.pt([Math.cos(ang) * r, Math.sin(ang) * r, lz]), fr.dir(norm3([Math.cos(ang) * 0.6, Math.sin(ang) * 0.6, -0.78])),
        CAT.leaf, (0.24 + u * 0.68) * 0.5, 1.0, 1.52, sway * 0.92, 0.20, rng());
    }
    const sepPer = Math.floor((calBudget - cupPts) / 7);
    for (let s = 0; s < 7; s++) {
      const az = (s / 7) * Math.PI * 2 + hi * 0.4;
      petalSurface({
        fr, az, r0: 0.032 * sc, z0: -0.016 * sc, L: 0.115 * sc, W: 0.022 * sc,
        phi0: 1.76, a1: -0.18, a2: 0.14, outwardRadial: true,
        colCat: CAT.leaf, baseAO: 0.42, flutterGain: 0.55,
        pts: sepPer, hairProb: 0.24, hairLen: 0.012 * sc, sway: sway * 0.92, stage: 0.18
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    // 6 Lush Tropical Hibiscus Blooms in a balanced 360° dome + glossy serrated leaves
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.54,  0.84], scale: 1.14 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.06 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.06 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.00 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.00 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.36,  0.81], scale: 0.96 }
    ];
    const headPts = Math.round(51000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.017, false); });
    addArchingLeaves(9, Math.round(4800 * scaleB), 'serrated', -0.05);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
