# Flower Guide (for people and AI assistants)

This folder holds every bouquet. **One flower = one file.** A flower file only describes shape and
colour; the app takes care of loading, colours, animation, the ribbon, the card and sharing.

> **Giving this to an AI?** Attach `FLOWER_GUIDE.md`, `_template.js`, `manifest.js` and one existing
> flower that looks similar to what you want (e.g. `tulips.js`). Then use the prompt at the bottom.

---

## 1. Adding a new flower (3 steps)

1. Copy `_template.js` to `flowers/<id>.js` (lowercase id, letters only, e.g. `daffodils`).
2. In the new file set `id: '<id>'` and shape the flower.
3. Add **one line at the end** of `flowers/manifest.js`:

```js
{ id: 'daffodils', name: 'Daffodils', icon: '\uD83C\uDF3C', palette: 'gold', seed: 20291594 },
```

Check it: `node tools/check-flower.js daffodils` → must print `OK` (or only warnings).

### Manifest fields

| Field | Meaning |
|---|---|
| `id` | File name and the id stored in share links. **Never rename or reorder existing lines.** |
| `name`, `icon` | What the picker shows (icon = one emoji). |
| `palette` | Starting colour, an id from `js/data/palettes.js` (pick the flower's real-life colour). |
| `mixPalette` | Optional. Colour used when this flower appears inside a "natural" preset (Mixed/Garden). |
| `seed` | Any whole number; keeps shared links identical. Use the last seed + 1013. |
| `natural` | `true` only for presets made of other flowers (shows the "Natural" colour option). |
| `uses` | Other flower ids this file reuses parts from (they load first). |

Palette ids: `gold, pink, red, berry, purple, ivory, blue, peach, coral, aqua, sunset, silver`.

---

## 2. Hard rules (the check tool enforces these)

- Wrap the whole file in `(() => { 'use strict'; ... })();` and end with `Bloom.flower(F);`.
- Random numbers **only** from `K.rng()`. Never `Math.random()`, never time — a link must rebuild the
  exact same bouquet on every phone.
- No `document`, `window`, `fetch`, timers or anything outside the kit. The file also runs in a
  background worker where those do not exist.
- Do not edit files outside `flowers/` to add a flower. If you need a new building block, say so
  instead of changing the engine.
- At most **8** colour slots per flower.
- Stay inside the space in section 4 and land near **750,000 points** total.

---

## 3. File structure

```js
(() => {
  'use strict';

  const F = {
    id: 'poppies',
    pointScale: 1,                       // optional: multiply all budgets (tool suggests a value)
    colors: {                            // colour slots -> ramps from the current palette
      petal: (P) => P.rose,
      center: (P, pal) => ({ lo: [0.1, 0.05, 0.05], hi: pal.stamen })
    },
    air: (P) => P.rose                   // drifting petals' colour (optional)
  };

  function head(K, S, ptsBudget, idx) {  // one flower head
    const COL = F.cat;                   // COL.petal, COL.center -> colour slot ids
    const { rng, sampleSurface, makeFrame, headSway } = K;
    ...
  }

  function build(K) {                    // whole bouquet: heads + stems + leaves
    const { scaleB, addStem, addArchingLeaves } = K;
    ...
  }

  F.parts = { head };                    // optional: lets presets reuse your head
  F.build = build;
  Bloom.flower(F);
})();
```

The app builds the wrapping paper and ribbon bundle **before** your flower (so the bottom of the bouquet appears first)
and adds the connecting threads and sparkle dust after `build()`.

**How a flower appears on screen:** the bouquet is shown in pieces: the ribbon bundle first, then
each flower with its stem, one after another. A piece ends automatically after `addStem`,
`addCurveTube`, `addArchingLeaves` and `addBabysBreath`. If your flower builds many things in a loop
without calling those, call `K.flush()` after each finished part (for example after each head and its
stem). `K.flush()` is optional but makes the bouquet build up more smoothly. The check tool reports
how many pieces your flower makes (aim for 6 or more).

---

## 4. Space, camera and layout

- Units are scene units. **y is up**, the camera looks at the bouquet from **+z** (front).
- `WAIST_Y = -0.34` is where the ribbon ties the stems. Stems run from about y -0.84 up to each head.
- Put flower heads roughly in **x -0.55..0.55, y 0.15..0.75, z -0.40..0.35**.
- The card hangs in front at about **x 0.07, y -0.05, z 0.46**: keep front heads above y ≈ 0.15 so it
  does not hide them.
- Hard limit ±1.25 on every axis (points outside get squashed). Phones crop above y ≈ 1.05 and beyond
  x ≈ ±0.85.

### Head specs

A head is described as `{ hx, hy, hz, axis: [x, y, z], scale }`: centre position, the direction the
flower faces, and size. `makeFrame([hx, hy, hz], axis)` gives a local space where **local +z = facing
direction**; build the flower in local coordinates and convert with `fr.pt([x, y, z])` (positions) and
`fr.dir([x, y, z])` (normals).

Proven layouts to copy:

- **6–7 head dome** (dahlias, hibiscus, peonies, camellias, anemones, ranunculus): see `peonies.js`.
- **8–9 stem fan** (roses, tulips, calla, poppies, irises): see `tulips.js`.
- **Posy of 11–12 small heads** (daisies, marigolds, cosmos): see `marigolds.js`.
- **Branches with blooms + buds** (sakura, magnolias): see `magnolias.js`.
- **Arching stalks of small flowers** (orchids, freesias): see `freesias.js`.
- **Clouds of tiny florets** (hydrangea, forget-me-nots): see `forgetmenots.js`.
- **Ball of many petals** (carnations, chrysanthemums, marigolds): see `chrysanthemums.js`.

Point the front heads' `axis` toward +z (e.g. `[0.02, 0.52, 0.85]`), side heads outward, back heads
toward -z so the bouquet looks full from every side.

---

## 5. Point budget

`K.scaleB` is 2.0 at the normal quality (750k). Always multiply budgets by it:
`const headPts = Math.round(50000 * scaleB);`

Typical totals: heads 60–85 %, stems ~4–6 %, leaves ~5 %. Aim for **650k–850k** points in total; the
check tool prints the total and suggests a `pointScale` when it is far off. Hard cap: 1,000,000.

---

## 6. The kit (`K`) — everything a flower may use

All positions/normals are `[x, y, z]` arrays.

### Common values

| Name | Meaning | Typical |
|---|---|---|
| `t` (ramp) | position on the colour ramp, 0 = base colour, 1 = tip colour | `0.1 + u * 0.85` |
| `mul` | brightness / ambient occlusion (darker deep inside) | 0.3 – 1.15 |
| `size` | dot size | 1.3 – 2.4 |
| `sway` | how much it moves in the breeze | `headSway(y)` for heads |
| `stage` | when it appears in the bloom animation, 0 = first | stems 0.1–0.2, petals 0.25–0.35, stamens 0.4–0.55 |
| `seed` | per-point random | `rng()` |
| `tipW` | petal-tip flutter, 0 at the base → ~1 at the tip | `u * (0.2 + 0.8 * u)` |
| `phase` | flutter phase, one per petal/leaf | `nextOrganPhase()` |

### Points and hairs

- `pushPt(p, n, cat, t, mul, size, sway, stage, seed, tipW?, phase?)` — one coloured dot (colour from a slot).
- `pushPtFixed(p, n, [r, g, b], size, sway, stage, seed, tipW?, phase?)` — dot with a fixed colour that
  ignores the palette (e.g. a sunflower's brown disk). rgb 0..1.
- `pushHair(p0, p1, cat0, t0, mul0, alpha0, cat1, t1, mul1, alpha1, sway, stage, seed, fixedRgb1?, n?, tipW?, phase?)` — a fine hair line.
- `pushHairFixed(p0, p1, rgb0, alpha0, rgb1, alpha1, sway, stage, seed, n?, tipW?, phase?)`
- `setClosed(true / false)` — wrap points of **closed** shapes (bulbs, buds, domes) between
  `setClosed(true)` and `setClosed(false)` so their hidden back side is skipped (no speckles).

### Surfaces (most petals are made with these)

- `sampleSurface(o, pts)` — fills any surface you describe as a function. Options:
  - `fr` frame, `cat` colour slot, `sway`, `stage`
  - `f(u, v)` → local `[x, y, z]`; u = base→tip (0..1), v = edge→edge (-1..1)
  - `ramp(u, v)` → colour ramp position (default `u`); `mul(u, v)` → extra brightness
  - `ao` darkness at the base (0.4), `flutter` tip movement (1.0), `rimFrac` share of points on the
    edges (0.16), `orient: 'radial'` for cup shapes (normals point outward), `phase`, `szK` dot size
    factor, `uPow` density bias toward the base
  - `nrm(n, p, u, v)` → optional: return a new local normal. Use it to soften shading: blend the
    petal normal with the bloom's round shape (`p` from a point under the centre) or toward the facing
    axis `[0, 0, 1]`. Cup and ball flowers (tulips, peonies, ranunculus...) need this, otherwise their
    outsides go dark and crinkled petals sparkle like glass. See `tulips.js` and `peonies.js`.
- `petalSurface(o)` — classic petal from a curved spine. Options: `fr, az` (angle around the centre),
  `r0, z0` (start), `L` length, `W` width, `phi0, a1, a2, a3` (spine curve), `wp, wq` (width shape),
  `cup, groove, ruffle`, `outwardZ` or `outwardRadial`, `colCat`, `baseAO`, `pts`, `hairProb`,
  `hairLen`, `sway`, `stage`, `flutterGain`, `phase`, `speckleCat` (dark speckles like lilies).

### Bouquet parts

- `addStem(hx, hy, hz, pts, radius = 0.017, thorny = false)` — stem from the bottom, through the tie,
  up to a head.
- `addArchingLeaves(count, ptsEach, style, yBias)` — leaves around the tie. style: `'sword'`,
  `'lance'`, `'heart'`, `'serrated'`.
- `addBabysBreath(totalPts)` — small white filler flowers.
- `addCurveTube(ctrl4, pts, rStart, rEnd, cat, recordAnchors = true)` — a branch/stalk along a cubic
  curve of 4 control points. Returns `{ evalCubic(t), evalTan(t) }` to place blooms along it.
- `addHeadBulb(fr, sc, r, len, pts, sway)` — green bulb behind a head (hides a hollow back).

### Helpers

`rng()`, `scaleB`, `headSway(y)`, `nextOrganPhase()`, `flush()`, `makeFrame(center, axis)`, `clamp(v, lo, hi)`,
`lerp(a, b, t)`, `mix3(a, b, t)`, `norm3(v)`, `cross3(a, b)`, `dot3(a, b)`, `WAIST_Y`.

Shared colour slots (follow the palette automatically): `CAT.stem`, `CAT.leaf`, `CAT.bark`,
`CAT.ribbon`, `CAT.stamen`, `CAT.thorn`.

---

## 7. Colours

Each entry in `colors` gets the current palette `P` (and `pal`, the palette the user picked) and
returns either:

- a 3-stop ramp `{ base, mid, tip }` (optionally `mult: [r, g, b]` to tint it), or
- a 2-stop ramp `{ lo, hi }`.

Palettes contain these ready-made ramps you can reuse or blend:
`P.rose, P.sun, P.lily, P.dahlia, P.calla, P.hibiscus, P.sakura` and also `P.stamen` (a colour).

Blending helpers: `Bloom.ramp.mix(a, b, t)`, `Bloom.ramp.lift(r, t)` (toward white),
`Bloom.ramp.scale(r, k)` (darker/brighter).

Parts that should never change colour (seed disks, pollen, the yellow throat of an orchid) use
`pushPtFixed`. Pick the manifest `palette` that matches the real flower's colour.

---

## 8. Reusing other flowers (presets)

Expose parts with `F.parts = { head, bud }`. Another file can use them:

```js
const roseHead = Bloom.part('roses', 'head');
roseHead(K, { hx: 0.3, hy: 0.46, hz: 0.02, axis: [0.4, 0.76, 0.5], scale: 1.04 }, Math.round(34000 * scaleB), 0);
```

List every reused flower in the manifest `uses` so its file loads first. See `mixed.js`, `garden.js`.

---

## 9. Checklist before you hand the file back

- [ ] `node tools/check-flower.js <id>` prints OK (no `X` lines)
- [ ] total points about 650k–850k
- [ ] heads face the viewer at the front and look full from the back
- [ ] the card does not hide the front flowers
- [ ] manifest line added at the end, with the real-life `palette`

---

## 10. Prompt to give an AI

> Read FLOWER_GUIDE.md and follow it exactly. Using _template.js and tulips.js as examples, create
> `flowers/<id>.js` for **<flower name>**: <describe shape, number of heads, layout, colours>.
> Only use the kit functions in section 6. Return the complete file and the one manifest line.
> Do not change any other file.

---

## 11. Make your own (mixing)

A flower can join "Make your own" when its file has a head part and a `mix` entry:

```js
const F = {
  id: 'poppies',
  mix: { scale: 1.04, pts: 36000 },   // head size and point budget inside a mixed bouquet
  ...
};
F.parts = { head };                    // head(K, { hx, hy, hz, axis, scale }, ptsBudget, idx)
```

Then add the id to `MIXABLE` in `flowers/manifest.js`. Add `thorny: true` to `mix` for thorny stems.
The `custom` line must stay LAST in the manifest: add new flowers above it.

The wrapping paper is built after your flower and lowers its edge under any low flower heads
automatically, so you don't need to leave room for it.
