// MINIMAL — lots of space, one hairline frame and a tiny heart.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U) {
    U.paper(ctx, w, h, C);
    ctx.save();
    ctx.strokeStyle = C.accent;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.restore();
  }
  BoomCards.design({
    id: 'minimal',
    layout: { msgY: 260, nameY: 480 },
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U); U.heart(ctx, w / 2, 96, 22, C.accent); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U); }
  });
})();
