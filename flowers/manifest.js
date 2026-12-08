// THE FLOWER LIST. One line per flower; the picker, links and loader all read this.
// To add a flower: create flowers/<id>.js (copy _template.js) and add ONE line at the END.
//
//   id          file name + link id. Never rename or reorder existing ids (old links use them).
//   name, icon  what the picker shows
//   palette     starting colour (an id from js/data/palettes.js)
//   mixPalette  colour used when this flower appears inside a "natural" preset (default: palette)
//   seed        random seed; fixed so a shared link always rebuilds the exact same bouquet
//   natural     preset made of other flowers, shown in their own colours ("Natural" option)
//   uses        other flower files this one reuses parts from (they load first)
'use strict';

const FLOWERS = [
  { id: 'lilies',     name: 'Lilies',       icon: '\uD83E\uDEB7',       palette: 'berry',  seed: 20261204 },
  { id: 'roses',      name: 'Roses',        icon: '\uD83C\uDF39',       palette: 'red',    seed: 20262217 },
  { id: 'sunflowers', name: 'Sunflowers',   icon: '\uD83C\uDF3B',       palette: 'gold',   seed: 20263230 },
  { id: 'dahlias',    name: 'Dahlias',      icon: '\uD83C\uDFF5\uFE0F', palette: 'sunset', mixPalette: 'blue', seed: 20264243 },
  { id: 'calla',      name: 'Calla Lilies', icon: '\uD83E\uDD0D',       palette: 'ivory',  seed: 20265256 },
  { id: 'sakura',     name: 'Sakura',       icon: '\uD83C\uDF38',       palette: 'pink',   seed: 20266269 },
  { id: 'hibiscus',   name: 'Hibiscus',     icon: '\uD83C\uDF3A',       palette: 'peach',  seed: 20267282 },
  { id: 'tulips',     name: 'Tulips',       icon: '\uD83C\uDF37',       palette: 'coral',  seed: 20268295 },
  { id: 'peonies',    name: 'Peonies',      icon: '\uD83D\uDCAE',       palette: 'pink',   seed: 20269308 },
  { id: 'orchids',    name: 'Orchids',      icon: '\uD83E\uDD8B',       palette: 'purple', seed: 20270321 },
  { id: 'daisies',    name: 'Daisies',      icon: '\uD83C\uDF3C',       palette: 'ivory',  seed: 20271334 },
  { id: 'lavender',   name: 'Lavender',     icon: '\uD83E\uDEBB',       palette: 'purple', seed: 20272347 },
  { id: 'hydrangea',  name: 'Hydrangea',    icon: '\uD83D\uDCA0',       palette: 'blue',   seed: 20273360 },
  { id: 'mixed',      name: 'Mixed',        icon: '\uD83D\uDC90',       palette: 'pink',   seed: 20274373, natural: true,
    uses: ['lilies', 'roses', 'sunflowers', 'dahlias', 'sakura'] },
  { id: 'garden',     name: 'Garden',       icon: '\uD83E\uDDFA',       palette: 'coral',  seed: 20275386, natural: true, mixPalette: 'pink',
    uses: ['hydrangea', 'peonies', 'tulips', 'daisies', 'lavender'] },
  // ---- added Dec 2026 ----
  { id: 'poppies',        name: 'Poppies',         icon: '🌺', palette: 'red',    seed: 20276399 },
  { id: 'carnations',     name: 'Carnations',      icon: '💗', palette: 'pink',   seed: 20277412 },
  { id: 'gerberas',       name: 'Gerberas',        icon: '🌞', palette: 'coral',  seed: 20278425 },
  { id: 'anemones',       name: 'Anemones',        icon: '🖤', palette: 'ivory',  seed: 20279438 },
  { id: 'ranunculus',     name: 'Ranunculus',      icon: '🍑', palette: 'peach',  seed: 20280451 },
  { id: 'camellias',      name: 'Camellias',       icon: '🌹', palette: 'red',    seed: 20281464 },
  { id: 'magnolias',      name: 'Magnolias',       icon: '🌸', palette: 'pink',   seed: 20282477 },
  { id: 'lotus',          name: 'Lotus',           icon: '🪷', palette: 'pink',   seed: 20283490 },
  { id: 'irises',         name: 'Irises',          icon: '⚜️', palette: 'purple', seed: 20284503 },
  { id: 'chrysanthemums', name: 'Chrysanthemums',  icon: '💛', palette: 'gold',   seed: 20285516 },
  { id: 'marigolds',      name: 'Marigolds',       icon: '🧡', palette: 'sunset', seed: 20286529 },
  { id: 'cosmos',         name: 'Cosmos',          icon: '✨', palette: 'pink',   seed: 20287542 },
  { id: 'proteas',        name: 'Proteas',         icon: '👑', palette: 'coral',  seed: 20288555 },
  { id: 'freesias',       name: 'Freesias',        icon: '🔔', palette: 'peach',  seed: 20289568 },
  { id: 'forgetmenots',   name: 'Forget-me-nots',  icon: '💙', palette: 'blue',   seed: 20290581 },
  // "Make your own": shown as its own tile, not in the list. Keep it LAST; add new flowers above it.
  { id: 'custom',         name: 'Your mix',        icon: '\u2728', palette: 'pink',   seed: 20291594, natural: true, custom: true }
];

// Flowers that can join "Make your own" (their file has `mix: { scale, pts }`).
const MIXABLE = new Set(['lilies', 'roses', 'sunflowers', 'dahlias', 'calla', 'hibiscus', 'tulips', 'peonies',
  'daisies', 'hydrangea', 'poppies', 'carnations', 'gerberas', 'anemones', 'ranunculus', 'camellias', 'lotus',
  'irises', 'chrysanthemums', 'marigolds', 'cosmos', 'proteas']);

// ---- derived lookups (no need to edit) ----
const FLOWER_INDEX = {};
FLOWERS.forEach((f, i) => {
  FLOWER_INDEX[f.id] = i;
  f.defaultPalette = paletteIndex(f.palette);
  f.mixPaletteIdx = paletteIndex(f.mixPalette || f.palette);
  f.uses = f.uses || [];
});
