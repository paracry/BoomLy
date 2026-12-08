// RIBBON BAND — a satin band across the top-left corner with a small bow.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U, bow) {
    U.paper(ctx, w, h, C);
    U.frame(ctx, w, h, C, 30, 1.4, 14);
    ctx.save();
    ctx.fillStyle = C.accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 150); ctx.lineTo(150, 0); ctx.lineTo(206, 0); ctx.lineTo(0, 206); ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 160); ctx.lineTo(160, 0); ctx.lineTo(170, 0); ctx.lineTo(0, 170); ctx.closePath();
    ctx.fill();
    if (bow) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.accent;
      const x = 92, y = 92;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + s * 30, y - s * 30, 30, 16, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  BoomCards.design({
    id: 'ribbon',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U, true); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U, false); }
  });
})();
