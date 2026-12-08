// ART DECO — stepped corners and a sunburst fan at the top.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U, fan) {
    U.paper(ctx, w, h, C);
    ctx.save();
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2.2;
    const p = 30, s = 44;
    for (const [x, y, dx, dy] of [[p, p, 1, 1], [w - p, p, -1, 1], [p, h - p, 1, -1], [w - p, h - p, -1, -1]]) {
      for (let k = 0; k < 3; k++) {
        const o = k * 10;
        ctx.beginPath();
        ctx.moveTo(x + dx * o, y + dy * (s + 40 - o));
        ctx.lineTo(x + dx * o, y + dy * o);
        ctx.lineTo(x + dx * (s + 40 - o), y + dy * o);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(p + 34, p + 34, w - 2 * (p + 34), h - 2 * (p + 34));
    if (fan) {
      ctx.globalAlpha = 0.9;
      const cx = w / 2, cy = 120;
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
        ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 10, Math.PI, 0); ctx.stroke();
    }
    ctx.restore();
  }
  BoomCards.design({
    id: 'deco',
    layout: { msgY: 285 },
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U, true); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U, false); }
  });
})();
