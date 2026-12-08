// MIXED — signature medley: lily, roses, sunflowers, dahlias and sakura sprigs.
// One flower = one file. See flowers/FLOWER_GUIDE.md before editing.
(() => {
  'use strict';

  const F = {
    id: 'mixed',
    // Uses parts from: lilies, roses, sunflowers, dahlias, sakura (listed in manifest "uses", so they load first)
    colors: {},
    air: (P) => P.sakura
  };

  function build(K) {
    const lilyHead = Bloom.part('lilies', 'head');
    const roseHead = Bloom.part('roses', 'head');
    const sunflowerHead = Bloom.part('sunflowers', 'head');
    const dahliaHead = Bloom.part('dahlias', 'head');
    const sakuraBloom = Bloom.part('sakura', 'bloom');
    const { scaleB, CAT, addStem, addArchingLeaves, addBabysBreath, addCurveTube, norm3, WAIST_Y } = K;
    // Mixed Bouquet (Signature medley of Lilies, Roses, Sunflowers, Dahlias, Sakura)
    const lilies = [
      { hx: -0.02, hy: 0.58, hz: -0.04, axis: [ 0.04, 0.74, 0.66], scale: 1.04 }
    ];
    const roses = [
      { hx:  0.30, hy: 0.46, hz:  0.02, axis: [ 0.40, 0.76, 0.50], scale: 1.04 },
      { hx: -0.28, hy: 0.28, hz:  0.20, axis: [-0.36, 0.72, 0.58], scale: 0.98 }
    ];
    const sunflowers = [
      { hx: -0.42, hy: 0.24, hz: -0.04, axis: [-0.48, 0.28, 0.82], scale: 0.94 },
      { hx:  0.42, hy: 0.22, hz: -0.10, axis: [ 0.50, 0.28, 0.80], scale: 0.94 }
    ];
    const dahlias = [
      { hx: -0.28, hy: 0.50, hz:  0.08, axis: [-0.34, 0.36,  0.87], scale: 1.02 },
      { hx:  0.06, hy: 0.44, hz: -0.26, axis: [ 0.08, 0.40, -0.91], scale: 1.02 }
    ];
    const stemPts = Math.round(4200 * scaleB);
    lilies.forEach((s, i) => { lilyHead(K, s, Math.round(40000 * scaleB), i); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });
    roses.forEach((s, i) => { roseHead(K, s, Math.round(34000 * scaleB), i + 1); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, true); });
    sunflowers.forEach((s, i) => { sunflowerHead(K, s, Math.round(42000 * scaleB), i + 3); addStem(s.hx, s.hy, s.hz, stemPts, 0.018, false); });
    dahlias.forEach((s, i) => { dahliaHead(K, s, Math.round(36000 * scaleB), i + 5); addStem(s.hx, s.hy, s.hz, stemPts, 0.016, false); });

    // Two graceful Sakura accent sprigs arching above the Mixed bouquet
    const sCurve1 = addCurveTube([[0.00, WAIST_Y, -0.02], [-0.14, 0.26, -0.06], [-0.34, 0.62, -0.10], [-0.52, 0.72, -0.06]], Math.round(5200 * scaleB), 0.014, 0.006, CAT.bark, false);
    const sCurve2 = addCurveTube([[0.02, WAIST_Y, -0.02], [0.16, 0.28, -0.08], [0.36, 0.60, -0.10], [0.54, 0.68, -0.06]], Math.round(5200 * scaleB), 0.014, 0.006, CAT.bark, false);
    [0.56, 0.76, 0.94].forEach((t, idx) => {
      sakuraBloom(K, sCurve1.evalCubic(t), norm3([-0.35, 0.55, 0.75]), 0.96, Math.round(10500 * scaleB), idx);
      sakuraBloom(K, sCurve2.evalCubic(t), norm3([0.35, 0.55, 0.75]), 0.96, Math.round(10500 * scaleB), idx + 3);
    });
    addBabysBreath(Math.round(7500 * scaleB));
    addArchingLeaves(9, Math.round(4800 * scaleB), 'lance', -0.04);
  }

  F.build = build;
  Bloom.flower(F);
})();
