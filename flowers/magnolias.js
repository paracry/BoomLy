// MAGNOLIAS — big waxy goblet blooms and silky buds on bare dark branches.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'magnolias',
    colors: {
      petal: (P) => ({ base: mix3(P.lily.base, P.lily.mid, 0.7), mid: mix3(P.sakura.mid, P.lily.mid, 0.3), tip: mix3(P.sakura.tip, [1, 1, 1], 0.55) })
    },
    air: (P) => ({ base: P.sakura.mid, mid: mix3(P.sakura.mid, [1, 1, 1], 0.45), tip: [1, 0.97, 0.97] })
  };

  // One goblet bloom: 3 outer tepals open wider, 6 inner ones stay cupped
  function bloom(K, center, axis, sc, ptsBudget, bi) {
    const COL = F.cat;
    const { rng, sampleSurface, pushPtFixed, headSway, makeFrame, clamp, lerp } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    const N = 18;
    const tepals = [];
    for (let i = 0; i < 9; i++) {
      const outer = i < 3, mid = i >= 3 && i < 6;
      tepals.push({
        az: (i % 3) * (Math.PI * 2 / 3) + (outer ? 0 : mid ? Math.PI / 3 : Math.PI / 6) + bi * 0.9,
        phi0: outer ? 0.46 : mid ? 0.26 : 0.14,
        a1: outer ? 0.62 : mid ? 0.30 : 0.10,
        L: outer ? 0.160 : mid ? 0.150 : 0.126,
        half: outer ? 0.80 : 0.86,
        share: outer ? 0.12 : 0.106
      });
    }
    tepals.forEach((T) => {
      const R = new Float32Array(N + 1), Z = new Float32Array(N + 1);
      let r = 0.010, z = 0;
      for (let i = 0; i <= N; i++) {
        R[i] = r; Z[i] = z;
        const u = i / N;
        const ph = T.phi0 + T.a1 * u * u;
        r += Math.sin(ph) * (T.L / N);
        z += Math.cos(ph) * (T.L / N);
      }
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.28 + (bi % 6) * 0.02, orient: 'radial', ao: 0.78, flutter: 0.4, rimFrac: 0.22,
          // waxy goblet lit from the side and below: normals bent toward the bloom's face
          nrm: (n, q, u) => {
            const rr = Math.hypot(q[0], q[1]) || 1;
            return [n[0] * 0.5 + (q[0] / rr) * 0.25, n[1] * 0.5 + (q[1] / rr) * 0.25, n[2] * 0.5 + 0.55 - u * 0.1];
          },
          mul: (u, v) => 0.95 + 0.05 * Math.cos(v * Math.PI * 5),
        f: (u, v) => {
          const uc = clamp(u, 0, 1);
          const fi = uc * N, i0 = Math.min(N - 1, Math.floor(fi)), t = fi - i0;
          const we = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * uc))), 0.5);
          const th = T.az + v * T.half * we;
          const rr = lerp(R[i0], R[i0 + 1], t) * (1 - 0.12 * v * v * uc * uc);
          return [rr * sc * Math.cos(th), rr * sc * Math.sin(th), lerp(Z[i0], Z[i0 + 1], t) * sc];
        },
        ramp: (u) => 0.04 + Math.pow(u, 1.15) * 0.94
      }, Math.floor(ptsBudget * T.share));
    });
    // Green-yellow cone with pink-cream stamens at its base
    for (let i = 0; i < Math.round(ptsBudget * 0.06); i++) {
      const h = rng(), a = rng() * Math.PI * 2;
      const stam = h < 0.35;
      const r = (stam ? 0.008 + rng() * 0.005 : 0.010 * (1 - h)) * sc;
      const z = (stam ? 0.014 + h * 0.03 : 0.02 + h * 0.05) * sc;
      pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, z]), fr.dir([Math.cos(a), Math.sin(a), 0.6]),
        stam ? [0.96, 0.78, 0.70] : [0.72, 0.80, 0.36], 1.5, sway, 0.46, rng());
    }
  }

  // Silky grey-green pointed bud
  function bud(K, center, axis, sc, pts) {
    const { rng, setClosed, pushPtFixed, pushHairFixed, headSway, makeFrame, norm3 } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    setClosed(true);
    for (let i = 0; i < pts; i++) {
      const u = rng(), a = rng() * Math.PI * 2;
      const r = Math.sin(Math.pow(u, 0.7) * Math.PI) * 0.024 * sc * (1 - u * 0.3);
      const p = fr.pt([Math.cos(a) * r, Math.sin(a) * r, u * 0.075 * sc]);
      const n = fr.dir(norm3([Math.cos(a), Math.sin(a), 0.4 - u * 0.4]));
      const col = [0.56 + u * 0.12, 0.56 + u * 0.08, 0.46 + u * 0.1];
      pushPtFixed(p, n, col, 1.5, sway, 0.3, rng());
      if (rng() < 0.08) {
        const hl = 0.006 * sc;
        pushHairFixed(p, [p[0] + n[0] * hl, p[1] + n[1] * hl, p[2] + n[2] * hl], col, 0.5, [0.9, 0.9, 0.85], 0.06, sway, 0.3, rng());
      }
    }
    setClosed(false);
  }

  function build(K) {
    const { scaleB, CAT, addCurveTube, addArchingLeaves, mix3, norm3, WAIST_Y } = K;
    const branches = [
      { ctrl: [[0.00, WAIST_Y, 0.00], [-0.06, 0.12, 0.04], [-0.24, 0.48, 0.10], [-0.44, 0.66, 0.14]], bot: [0.12, -0.84, -0.04] },
      { ctrl: [[0.02, WAIST_Y, -0.02], [0.08, 0.14, -0.02], [0.26, 0.50, 0.02], [0.46, 0.62, 0.08]], bot: [-0.12, -0.84, 0.04] },
      { ctrl: [[-0.01, WAIST_Y, -0.02], [-0.02, 0.24, -0.08], [0.02, 0.56, -0.12], [0.06, 0.74, -0.04]], bot: [0.02, -0.84, 0.06] },
      { ctrl: [[0.00, WAIST_Y, 0.02], [0.04, 0.02, 0.14], [-0.02, 0.20, 0.26], [0.06, 0.32, 0.30]], bot: [-0.02, -0.84, -0.06] }
    ];
    const blooms = [], buds = [];
    branches.forEach((br, bi) => {
      addCurveTube([br.bot, mix3(br.bot, br.ctrl[0], 0.36), mix3(br.bot, br.ctrl[0], 0.72), br.ctrl[0]], Math.round(2600 * scaleB), 0.020, 0.019, CAT.bark, false);
      const c = addCurveTube(br.ctrl, Math.round(7600 * scaleB), 0.019, 0.007, CAT.bark, true);
      const tip = c.evalCubic(1.0), tan = c.evalTan(1.0);
      blooms.push({ p: tip, axis: norm3([tan[0] * 0.6 + tip[0] * 0.3, 0.8, tan[2] * 0.6 + (tip[2] >= -0.05 ? 0.45 : -0.45)]), sc: 1.32 });
      const mid = c.evalCubic(0.62);
      if (bi !== 3) blooms.push({ p: mid, axis: norm3([mid[0] * 1.5, 0.55, mid[2] >= -0.05 ? 0.75 : -0.75]), sc: 1.14 });
      const b2 = c.evalCubic(0.82);
      buds.push({ p: b2, axis: norm3([b2[0] * 1.4 + 0.1, 0.9, 0.2]) });
    });
    const bloomPts = Math.round(36000 * scaleB);
    blooms.forEach((b, i) => bloom(K, b.p, b.axis, b.sc, bloomPts, i));
    buds.forEach((b) => bud(K, b.p, b.axis, 1.0, Math.round(2600 * scaleB)));
    addArchingLeaves(4, Math.round(4200 * scaleB), 'lance', -0.08);
  }

  F.parts = { bloom, bud };
  F.build = build;
  Bloom.flower(F);
})();
