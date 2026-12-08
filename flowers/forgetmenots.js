// FORGET-ME-NOTS — clouds of tiny five-petal flowers with yellow eyes on fine stems.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'forgetmenots',
    pointScale: 1.15,
    colors: {
      petal: (P) => P.sakura
    },
    air: (P) => P.sakura
  };

  // One tiny flower (about 1 cm across)
  function floret(K, center, axis, sc, pts, fi) {
    const COL = F.cat;
    const { rng, pushPtFixed, sampleSurface, headSway, makeFrame } = K;
    const fr = makeFrame(center, axis);
    const sway = headSway(center[1]);
    const ph = K.nextOrganPhase();
    const per = Math.max(8, Math.floor((pts * 0.80) / 5));
    for (let p = 0; p < 5; p++) {
      const az = (p / 5) * Math.PI * 2 + fi;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.3 + (fi % 9) * 0.02, ao: 0.8, flutter: 0.25, phase: ph, rimFrac: 0.15,
        f: (u, v) => {
          const r = (0.002 + u * 0.013) * sc * (1 - 0.25 * v * v * u * u);
          const th = az + v * 0.62 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.97, 0.15 + 0.85 * u))), 0.4);
          return [r * Math.cos(th), r * Math.sin(th), u * 0.0015 * sc];
        },
        ramp: (u) => 0.22 + u * 0.40
      }, per);
    }
    // yellow ring + white star in the middle
    const eye = Math.max(4, Math.round(pts * 0.2));
    for (let i = 0; i < eye; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.0042 * sc;
      pushPtFixed(fr.pt([Math.cos(a) * r, Math.sin(a) * r, 0.0012 * sc]), fr.dir([0, 0, 1]),
        r < 0.0016 * sc ? [1.0, 0.88, 0.25] : [1.0, 0.98, 0.92], 1.3, sway, 0.42, rng());
    }
  }

  function cluster(K, top, dir, nFl, flPts, ci) {
    const { rng, norm3 } = K;
    // coiled spray: florets spiral down from the tip, opening outward
    for (let i = 0; i < nFl; i++) {
      const f = i / nFl;
      const a = i * 2.39996323 + ci;
      const rad = 0.014 + Math.sqrt(f) * 0.062;
      const drop = f * 0.04;
      const c = [top[0] + Math.cos(a) * rad + dir[0] * 0.01, top[1] - drop + dir[1] * 0.01, top[2] + Math.sin(a) * rad + dir[2] * 0.01];
      const ax = norm3([Math.cos(a) * 0.7 + dir[0], 0.6 + dir[1] * 0.4, Math.sin(a) * 0.7 + dir[2] + 0.4]);
      floret(K, c, ax, 0.9 + rng() * 0.25, flPts, ci * 30 + i);
    }
  }

  function build(K) {
    const { rng, scaleB, addStem, addArchingLeaves } = K;
    const count = 22;
    const flPts = Math.round(320 * scaleB);
    for (let i = 0; i < count; i++) {
      const th = i * 2.39996323 + 0.3;
      const tilt = 0.08 + 0.95 * Math.sqrt((i + 0.5) / count);
      const d = [Math.sin(tilt) * Math.cos(th), Math.cos(tilt), Math.sin(tilt) * Math.sin(th)];
      const R = 0.46 + rng() * 0.06;
      const top = [d[0] * R, 0.20 + d[1] * 0.50, d[2] * R * 0.85];
      addStem(top[0], top[1], top[2], Math.round(1600 * scaleB), 0.006, false);
      cluster(K, top, d, 34, flPts, i);
    }
    addArchingLeaves(7, Math.round(4200 * scaleB), 'lance', -0.05);
  }

  F.parts = { floret, cluster };
  F.build = build;
  Bloom.flower(F);
})();
