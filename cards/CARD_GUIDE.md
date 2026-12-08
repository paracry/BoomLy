# Card Guide

A card = a **design** (one file in this folder, draws the decoration) + a **colour** (a line in
`manifest.js`). Every design works with every colour. The app draws the text on top: message,
recipient name with heart, "— from", and the note on the back.

## Add a design
1. Copy `_template.js` to `cards/<id>.js` and set `id: '<id>'`.
2. Draw in `front(ctx, w, h, C, U)` and `back(...)`. Canvas is 1024 × 680.
3. Add one line at the END of `CARD_DESIGNS` in `manifest.js`.

Keep the middle clear for text: message around y 200–340, name around y 450–520,
signature bottom-right. Move them with `layout: { msgY, nameY, sigX }` if needed.

## Add a colour
Add one line at the END of `CARD_COLORS`. Set `light: true` for light papers (darker ink,
slightly dimmed in 3D so the text stays readable).

## Helpers (`U`)
`U.paper` background + grain · `U.frame` rounded border · `U.leaf` · `U.heart` · `U.star` ·
`U.motif` botanical sprig · `U.rng(seed)` seeded random.

Never reorder or remove lines in `manifest.js`: links store designs and colours by position.
