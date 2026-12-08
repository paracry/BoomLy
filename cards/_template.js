// TEMPLATE — copy to cards/<id>.js, change the id, draw your decoration, add a line to cards/manifest.js.
// The app draws the text (message, name, signature, back note) on top of what you draw here.
//
//   front(ctx, w, h, C, U) / back(ctx, w, h, C, U)
//     ctx   2D canvas context, coordinates 0..w x 0..h (w = 1024, h = 680)
//     C     the chosen colour set from manifest.js (C.paper, C.accent, C.ink, ...)
//     U     helpers: U.paper(ctx,w,h,C) background with grain, U.frame(ctx,w,h,C,pad,width,radius),
//           U.leaf(ctx,x,y,size,angle,color), U.heart(ctx,x,y,size,color), U.star(ctx,x,y,r,color),
//           U.motif(ctx,x,y,scale,color) small botanical sprig, U.rng(seed) seeded random
//   Optional layout: { msgY, nameY } to move the text (defaults 270 / 490 on the front).
(() => {
  'use strict';
  BoomCards.design({
    id: 'template',
    front(ctx, w, h, C, U) {
      U.paper(ctx, w, h, C);
      U.frame(ctx, w, h, C, 30, 2.5, 16);
    },
    back(ctx, w, h, C, U) {
      U.paper(ctx, w, h, C);
      U.frame(ctx, w, h, C, 30, 2.5, 16);
    }
  });
})();
