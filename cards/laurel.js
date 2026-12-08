// LAUREL — a leafy laurel wreath arching over the message.
(() => {
  'use strict';
  function wreath(ctx, w, h, C, U, cy, r, span) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const a = -Math.PI / 2 + side * (0.12 + (i / 30) * span);
        const x = w / 2 + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      for (let i = 1; i <= 9; i++) {
        const a = -Math.PI / 2 + side * (0.12 + (i / 10) * span);
        const x = w / 2 + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
        const t = a + side * Math.PI / 2;
        U.leaf(ctx, x, y, 22, t - side * 0.5, C.accent);
        U.leaf(ctx, x, y, 22, t + side * 0.5 + Math.PI, C.accent);
      }
      ctx.restore();
    }
  }
  function deco(ctx, w, h, C, U) {
    U.paper(ctx, w, h, C);
    U.frame(ctx, w, h, C, 28, 1.6, 12);
  }
  BoomCards.design({
    id: 'laurel',
    layout: { msgY: 290 },
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U); wreath(ctx, w, h, C, U, 330, 300, 1.25); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U); wreath(ctx, w, h, C, U, 370, 330, 1.05); }
  });
})();
