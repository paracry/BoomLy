// Wrapping paper, ribbon colours and trim (line) colours.
// `id` goes into share links by POSITION: never reorder or remove entries, only add at the end.
//   paper: 2-stop colour ramp { lo, hi } for the paper (lo = folds/shadows, hi = lit surface)
//   ribbon / line: default ribbon and trim colour ids for this paper
'use strict';

const WRAPS = [
  { id: 'none',     name: 'No wrap' },
  { id: 'midnight', name: 'Charcoal', paper: { lo: [0.075, 0.075, 0.09], hi: [0.31, 0.31, 0.35] }, ribbon: 'gold',     line: 'gold' },   // dark grey: reads as black, never merges with the background
  { id: 'kraft',    name: 'Kraft',    paper: { lo: [0.32, 0.20, 0.10], hi: [0.70, 0.52, 0.32] },    ribbon: 'cream',    line: 'none' },
  { id: 'snow',     name: 'Snow',     paper: { lo: [0.62, 0.63, 0.66], hi: [0.95, 0.95, 0.96] },    ribbon: 'silver',   line: 'silver' },
  { id: 'blush',    name: 'Blush',    paper: { lo: [0.62, 0.38, 0.42], hi: [0.98, 0.82, 0.84] },    ribbon: 'rosegold', line: 'white' },
  { id: 'ruby',     name: 'Ruby',     paper: { lo: [0.22, 0.01, 0.03], hi: [0.72, 0.06, 0.12] },    ribbon: 'gold',     line: 'gold' },
  { id: 'sage',     name: 'Sage',     paper: { lo: [0.20, 0.28, 0.20], hi: [0.58, 0.70, 0.56] },    ribbon: 'cream',    line: 'white' },
  { id: 'navy',     name: 'Navy',     paper: { lo: [0.02, 0.03, 0.10], hi: [0.12, 0.18, 0.38] },    ribbon: 'silver',   line: 'silver' },
  { id: 'cream',    name: 'Cream',    paper: { lo: [0.62, 0.55, 0.42], hi: [0.97, 0.93, 0.84] },    ribbon: 'gold',     line: 'gold' },
  { id: 'lavender', name: 'Lavender', paper: { lo: [0.36, 0.28, 0.50], hi: [0.84, 0.77, 0.95] },    ribbon: 'white',    line: 'white' },
  // ---- added Dec 2026 ----
  { id: 'burgundy',   name: 'Burgundy',   paper: { lo: [0.16, 0.02, 0.05], hi: [0.50, 0.08, 0.17] }, ribbon: 'gold',   line: 'gold' },
  { id: 'forest',     name: 'Forest',     paper: { lo: [0.03, 0.12, 0.07], hi: [0.15, 0.38, 0.23] }, ribbon: 'gold',   line: 'gold' },
  { id: 'dustyrose',  name: 'Dusty rose', paper: { lo: [0.46, 0.27, 0.29], hi: [0.86, 0.62, 0.64] }, ribbon: 'white',  line: 'rosegold' },
  { id: 'peach',      name: 'Peach',      paper: { lo: [0.62, 0.36, 0.24], hi: [1.00, 0.78, 0.62] }, ribbon: 'white',  line: 'white' },
  { id: 'mint',       name: 'Mint',       paper: { lo: [0.34, 0.54, 0.46], hi: [0.78, 0.95, 0.86] }, ribbon: 'white',  line: 'white' },
  { id: 'sky',        name: 'Sky',        paper: { lo: [0.30, 0.46, 0.66], hi: [0.72, 0.86, 0.98] }, ribbon: 'white',  line: 'silver' },
  { id: 'mustard',    name: 'Mustard',    paper: { lo: [0.52, 0.36, 0.04], hi: [0.94, 0.76, 0.24] }, ribbon: 'cream',  line: 'none' },
  { id: 'teal',       name: 'Teal',       paper: { lo: [0.02, 0.18, 0.20], hi: [0.10, 0.46, 0.48] }, ribbon: 'cream',  line: 'gold' },
  { id: 'plum',       name: 'Plum',       paper: { lo: [0.16, 0.04, 0.18], hi: [0.46, 0.16, 0.44] }, ribbon: 'silver', line: 'silver' },
  { id: 'champagne',  name: 'Champagne',  paper: { lo: [0.58, 0.48, 0.34], hi: [0.95, 0.86, 0.70] }, ribbon: 'gold',   line: 'gold' },
  { id: 'terracotta', name: 'Terracotta', paper: { lo: [0.36, 0.12, 0.06], hi: [0.80, 0.40, 0.26] }, ribbon: 'cream',  line: 'none' }
];

// Used for both the ribbon and the trim lines. `none` only makes sense for trim.
const TRIMS = [
  { id: 'none',     name: 'None' },
  { id: 'gold',     name: 'Gold',      lo: [0.62, 0.42, 0.12], hi: [1.00, 0.90, 0.58], dot: '#e6c67c' },
  { id: 'silver',   name: 'Silver',    lo: [0.48, 0.50, 0.56], hi: [0.96, 0.97, 1.00], dot: '#cfd5e0' },
  { id: 'rosegold', name: 'Rose gold', lo: [0.58, 0.32, 0.28], hi: [1.00, 0.80, 0.72], dot: '#e7a99a' },
  { id: 'white',    name: 'White',     lo: [0.70, 0.70, 0.72], hi: [1.00, 1.00, 1.00], dot: '#ffffff' },
  { id: 'black',    name: 'Black',     lo: [0.02, 0.02, 0.03], hi: [0.16, 0.16, 0.18], dot: '#1a1a1e' },
  { id: 'red',      name: 'Red',       lo: [0.36, 0.02, 0.04], hi: [0.92, 0.10, 0.16], dot: '#e11d48' },
  { id: 'pink',     name: 'Pink',      lo: [0.62, 0.20, 0.38], hi: [1.00, 0.66, 0.80], dot: '#f9a8d4' },
  { id: 'navy',     name: 'Navy',      lo: [0.02, 0.04, 0.12], hi: [0.16, 0.24, 0.48], dot: '#1e3a8a' },
  { id: 'green',    name: 'Green',     lo: [0.04, 0.18, 0.08], hi: [0.22, 0.58, 0.30], dot: '#2f8a4c' },
  { id: 'cream',    name: 'Cream',     lo: [0.70, 0.62, 0.46], hi: [1.00, 0.96, 0.86], dot: '#f5ecd5' }
];

function wrapIndex(id) { const i = WRAPS.findIndex((w) => w.id === id); return i < 0 ? 0 : i; }
function trimIndex(id) { const i = TRIMS.findIndex((t) => t.id === id); return i < 0 ? 1 : i; }

function rgbCss(c) {
  return `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
}
