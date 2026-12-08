// WATERCOLOUR — soft painted washes in the corners and a brushed underline.
(() => {
  'use strict';
  function wash(ctx, x, y, r, color, seed, U) {
    const rr = U.rng(seed);
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.035 + rr() * 0.05;
      ctx.beginPath();
      ctx.ellipse(x + (rr() - 0.5) * r, y + (rr() - 0.5) * r * 0.8, r * (0.3 + rr() * 0.5), r * (0.2 + rr() * 0.4), rr() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function deco(ctx, w, h, C, U, back) {
    U.paper(ctx, w, h, C);
    wash(ctx, 90, 80, 230, C.accent, back ? 3 : 1, U);
    wash(ctx, w - 90, h - 80, 230, C.accent, back ? 4 : 2, U);
    if (!back) {
      ctx.save();
      ctx.strokeStyle = C.accent;
      ctx.globalAlpha = 0.5;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.lineWidth = 6 - k * 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.3, 548 + k * 3);
        ctx.quadraticCurveTo(w * 0.5, 538 + k * 2, w * 0.7, 550 + k);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  BoomCards.design({
    id: 'watercolor',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U, false); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U, true); }
  });
})();
