// GARDEN — hydrangea, peonies, tulips, daisies and lavender in one basket.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'garden',
    // Uses parts from: hydrangea, peonies, tulips, daisies, lavender (listed in manifest "uses", so they load first)
    colors: {},
    air: (P) => P.sakura
  };

  function build(K) {
    const hydrangeaHead = Bloom.part('hydrangea', 'head');
    const peonyHead = Bloom.part('peonies', 'head');
    const tulipHead = Bloom.part('tulips', 'head');
    const daisyHead = Bloom.part('daisies', 'head');
    const lavenderBunch = Bloom.part('lavender', 'bunch');
    const { scaleB, addStem, addArchingLeaves, addBabysBreath, WAIST_Y } = K;
    // Garden basket: hydrangea, peonies, tulips, daisies & lavender
    const sp = Math.round(4200 * scaleB);
    const hyd = { hx: 0.02, hy: 0.50, hz: -0.24, axis: [0.02, 0.78, -0.40], scale: 1.0 };
    hyd.scale = 1.22; hydrangeaHead(K, hyd, Math.round(48000 * scaleB), 0); addStem(hyd.hx, hyd.hy, hyd.hz, sp, 0.017, false);
    [
      { hx: -0.22, hy: 0.42, hz: 0.10, axis: [-0.32, 0.60, 0.74], scale: 1.24 },
      { hx:  0.25, hy: 0.36, hz: 0.08, axis: [ 0.38, 0.55, 0.74], scale: 1.18 }
    ].forEach((s, i) => { peonyHead(K, s, Math.round(40000 * scaleB), i); addStem(s.hx, s.hy, s.hz, sp, 0.016, false); });
    [
      { hx:  0.02, hy: 0.64, hz:  0.02, axis: [ 0.02, 0.95, 0.30], scale: 1.0 },
      { hx: -0.40, hy: 0.42, hz: -0.06, axis: [-0.48, 0.84, 0.22], scale: 0.96 },
      { hx:  0.42, hy: 0.50, hz: -0.10, axis: [ 0.44, 0.86, 0.18], scale: 0.96 }
    ].forEach((s, i) => { tulipHead(K, s, Math.round(22000 * scaleB), i); addStem(s.hx, s.hy, s.hz, sp, 0.015, false); });
    [
      { hx:  0.04, hy: 0.28, hz: 0.30, axis: [ 0.05, 0.40, 0.92], scale: 1.24 },
      { hx: -0.44, hy: 0.22, hz: 0.16, axis: [-0.62, 0.36, 0.70], scale: 1.18 },
      { hx:  0.47, hy: 0.20, hz: 0.12, axis: [ 0.64, 0.36, 0.68], scale: 1.18 },
      { hx: -0.06, hy: 0.52, hz: 0.24, axis: [-0.10, 0.60, 0.80], scale: 1.10 }
    ].forEach((s, i) => { daisyHead(K, s, Math.round(14000 * scaleB), i); addStem(s.hx, s.hy, s.hz, Math.round(3000 * scaleB), 0.011, false); });
    lavenderBunch(K, 7, [0.0, WAIST_Y - 0.14, -0.10], Math.round(7000 * scaleB), Math.round(1600 * scaleB), 0.92, 0.72);
    addBabysBreath(Math.round(6000 * scaleB));
    addArchingLeaves(8, Math.round(4600 * scaleB), 'lance', -0.04);

  }

  F.build = build;
  Bloom.flower(F);
})();
