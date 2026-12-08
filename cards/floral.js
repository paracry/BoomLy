// FLORAL CORNERS — leafy vines curling in from each corner.
(() => {
  'use strict';
  function corner(ctx, x, y, sx, sy, C, U) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 150);
    ctx.bezierCurveTo(0, 60, 40, 10, 150, 0);
    ctx.stroke();
    const leaves = [[8, 118, -1.2], [22, 76, -0.9], [52, 38, -0.5], [96, 12, -0.2], [30, 104, 0.4], [70, 30, 0.9]];
    for (const [lx, ly, a] of leaves) U.leaf(ctx, lx, ly, 26, a, C.accent);
    ctx.fillStyle = C.accent;
    for (const [bx, by] of [[150, 0], [0, 150], [118, 2]]) { ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function deco(ctx, w, h, C, U) {
    U.paper(ctx, w, h, C);
    corner(ctx, 34, 34, 1, 1, C, U);
    corner(ctx, w - 34, 34, -1, 1, C, U);
    corner(ctx, 34, h - 34, 1, -1, C, U);
    corner(ctx, w - 34, h - 34, -1, -1, C, U);
  }
  BoomCards.design({
    id: 'floral',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U); }
  });
})();
