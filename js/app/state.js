// App state, small UI helpers (toast, hint) and camera easing.
'use strict';

const $ = (id) => document.getElementById(id);
const DEFAULT_ZOOM = 0.82;
const START_FLOWER = Math.max(0, FLOWER_INDEX[CONFIG.startFlower] || 0);
const START_WRAP = wrapIndex('midnight');
const CUSTOM_IDX = FLOWERS.findIndex((f) => f.custom);
const MIX_MAX = 4;

const state = {
  mode: 'create',       // 'create' | 'receive'
  phase: 'bouquet',     // 'wrapped' | 'opening' | 'bouquet'
  openElapsed: 0,
  openDuration: 3.1,
  morphElapsed: 0,
  morphDuration: 1.25,
  flowerIdx: START_FLOWER,
  paletteIdx: FLOWERS[START_FLOWER].defaultPalette,
  manualPaletteOverride: false,
  mix: [],                                           // "Make your own": chosen flower indexes (max 4)
  wrap: START_WRAP,                                  // index in WRAPS (0 = no wrap)
  ribbon: trimIndex(WRAPS[START_WRAP].ribbon),       // index in TRIMS
  line: trimIndex(WRAPS[START_WRAP].line),           // index in TRIMS (0 = no trim)
  cardOn: true,
  cardDesign: 0,                                     // index in CARD_DESIGNS
  cardColor: 0,                                      // index in CARD_COLORS
  density: CONFIG.density,
  card: { to: '', msg: '', note: '', from: '' },
  simTime: 0,
  yaw: 0.24,
  pitch: 0.12,
  yawVel: 0.0,
  pitchVel: 0.0,
  camEaseTimer: 0.0,
  camTargetYaw: 0.0,
  camTargetPitch: 0.08,
  wind: 0.0,
  windTarget: 0.0,
  rattleTime: 0.0,
  rattleScale: 1.0,
  isDragging: false,
  zoom: DEFAULT_ZOOM,
  targetZoom: DEFAULT_ZOOM,
  isCapturingPhoto: false,
  focus: null,          // 'flowers' | 'wrap' | 'card' while a sheet is open: the view frames that part above it
  panX: 0.0,            // screen offset of the 3D view (clip space), eased toward the framing target
  panY: 0.0,
  cardFlip: 0.0,        // 0 = card front, 1 = turned around to show the back (while writing the back note)
  cardFlipTarget: 0.0,
  renderScale: 1.0,     // lowered automatically only if the phone can't keep up
  contextLost: false
};

let toastTimer = null;
function showToast(msg, ms = 1400) {
  const el = $('toast');
  if (!el) return;
  if (toastTimer) clearTimeout(toastTimer);
  el.textContent = msg;
  el.style.display = 'flex';
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, ms);
}

let hintTimer = null;
function showHint(msg, ms = 5200) {
  const el = $('hint-pill');
  clearTimeout(hintTimer);
  el.textContent = msg;
  el.classList.add('visible');
  if (ms > 0) hintTimer = setTimeout(hideHint, ms);   // ms = 0: stays until the bouquet is moved
}
function hideHint() {
  clearTimeout(hintTimer);
  $('hint-pill').classList.remove('visible');
}

function easeCameraTo(targetPitch, duration = 0.72) {
  state.camTargetYaw = Math.round(state.yaw / (Math.PI * 2)) * (Math.PI * 2);
  state.camTargetPitch = targetPitch;
  state.camEaseTimer = duration;
  state.yawVel = 0;
  state.pitchVel = 0;
}

// "Natural" = a mixed preset shown in each flower's own colours (no palette chosen yet)
function isNaturalView() {
  return !!FLOWERS[state.flowerIdx].natural && !state.manualPaletteOverride;
}

// Colours that do not come from the flower palette: paper, trim and ribbon.
function currentLook() {
  const W = WRAPS[state.wrap];
  const paper = W.paper || WRAPS[START_WRAP].paper;
  const line = state.line > 0 ? TRIMS[state.line] : null;
  return { paper, line, ribbon: TRIMS[Math.max(1, state.ribbon)] };
}

function refreshColorLUT() {
  buildColorLUT(PALETTES[state.paletteIdx], isNaturalView(), currentLook());
}
