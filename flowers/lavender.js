// LAVENDER — slim spikes of whorled florets in a loose bunch.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'lavender',
    colors: {
      petal: (P) => Bloom.ramp.mix(P.rose, P.sakura, 0.4)
    },
    air: (P) => Bloom.ramp.mix(P.rose, P.sakura, 0.4)
  };

  // LAVENDER: slim spike of whorled florets on a thin stem
  function spike(K, base, dir, sc, ptsBudget, li) {
    const COL = F.cat;
    const { rng, CAT, nextOrganPhase, pushPt, headSway, makeFrame, clamp, norm3 } = K;
    const fr = makeFrame(base, dir);
    const sway = headSway(base[1]);
    const len = 0.25 * sc;
    const whorls = 15;
    const ph = nextOrganPhase();
    const stalk = Math.round(ptsBudget * 0.06);
    for (let i = 0; i < stalk; i++) {
      const u = rng(), ang = rng() * Math.PI * 2;
      pushPt(fr.pt([Math.cos(ang) * 0.003, Math.sin(ang) * 0.003, u * len]), fr.dir([Math.cos(ang), Math.sin(ang), 0]),
        CAT.stem, 0.6, 1.0, 1.3, sway, 0.3, rng(), u * 0.3, ph);
    }
    let flTotal = 0;
    const plan = [];
    for (let w = 0; w < whorls; w++) {
      const f = w / (whorls - 1);
      const n = f > 0.75 ? 4 : (f > 0.4 ? 5 : 6);
      plan.push({ f, n });
      flTotal += n;
    }
    const perFl = Math.max(10, Math.floor((ptsBudget * 0.94) / flTotal));
    plan.forEach(({ f, n }, w) => {
      const z = (0.03 + Math.pow(f, 0.85) * 0.97) * len;
      const wr = (0.0145 * (1 - f * 0.5)) * sc;
      const blob = 0.0068 * sc * (1 - f * 0.35);
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + w * 0.7 + li;
        const cx = Math.cos(ang) * wr, cy = Math.sin(ang) * wr;
        for (let j = 0; j < perFl; j++) {
          const a2 = rng() * Math.PI * 2, cz = rng() * 2 - 1;
          const sr = Math.sqrt(1 - cz * cz), rr = Math.cbrt(rng()) * blob;
          const off = [Math.cos(a2) * sr * rr, Math.sin(a2) * sr * rr, cz * rr * 1.3];
          const outward = (off[0] * cx + off[1] * cy) / (wr * blob + 1e-6);
          const nrm = norm3([cx + off[0] * 2, cy + off[1] * 2, 0.35 + off[2]]);
          pushPt(fr.pt([cx + off[0], cy + off[1], z + off[2]]), fr.dir(nrm), COL.petal,
            clamp(0.22 + outward * 0.40 + rng() * 0.22), 0.92 + rng() * 0.12, 1.45 + rng() * 0.4,
            sway, 0.3 + f * 0.1, rng(), 0.25 + f * 0.5, ph);
        }
      }
    });
  }

  function bunch(K, count, origin, budget, stemPts, scBase, spread) {
    const { rng, addStem, norm3 } = K;
    for (let i = 0; i < count; i++) {
      const th = i * 2.39996323 + 0.4;
      const tilt = 0.10 + spread * Math.sqrt((i + 0.5) / count);
      const d = [Math.sin(tilt) * Math.cos(th), Math.cos(tilt), Math.sin(tilt) * Math.sin(th)];
      const L = 0.78 + rng() * 0.14;
      const head = [origin[0] + d[0] * L, origin[1] + d[1] * L, origin[2] + d[2] * L];
      addStem(head[0], head[1], head[2], stemPts, 0.0065, false);
      spike(K, head, norm3([d[0] * 1.2, d[1], d[2] * 1.2]), scBase * (0.9 + rng() * 0.2), budget, i);
    }
  }

  function build(K) {
    const { scaleB, addArchingLeaves, WAIST_Y } = K;
    bunch(K, 24, [0.0, WAIST_Y - 0.14, 0.0], Math.round(9000 * scaleB), Math.round(1900 * scaleB), 1.0, 0.62);
    addArchingLeaves(6, Math.round(3600 * scaleB), 'lance', -0.06);

  }

  F.parts = { spike, bunch };
  F.build = build;
  Bloom.flower(F);
})();
