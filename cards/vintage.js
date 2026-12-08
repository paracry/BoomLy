// VINTAGE STAMP — dotted inner frame, perforated edge and a little wax seal.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U, seal) {
    U.paper(ctx, w, h, C);
    ctx.save();
    ctx.fillStyle = C.accent;
    ctx.globalAlpha = 0.55;
    const step = 22;
    for (let x = 24; x <= w - 24; x += step) { dot(x, 24); dot(x, h - 24); }
    for (let y = 24 + step; y < h - 24; y += step) { dot(24, y); dot(w - 24, y); }
    function dot(x, y) { ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 0.8;
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 54, w - 108, h - 108);
    ctx.setLineDash([]);
    if (seal) {
      ctx.globalAlpha = 1;
      const x = w - 120, y = h - 118;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 34 : 38; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      U.heart(ctx, x, y + 2, 26, C.paper);
    }
    ctx.restore();
  }
  BoomCards.design({
    id: 'vintage',
    layout: { sigX: 0.6 },
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U, true); U.motif(ctx, w / 2, 96, 0.62, C.accent); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U, false); }
  });
})();
