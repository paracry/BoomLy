// CLASSIC — ornate double border with diamond corners and a botanical sprig on top.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U) {
    U.paper(ctx, w, h, C);
    U.frame(ctx, w, h, C, 26, 2.8, 16);
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(35, 35, w - 70, h - 70);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = C.accent;
    for (const [x, y] of [[35, 35], [w - 35, 35], [35, h - 35], [w - 35, h - 35]]) {
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  BoomCards.design({
    id: 'classic',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U); U.motif(ctx, w / 2, 78, 0.74, C.accent); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U); U.motif(ctx, w / 2, 84, 0.62, C.accent); }
  });
})();
