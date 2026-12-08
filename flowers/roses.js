// ROSES — high-centred hybrid tea roses with thorny stems.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'roses',
    mix: { scale: 1.04, pts: 34000, thorny: true },   // lets this flower join "Make your own"
    colors: {
      petal: (P) => P.rose
    },
    air: (P) => P.rose
  };

  function head(K, R, ptsBudget, ri) {
    // High-centered velvet hybrid tea rose: tall tightly-furled inner spiral heart
    // stepping progressively down and unfurling into velvety reflexed outer petals
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, setClosed, pushPt, petalSurface, makeFrame, clamp, lerp, norm3, cross3, dot3, WAIST_Y } = K;
    const fr = makeFrame([R.hx, R.hy, R.hz], R.axis);
    const sc = R.scale;
    const sway = clamp((R.hy - WAIST_Y) * 1.06, 0.25, 1.25);

    const layers = [
      { count: 3, share: 0.12, rBase: 0.005, rMid: 0.022, h: 0.242, span: 1.95, reflex: -0.006, ph: 0.00, ao: 0.20, twist: 0.95 },
      { count: 4, share: 0.15, rBase: 0.012, rMid: 0.044, h: 0.236, span: 1.62, reflex:  0.008, ph: 0.62, ao: 0.24, twist: 0.62 },
      { count: 5, share: 0.18, rBase: 0.022, rMid: 0.070, h: 0.226, span: 1.38, reflex:  0.028, ph: 0.24, ao: 0.30, twist: 0.38 },
      { count: 5, share: 0.19, rBase: 0.032, rMid: 0.098, h: 0.212, span: 1.22, reflex:  0.056, ph: 0.88, ao: 0.38, twist: 0.22 },
      { count: 6, share: 0.16, rBase: 0.042, rMid: 0.124, h: 0.194, span: 1.10, reflex:  0.088, ph: 0.46, ao: 0.46, twist: 0.12 },
      { count: 6, share: 0.10, rBase: 0.050, rMid: 0.144, h: 0.172, span: 1.02, reflex:  0.118, ph: 0.14, ao: 0.52, twist: 0.06 }
    ];

    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      const perP = Math.floor((ptsBudget * L.share) / L.count);
      for (let p = 0; p < L.count; p++) {
        const pAng = (p / L.count) * Math.PI * 2 + L.ph + ri * 0.9;
        const cpa = Math.cos(pAng), spa = Math.sin(pAng);
        const h = L.h * sc;
        const petalPhase = nextOrganPhase();
        const layerGain = 0.12 + (li / 5) * 0.54;

        function evalRosePetal(u, v) {
          const uc = clamp(u, 0, 1);
          // Rounded goblet belly + smooth reflexed rose-lip scroll at top edge
          const belly = Math.sin(Math.pow(uc, 0.68) * Math.PI * 0.82);
          const refT = Math.max(0, (uc - 0.56) / 0.44);
          const lipPinch = 1.0 + 0.18 * Math.exp(-v * v * 3.2);
          const refOut = refT * refT * L.reflex * sc * lipPinch;
          const refDrop = -refT * refT * Math.max(0, L.reflex) * sc * 0.55 * (1.0 - 0.25 * v * v);
          const r = (L.rBase + (L.rMid - L.rBase) * belly) * sc + refOut;
          const widthEnv = Math.sin(Math.pow(uc, 0.52) * Math.PI * 0.92);
          const theta = v * (L.span * 0.5) * (0.44 + 0.56 * widthEnv) + L.twist * uc;
          const z = uc * h + refDrop - (v * v) * 0.024 * sc * uc;
          const lx = r * Math.cos(theta), ly = r * Math.sin(theta);
          return [lx * cpa - ly * spa, lx * spa + ly * cpa, z];
        }

        for (let k = 0; k < perP; k++) {
          const isRim = rng() < 0.22;
          let u, v;
          if (isRim) {
            if (rng() < 0.72) { u = 0.84 + rng() * 0.16; v = rng() * 2 - 1; }
            else { u = 0.14 + rng() * 0.86; v = (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14); }
          } else {
            u = Math.pow(rng(), 0.84);
            v = rng() * 2 - 1;
          }

          const eps = 0.02;
          const pC = evalRosePetal(u, v);
          const pU = evalRosePetal(Math.min(1, u + eps), v);
          const pV = evalRosePetal(u, clamp(v + eps, -1, 1));
          const du = [pU[0] - pC[0], pU[1] - pC[1], pU[2] - pC[2]];
          const dv = [pV[0] - pC[0], pV[1] - pC[1], pV[2] - pC[2]];
          let nLoc = norm3(cross3(du, dv));
          if (dot3(nLoc, [pC[0], pC[1], 0]) < 0) nLoc = [-nLoc[0], -nLoc[1], -nLoc[2]];

          const wPos = fr.pt(pC);
          const wNorm = fr.dir(nLoc);

          // Smooth continuous velvet gradient (ZERO abrupt pink rim line)
          const tRamp = clamp(Math.pow(u, 0.86) * (0.78 + 0.18 * (li / 5)) + (isRim ? 0.04 : 0.0));
          const ao = lerp(L.ao, 1.0, Math.pow(u, 0.70));
          const ptSz = isRim ? (1.56 + rng() * 0.54) : (1.52 + rng() * 0.58);
          const seed = rng();
          const tipW = u * (0.20 + 0.80 * u) * layerGain;
          pushPt(wPos, wNorm, COL.petal, tRamp, ao, ptSz, sway, 0.24 + ri * 0.02 + li * 0.03, seed, tipW, petalPhase);

        }
      }
    }

    const calBudget = Math.round(ptsBudget * 0.10);
    const bulbPts = Math.round(calBudget * 0.35);
    setClosed(true);
    for (let i = 0; i < bulbPts; i++) {
      const u = rng(), ang = rng() * Math.PI * 2;
      const r = (0.016 + Math.sin(u * Math.PI) * 0.034) * sc;
      const z = (-0.055 + u * 0.068) * sc;
      const lp = [Math.cos(ang) * r, Math.sin(ang) * r, z];
      const ln = norm3([Math.cos(ang), Math.sin(ang), (u - 0.5) * 0.8]);
      pushPt(fr.pt(lp), fr.dir(ln), CAT.leaf, (0.25 + u * 0.6) * 0.5, 1.0, 1.50, sway * 0.9, 0.18, rng());
    }
    setClosed(false);
    const sepPts = Math.floor((calBudget - bulbPts) / 5);
    for (let s = 0; s < 5; s++) {
      const az = (s / 5) * Math.PI * 2 + ri * 0.6;
      petalSurface({
        fr, az, r0: 0.022 * sc, z0: -0.010 * sc, L: 0.165 * sc, W: 0.026 * sc,
        phi0: 1.05, a1: 0.72, a2: 0.52, outwardRadial: true,
        colCat: CAT.leaf, baseAO: 0.45,
        pts: sepPts, hairProb: 0.34, hairLen: 0.016 * sc, sway: sway * 0.92, stage: 0.20
      });
    }
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    const specs = [
      { hx: -0.02, hy: 0.58, hz: -0.02, axis: [ 0.02, 0.88,  0.46], scale: 1.14 },
      { hx:  0.28, hy: 0.46, hz:  0.04, axis: [ 0.42, 0.78,  0.46], scale: 1.04 },
      { hx: -0.30, hy: 0.48, hz:  0.10, axis: [-0.42, 0.76,  0.48], scale: 1.04 },
      { hx: -0.24, hy: 0.44, hz: -0.26, axis: [-0.36, 0.78, -0.50], scale: 1.00 },
      { hx:  0.26, hy: 0.42, hz: -0.24, axis: [ 0.36, 0.78, -0.50], scale: 1.00 },
      { hx:  0.48, hy: 0.26, hz: -0.06, axis: [ 0.64, 0.68,  0.34], scale: 0.96 },
      { hx: -0.47, hy: 0.28, hz:  0.04, axis: [-0.64, 0.68,  0.36], scale: 0.96 },
      { hx: -0.22, hy: 0.26, hz:  0.24, axis: [-0.34, 0.68,  0.64], scale: 0.96 }
    ];
    const headPts = Math.round(33500 * scaleB);
    const stemPts = Math.round(4200 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, true); });
    addBabysBreath(Math.round(9000 * scaleB));
    addArchingLeaves(9, Math.round(4800 * scaleB), 'serrated', -0.05);

  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
