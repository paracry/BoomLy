// THE CARD LIST. Card = a DESIGN (cards/<id>.js, draws the decoration) + a COLOUR (below).
// Both go into share links by POSITION: never reorder or remove lines, only add at the end.
// To add a design: copy cards/_template.js to cards/<id>.js and add ONE line to CARD_DESIGNS.
'use strict';

const CARD_DESIGNS = [
  { id: 'classic',   name: 'Classic' },
  { id: 'minimal',   name: 'Minimal' },
  { id: 'floral',    name: 'Floral corners' },
  { id: 'deco',      name: 'Art deco' },
  { id: 'vintage',   name: 'Vintage stamp' },
  { id: 'laurel',    name: 'Laurel' },
  { id: 'starry',    name: 'Starry night' },
  { id: 'hearts',    name: 'Little hearts' },
  { id: 'watercolor', name: 'Watercolour' },
  { id: 'ribbon',    name: 'Ribbon band' }
];

// Colour sets. `light: true` papers get darker ink and are dimmed slightly in 3D so text stays readable.
//   paper / paperCenter  background gradient (edge -> centre)
//   accent               borders and ornaments
//   ink / nameInk / sigInk  message, recipient name, signature
const CARD_COLORS = [
  { id: 'midnight', name: 'Midnight', paper: '#0a0d16', paperCenter: '#151b2d', accent: '#d9b76c', ink: '#f3e5c3', nameInk: '#f7d58b', sigInk: 'rgba(243,229,195,0.62)', edge: [0.70, 0.57, 0.32] },
  { id: 'black',    name: 'Black',    paper: '#09080b', paperCenter: '#18141b', accent: '#e09aa6', ink: '#f4dce0', nameInk: '#ffb8c6', sigInk: 'rgba(244,220,224,0.62)', edge: [0.78, 0.52, 0.56] },
  { id: 'ivory',    name: 'Ivory',    paper: '#efe8dc', paperCenter: '#f8f4ec', accent: '#a7843f', ink: '#1f1714', nameInk: '#120c0b', sigInk: 'rgba(31,23,20,0.75)', edge: [0.85, 0.79, 0.72], light: true },
  { id: 'blush',    name: 'Blush',    paper: '#f1dfe2', paperCenter: '#f9eef0', accent: '#b0767a', ink: '#26141e', nameInk: '#1c0b13', sigInk: 'rgba(38,20,30,0.75)', edge: [0.88, 0.78, 0.80], light: true },
  { id: 'burgundy', name: 'Burgundy', paper: '#240912', paperCenter: '#3a111f', accent: '#d6b16a', ink: '#f4e3c1', nameInk: '#f9d892', sigInk: 'rgba(244,227,193,0.62)', edge: [0.64, 0.50, 0.28] },
  { id: 'emerald',  name: 'Emerald',  paper: '#061a14', paperCenter: '#0e3026', accent: '#dec078', ink: '#f0e7cf', nameInk: '#fae09e', sigInk: 'rgba(240,231,207,0.6)', edge: [0.72, 0.59, 0.30] },
  { id: 'lavender', name: 'Lavender', paper: '#e8e0f3', paperCenter: '#f4f0fa', accent: '#8a69b4', ink: '#221430', nameInk: '#170a22', sigInk: 'rgba(34,20,48,0.75)', edge: [0.80, 0.74, 0.88], light: true },
  { id: 'navy',     name: 'Navy',     paper: '#071124', paperCenter: '#112446', accent: '#b8cbe8', ink: '#e6effc', nameInk: '#ffffff', sigInk: 'rgba(230,239,252,0.62)', edge: [0.74, 0.80, 0.90] },
  { id: 'kraft',    name: 'Kraft',    paper: '#b48a5f', paperCenter: '#c9a277', accent: '#4a2f17', ink: '#221307', nameInk: '#170c04', sigInk: 'rgba(34,19,7,0.78)', edge: [0.62, 0.46, 0.30], light: true },
  { id: 'rose',     name: 'Rose',     paper: '#5b1a2e', paperCenter: '#7a2640', accent: '#f6c6cf', ink: '#fde8ec', nameInk: '#ffd2da', sigInk: 'rgba(253,232,236,0.62)', edge: [0.86, 0.62, 0.66] }
];

const CARD_DESIGN_INDEX = {};
CARD_DESIGNS.forEach((d, i) => { CARD_DESIGN_INDEX[d.id] = i; });
