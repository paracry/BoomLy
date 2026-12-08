// STARRY NIGHT — scattered stars and a crescent moon.
(() => {
  'use strict';
  function deco(ctx, w, h, C, U, seed) {
    U.paper(ctx, w, h, C);
    const r = U.rng(seed);
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const x = 40 + r() * (w - 80), y = 30 + r() * (h - 60);
      if (x > 160 && x < w - 160 && y > 170 && y < h - 120) continue; // keep the text area clear
      ctx.globalAlpha = 0.35 + r() * 0.6;
      U.star(ctx, x, y, 3 + r() * 7, C.accent);
    }
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = C.accent;
    ctx.beginPath(); ctx.arc(w - 120, 100, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.paper;   // bite out of the moon = crescent
    ctx.beginPath(); ctx.arc(w - 104, 90, 30, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  BoomCards.design({
    id: 'starry',
    front(ctx, w, h, C, U) { deco(ctx, w, h, C, U, 31); },
    back(ctx, w, h, C, U) { deco(ctx, w, h, C, U, 57); }
  });
})();
