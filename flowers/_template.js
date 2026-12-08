// TEMPLATE — copy this file to flowers/<your-id>.js, rename the id, then shape it.
// It builds a simple 6-petal flower so you can see the whole pattern working.
// Read flowers/FLOWER_GUIDE.md first. Test with:  node tools/check-flower.js <your-id>
(() => {
  'use strict';

  const F = {
    id: 'template',            // must match the file name and the manifest line
    pointScale: 1,             // tune so the bouquet lands near 750k points (the check tool suggests a value)
    colors: {                  // up to 8 colour slots; each returns a ramp from the current palette P
      petal: (P) => P.sakura,
      center: (P, pal) => ({ lo: [0.55, 0.30, 0.04], hi: pal.stamen })
    },
    air: (P) => P.sakura       // colour of the petals drifting around the bouquet
  };

  // One flower head. `S` = { hx, hy, hz, axis, scale } (see "Head specs" in the guide).
  function head(K, S, ptsBudget, idx) {
    const COL = F.cat;         // colour slot ids, filled in when the file registers
    const { rng, sampleSurface, pushPt, addHeadBulb, headSway, makeFrame } = K;
    const fr = makeFrame([S.hx, S.hy, S.hz], S.axis);  // local space: +z = where the flower faces
    const sc = S.scale;
    const sway = headSway(S.hy);

    // Petals: 6 broad petals around the centre
    const per = Math.floor((ptsBudget * 0.82) / 6);
    for (let p = 0; p < 6; p++) {
      const az = (p / 6) * Math.PI * 2 + idx * 0.5;
      sampleSurface({
        fr, cat: COL.petal, sway, stage: 0.28, ao: 0.45, flutter: 0.8,
        // u = base -> tip (0..1), v = edge -> edge (-1..1); return a local [x, y, z]
        f: (u, v) => {
          const r = (0.012 + u * 0.14) * sc;
          const th = az + v * 0.42 * Math.sin(Math.PI * Math.min(0.97, 0.15 + 0.85 * u));
          const z = (Math.sin(u * Math.PI * 0.8) * 0.03 - u * u * 0.02) * sc;
          return [r * Math.cos(th), r * Math.sin(th), z];
        },
        ramp: (u) => 0.1 + u * 0.85
      }, per);
    }

    // Centre: a small dome of points
    const cPts = Math.round(ptsBudget * 0.12);
    for (let i = 0; i < cPts; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.024 * sc;
      const z = (0.018 - (r / sc) * 0.3) * sc;
      pushPt(fr.pt([Math.cos(a) * r, Math.sin(a) * r, z]), fr.dir([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 1]),
        COL.center, rng(), 1.0, 1.6, sway, 0.45, rng());
    }

    // Green bulb behind the head so the back never looks hollow
    addHeadBulb(fr, sc, 0.022, 0.02, Math.round(ptsBudget * 0.06), sway);
  }

  // The whole bouquet: heads + stems + leaves. The ribbon, bow, threads and dust are added for you.
  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    const specs = [
      { hx: -0.02, hy: 0.56, hz:  0.00, axis: [ 0.02, 0.52,  0.85], scale: 1.30 },
      { hx:  0.34, hy: 0.40, hz:  0.04, axis: [ 0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.35, hy: 0.42, hz:  0.08, axis: [-0.48, 0.42,  0.77], scale: 1.20 },
      { hx: -0.26, hy: 0.36, hz: -0.28, axis: [-0.40, 0.48, -0.78], scale: 1.16 },
      { hx:  0.28, hy: 0.36, hz: -0.26, axis: [ 0.40, 0.48, -0.78], scale: 1.16 },
      { hx: -0.32, hy: 0.16, hz:  0.20, axis: [-0.46, 0.34,  0.82], scale: 1.10 }
    ];
    const headPts = Math.round(50000 * scaleB);
    const stemPts = Math.round(4800 * scaleB);
    specs.forEach((s, i) => { head(K, s, headPts, i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });
    addBabysBreath(Math.round(7000 * scaleB));
    addArchingLeaves(9, Math.round(4800 * scaleB), 'lance', -0.05);
  }

  F.parts = { head };          // lets presets (like Mixed) reuse this flower's head
  F.build = build;
  Bloom.flower(F);
})();
