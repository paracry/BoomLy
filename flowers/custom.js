// MAKE YOUR OWN — arranges up to 4 chosen flowers into one bouquet.
// The chosen flower ids arrive as K.mix. Any flower whose file has `mix: { scale, pts }`
// can be chosen (see FLOWER_GUIDE.md, "Make your own").
(() => {
  'use strict';

  const F = {
    id: 'custom',
    colors: {},
    air: (P) => P.sakura
  };

  // 9 places: big front heads first, then sides, back and low fillers
  const SPOTS = [
    { hx: -0.02, hy: 0.60, hz:  0.02, axis: [ 0.02, 0.60,  0.80], k: 1.06 },
    { hx:  0.32, hy: 0.46, hz:  0.06, axis: [ 0.48, 0.48,  0.73], k: 1.00 },
    { hx: -0.33, hy: 0.48, hz:  0.08, axis: [-0.48, 0.48,  0.73], k: 1.00 },
    { hx: -0.26, hy: 0.40, hz: -0.28, axis: [-0.40, 0.52, -0.75], k: 0.96 },
    { hx:  0.28, hy: 0.40, hz: -0.26, axis: [ 0.40, 0.52, -0.75], k: 0.96 },
    { hx:  0.02, hy: 0.30, hz:  0.30, axis: [ 0.04, 0.36,  0.93], k: 0.92 },
    { hx:  0.52, hy: 0.28, hz: -0.08, axis: [ 0.80, 0.40,  0.44], k: 0.92 },
    { hx: -0.52, hy: 0.30, hz: -0.06, axis: [-0.80, 0.40,  0.44], k: 0.92 },
    { hx:  0.02, hy: 0.70, hz: -0.20, axis: [ 0.02, 0.80, -0.60], k: 0.94 }
  ];

  function build(K) {
    const { scaleB, addStem, addArchingLeaves, addBabysBreath } = K;
    const ids = K.mix.filter((id) => Bloom.flowers[id] && Bloom.flowers[id].mix && Bloom.flowers[id].parts.head);
    if (!ids.length) ids.push('roses');
    // keep the total near the usual budget whatever the mix (some heads are much denser than others)
    let sum = 0;
    SPOTS.forEach((s, i) => { sum += Bloom.flowers[ids[i % ids.length]].mix.pts; });
    const share = Math.min(1.1, 300000 / sum);
    SPOTS.forEach((s, i) => {
      const def = Bloom.flowers[ids[i % ids.length]];
      const m = def.mix;
      const spec = { hx: s.hx, hy: s.hy, hz: s.hz, axis: s.axis, scale: m.scale * s.k * 1.06 };
      def.parts.head(K, spec, Math.round(m.pts * share * scaleB), i);
      addStem(s.hx, s.hy, s.hz, Math.round(4200 * scaleB), 0.014, !!m.thorny);
    });
    addBabysBreath(Math.round(6000 * scaleB));
    addArchingLeaves(9, Math.round(4400 * scaleB), 'lance', -0.04);
  }

  F.build = build;
  Bloom.flower(F);
})();
