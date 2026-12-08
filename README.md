# BoomLy

Make a 3D bouquet, wrap it, write a card, and send it as a surprise link. The person who opens
the link sees a gift box that unwraps into exactly the bouquet you made.

- 30 bouquets, 12 flower colours
- 21 wrapping papers with ribbon and trim colours
- 10 card designs × 10 card colours, editable message and a secret note on the back
- Links look like `…/BoomLy/surprise/#…` and never reveal what's inside
- Everything is packed into the link — no accounts, no server, nothing uploaded
- Card message ideas, including Diwali, Raksha Bandhan, Valentine's and Mother's Day
- Save the bouquet as a photo; designed for phones

## Run it
Static site: put the folder on GitHub Pages (repo `BoomLy`) and open it. For local testing,
serve the folder instead of double-clicking `index.html`:

```
python -m http.server 8000
```

then open `http://localhost:8000`.

## Make changes
- Flowers: one file each in `flowers/` — see `flowers/FLOWER_GUIDE.md`, test with
  `node tools/check-flower.js <id>` or `--all`.
- Cards: one file per design in `cards/` — see `cards/CARD_GUIDE.md`.
- Wraps and colours: `js/data/wraps.js`. Card message ideas: `js/data/occasions.js`.
- Wording and settings: `js/config.js`.
- After editing `index.html`, run `node tools/make-surprise.js`.
- New flower picture: `python tools/thumbs/make_thumbs.py <id>`.

`PROJECT_MAP.md` explains what every file does.
