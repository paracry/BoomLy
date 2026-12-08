// PROTEAS — king protea: a crown of pointed pink bracts around a silky, fuzzy dome.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'proteas',
    mix: { scale: 1.12, pts: 54000 },   // lets this flower join "Make your own"
    colors: {
      bract: (P) => ({ base: P.rose.base, mid: mix3(P.rose.mid, P.sakura.mid, 0.6), tip: mix3(P.sakura.tip, [1, 1, 1], 0.3) }),
      fluff: (P) => ({ base: mix3(P.sakura.tip, [1, 0.97, 0.9], 0.6), mid: mix3(P.sakura.mid, P.sakura.tip, 0.5), tip: mix3(P.rose.mid, P.sakura.mid, 0.4) })
    },
    air: (P) => P.sakura
  };

  // King protea: a bowl of broad, pointed bracts (deep at the base, silvery-pink tips, silky edges)
  // cupping a low dome of cream florets with pink tips. Normals are bent toward the bloom's face so
  // the outside of the bowl stays lit from the side and below.
  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;
    const { rng, setClosed, pushPt, pushHair, petalSurface, addHeadBulb, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);
    const sc = S.scale;
    const sway = headSway(S.hy);
    const soft = (n, q) => {
      const rr = Math.hypot(q[0], q[1]) || 1;
      return [n[0] * 0.5 + (q[0] / rr) * 0.25, n[1] * 0.5 + (q[1] / rr) * 0.25, n[2] * 0.5 + 0.55];
    };
    const rings = [
      { n: 16, r0: 0.048, z0: -0.022, L: 0.080, W: 0.026, phi0: 1.10, a1: -0.40, share: 0.18 },
      { n: 15, r0: 0.044, z0: -0.006, L: 0.118, W: 0.027, phi0: 0.66, a1: -0.26, share: 0.24 },
      { n: 13, r0: 0.040, z0:  0.006, L: 0.150, W: 0.023, phi0: 0.34, a1: -0.10, share: 0.24 }
    ];
    rings.forEach((Rg, ri) => {
      const per = Math.floor((ptsBudget * Rg.share) / Rg.n);
      for (let p = 0; p < Rg.n; p++) {
        petalSurface({
          fr, az: (p / Rg.n) * Math.PI * 2 + ri * 0.21 + idx * 0.5, r0: Rg.r0 * sc, z0: Rg.z0 * sc,
          L: Rg.L * sc * (0.94 + rng() * 0.12), W: Rg.W * sc, phi0: Rg.phi0, a1: Rg.a1, a2: 0.06, wp: 0.5, wq: 1.15,
          cup: 0.008 * sc, groove: 0.003 * sc, outwardRadial: true, colCat: COL.bract, baseAO: 0.66, nrm: soft,
          pts: per, hairProb: 0.3, hairLen: 0.008 * sc, sway, stage: 0.26 + ri * 0.04 + idx * 0.01, flutterGain: 0.25
        });
      }
    });
    // Low dome of florets: cream bodies with fine pink tips that lean toward the centre
    const domePts = Math.round(ptsBudget * 0.24);
    const Rd = 0.052 * sc;
    setClosed(true);
    for (let i = 0; i < domePts; i++) {
      const f = Math.sqrt(rng()), a = rng() * Math.PI * 2;      // f: 0 = centre, 1 = rim
      const r = f * Rd;
      const z = (0.044 - f * f * 0.030) * sc;
      const p = fr.pt([Math.cos(a) * r, Math.sin(a) * r, z]);
      const nl = norm3([Math.cos(a) * f * 0.7, Math.sin(a) * f * 0.7, 1]);
      const n = fr.dir(nl);
      const ring = 0.5 + 0.5 * Math.sin(f * 46 + a * 3);           // spiralled floret rows
      const t = 0.28 + (1 - f) * 0.30 + ring * 0.22 + rng() * 0.1;
      pushPt(p, n, COL.fluff, t, 0.78 + ring * 0.2, 1.35 + rng() * 0.4, sway, 0.40 + (1 - f) * 0.08, rng());
      if (rng() < 0.14) {
        const hl = (0.006 + rng() * 0.006) * sc;
        const d = fr.dir([-Math.cos(a) * 0.45, -Math.sin(a) * 0.45, 1]);
        pushHair(p, [p[0] + d[0] * hl, p[1] + d[1] * hl, p[2] + d[2] * hl], COL.fluff, t, 1.0, 0.7, COL.fluff, 1.0, 1.15, 0.25, sway, 0.44, rng(), null, n);
      }
    }
    setClosed(false);
    addHeadBulb(fr, sc, 0.036, 0.03, Math.round(ptsBudget * 0.05), sway);
  }

  function build(K) {
    const { scaleB, addStem, addArchingLeaves } = K;
    const specs = [
      { hx: -0.02, hy: 0.58, hz:  0.02, axis: [ 0.02, 0.66,  0.75], scale: 1.36 },
      { hx:  0.36, hy: 0.40, hz:  0.02, axis: [ 0.52, 0.52,  0.68], scale: 1.24 },
      { hx: -0.37, hy: 0.42, hz:  0.04, axis: [-0.52, 0.52,  0.68], scale: 1.24 },
      { hx: -0.20, hy: 0.44, hz: -0.28, axis: [-0.32, 0.60, -0.73], scale: 1.20 },
      { hx:  0.22, hy: 0.42, hz: -0.26, axis: [ 0.32, 0.60, -0.73], scale: 1.20 }
    ];
    const headPts = Math.round(60000 * scaleB);
    const stemPts = Math.round(5200 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.018, false); });
    addArchingLeaves(10, Math.round(5200 * scaleB), 'lance', -0.04);
  }

  F.parts = { head };
  F.build = build;
  Bloom.flower(F);
})();
