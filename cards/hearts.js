// LITTLE HEARTS — a border made of tiny hearts.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U) {
    U.paper(ctx, w, h, C);
    ctx.save();
    ctx.globalAlpha = 0.85;
    const step = 46;
    for (let x = 46; x <= w - 46; x += step) { U.heart(ctx, x, 40, 15, C.accent); U.heart(ctx, x, h - 40, 15, C.accent); }
    for (let y = 40 + step; y < h - 40; y += step) { U.heart(ctx, 40, y, 15, C.accent); U.heart(ctx, w - 40, y, 15, C.accent); }
    ctx.restore();
  }
  BoomCards.design({
    id: 'hearts',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U); }
  });
})();
