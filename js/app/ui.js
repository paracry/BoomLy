// Maker UI: bottom bar, colour pill, the Flowers / Wrap / Card sheets, Send, Surprise me,
// the sheet drag handle + snap heights, and the first-visit welcome + tips.
'use strict';


// ---------------------------------------------------------------------------------------
// Sheets
// ---------------------------------------------------------------------------------------
let openSheetId = null;

// Sheets that sit over the bouquet: where the 3D view focuses, and their snap heights
// (fraction of the screen). The camera re-frames into the space above the sheet as it moves.
const SNAPS = [0.30, 0.52, 0.85];
const SHEET_VIEW = {
  'sheet-flower': { focus: 'flowers', snap: 1 },
  'sheet-wrap':   { focus: 'wrap',    snap: 1 },
  'sheet-card':   { focus: 'card',    snap: 1 }
};
let sheetSnap = 1;
let zoomBeforeSheet = DEFAULT_ZOOM;

function sheetEl(id) { return $(id).querySelector('.sheet'); }
function viewHeight() { return window.innerHeight || 700; }
function setSheetHeight(id, px, animate) {
  const sh = sheetEl(id);
  sh.classList.toggle('dragging', !animate);
  sh.style.height = Math.round(px) + 'px';
}
function applySnap(id) {
  if (!SHEET_VIEW[id]) return;
  setSheetHeight(id, SNAPS[sheetSnap] * viewHeight(), true);
}

function openSheet(id) {
  closeSheets(true);
  openSheetId = id;
  const view = SHEET_VIEW[id];
  if (view) {
    sheetSnap = view.snap;
    applySnap(id);
    zoomBeforeSheet = state.targetZoom;
    state.focus = state.mode === 'create' && (view.focus !== 'card' || state.cardOn) ? view.focus : null;
    if (state.focus) {
      state.yaw = Math.round(state.yaw / (Math.PI * 2)) * (Math.PI * 2);
      easeCameraTo(view.focus === 'card' ? 0.02 : view.focus === 'flowers' ? 0.14 : 0.06, 0.6);
    }
  }
  $(id).classList.add('open');
  coachSync();
}

function closeSheets(silent) {
  const was = openSheetId;
  document.querySelectorAll('.sheet-wrap.open').forEach((w) => w.classList.remove('open'));
  openSheetId = null;
  state.cardFlipTarget = 0;
  if (state.focus) {
    state.focus = null;
    state.targetZoom = zoomBeforeSheet;
  }
  if (was === 'sheet-flower' && mixMode) setMixMode(false);       // an unfinished mix is dropped
  if (!silent) hideHint();
  if (was) coachEvent('closed:' + was);
  coachSync();
}

// Top edge of the open sheet in px (the 3D view frames itself above it), or null.
function sheetTopPx() {
  if (!openSheetId || !SHEET_VIEW[openSheetId]) return null;
  return sheetEl(openSheetId).getBoundingClientRect().top;
}

// Drag the handle / header to resize; release snaps to the nearest height, or closes below the lowest.
function bindSheetDrag(wrapEl) {
  const id = wrapEl.id;
  const sh = wrapEl.querySelector('.sheet');
  const handles = [sh.querySelector('.sheet-grab'), sh.querySelector('.sheet-head')];
  let startY = 0, startH = 0, dragging = false, moved = false, lastY = 0, lastT = 0, vel = 0;
  const down = (e) => {
    if (e.button > 0 || e.target.closest('button, input, label, select, textarea')) return;
    dragging = true; moved = false;
    startY = lastY = e.clientY; lastT = performance.now(); vel = 0;
    startH = sh.getBoundingClientRect().height;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const move = (e) => {
    if (!dragging) return;
    const dy = e.clientY - startY;
    if (Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    const now = performance.now();
    vel = (e.clientY - lastY) / Math.max(1, now - lastT);
    lastY = e.clientY; lastT = now;
    const H = viewHeight();
    if (SHEET_VIEW[id]) setSheetHeight(id, clamp(startH - dy, 80, SNAPS[SNAPS.length - 1] * H + 20), false);
    else { sh.classList.add('dragging'); sh.style.transform = `translateY(${Math.max(0, dy)}px)`; }
  };
  const up = () => {
    if (!dragging) return;
    dragging = false;
    if (!moved) return;
    sh.classList.remove('dragging');
    const H = viewHeight();
    if (!SHEET_VIEW[id]) {
      sh.style.transform = '';
      if (lastY - startY > 90 || vel > 0.6) closeSheets();
      return;
    }
    const h = sh.getBoundingClientRect().height;
    if (h < SNAPS[0] * H - 50 || (vel > 0.9 && h < SNAPS[1] * H)) { closeSheets(); return; }
    // nearest snap, nudged by a flick
    const target = h / H - vel * 0.12;
    let best = 0;
    SNAPS.forEach((f, i) => { if (Math.abs(f - target) < Math.abs(SNAPS[best] - target)) best = i; });
    sheetSnap = best;
    applySnap(id);
  };
  for (const h of handles) {
    if (!h) continue;
    h.addEventListener('pointerdown', down);
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  }
}

window.addEventListener('resize', () => { if (openSheetId) applySnap(openSheetId); });

// ---------------------------------------------------------------------------------------
// Bottom bar + colour pill
// ---------------------------------------------------------------------------------------
function paletteDotCss() {
  return isNaturalView() ? 'conic-gradient(#f43f5e, #facc15, #38bdf8, #c084fc, #f43f5e)' : PALETTES[state.paletteIdx].dot;
}

function wrapSwatchCss(idx) {
  const W = WRAPS[idx];
  if (!W.paper) return 'repeating-linear-gradient(45deg, #222 0 4px, #333 4px 8px)';
  return `linear-gradient(160deg, ${rgbCss(W.paper.hi)}, ${rgbCss(W.paper.lo)})`;
}

function syncBar() {
  const fl = FLOWERS[state.flowerIdx];
  $('fl-icon').textContent = fl.custom ? '\u2728' : fl.icon;
  $('fl-name').textContent = fl.custom ? 'Your mix' : fl.name;
  $('bar-flower-icon').textContent = fl.custom ? '\u2728' : fl.icon;
  $('bar-flower').textContent = fl.custom ? 'Your mix' : fl.name;
  $('bar-wrap').textContent = WRAPS[state.wrap].name;
  $('bar-wrap-dot').style.background = wrapSwatchCss(state.wrap);
  $('bar-card').textContent = state.cardOn ? CARD_DESIGNS[state.cardDesign].name : 'No card';
  $('pal-dot').style.background = paletteDotCss();
  $('pal-name').textContent = isNaturalView() ? 'Natural' : PALETTES[state.paletteIdx].name;
}

// ---------------------------------------------------------------------------------------
// Flowers
// ---------------------------------------------------------------------------------------

// One grid for both modes: "all flowers" (tap = show it) and "make your own" (tap = add to mix).
let mixMode = false;
let mixDraft = [];

function flowerTile(f, i) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn tile';
  b.dataset.idx = i;
  b.dataset.name = f.name.toLowerCase();
  const img = document.createElement('img');
  img.className = 'tile-img';
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = 'assets/thumbs/' + f.id + '.jpg';
  img.addEventListener('error', () => {       // no picture yet: show the emoji instead
    const e = document.createElement('span');
    e.className = 'tile-emoji';
    e.textContent = f.icon;
    img.replaceWith(e);
  }, { once: true });
  const name = document.createElement('span');
  name.className = 'tile-name';
  name.textContent = f.name;
  const check = document.createElement('span');
  check.className = 'tile-check';
  check.textContent = '\u2713';
  const order = document.createElement('span');
  order.className = 'tile-order';
  b.append(img, name, check, order);
  b.addEventListener('click', () => onFlowerTile(i));
  return b;
}

function buildFlowerGrid() {
  const grid = $('flower-grid');
  grid.textContent = '';
  FLOWERS.forEach((f, i) => { if (!f.custom) grid.appendChild(flowerTile(f, i)); });
  refreshFlowerGrid();
}

// Only flowers with a `mix` entry in their file can join "Make your own"
function canMix(i) {
  const def = Bloom.flowers[FLOWERS[i].id];
  return !FLOWERS[i].custom && !FLOWERS[i].natural && (!def || !!def.mix) && MIXABLE.has(FLOWERS[i].id);
}

function refreshFlowerGrid() {
  const q = $('flower-search').value.trim().toLowerCase();
  let shown = 0;
  $('flower-grid').querySelectorAll('.tile').forEach((t) => {
    const i = +t.dataset.idx;
    const visible = (!q || t.dataset.name.includes(q)) && (!mixMode || canMix(i));
    t.hidden = !visible;
    if (visible) shown++;
    if (mixMode) {
      const pos = mixDraft.indexOf(i);
      t.classList.toggle('active', pos >= 0);
      t.classList.toggle('dim', pos < 0 && mixDraft.length >= MIX_MAX);
      t.querySelector('.tile-order').textContent = pos >= 0 ? String(pos + 1) : '';
      t.querySelector('.tile-check').style.display = 'none';
    } else {
      t.classList.toggle('active', i === state.flowerIdx);
      t.classList.remove('dim');
      t.querySelector('.tile-check').style.display = '';
    }
  });
  $('flower-empty').hidden = shown > 0;
  $('mix-count').textContent = `${mixDraft.length} / ${MIX_MAX}`;
  $('mix-make').disabled = mixDraft.length < 1;
  $('mix-make').textContent = mixDraft.length > 1 ? `Arrange ${mixDraft.length} flowers` : 'Arrange bouquet';
}

function setMixMode(on) {
  mixMode = on;
  if (on) mixDraft = FLOWERS[state.flowerIdx].custom ? state.mix.slice() : [];
  $('t-flower').textContent = on ? 'Make your own' : 'Flowers';
  $('btn-mix').hidden = on;
  $('mix-help').hidden = !on;
  $('mix-bar').hidden = !on;
  $('mix-back').hidden = !on;
  refreshFlowerGrid();
  $('sheet-flower').querySelector('.sheet').scrollTop = 0;
}

function onFlowerTile(i) {
  if (!mixMode) { selectFlower(i); refreshFlowerGrid(); return; }
  const pos = mixDraft.indexOf(i);
  if (pos >= 0) mixDraft.splice(pos, 1);
  else if (mixDraft.length < MIX_MAX) mixDraft.push(i);
  else showToast(`Up to ${MIX_MAX} flowers`, 1200);
  refreshFlowerGrid();
}

function applyMix() {
  if (!mixDraft.length) return;
  state.mix = mixDraft.slice();
  state.flowerIdx = CUSTOM_IDX;
  state.manualPaletteOverride = false;
  state.paletteIdx = FLOWERS[CUSTOM_IDX].defaultPalette;
  syncBar();
  setMixMode(false);
  closeSheets();
  requestBouquet(true);
}

function selectFlower(idx) {
  clearTimeout(flowerStepTimer);
  if (idx === state.flowerIdx) return;
  state.flowerIdx = idx;
  state.manualPaletteOverride = false;
  state.paletteIdx = FLOWERS[idx].defaultPalette;
  syncBar();
  requestBouquet(true);
}

// Flower pill: ‹ Lilies › browses the list without opening the sheet. The bar updates at once;
// the build waits a moment so quick taps through several flowers only build the last one.
let flowerStepTimer = null;
function flowerStep(dir) {
  const list = FLOWERS.map((_, i) => i).filter((i) => !FLOWERS[i].custom);
  const cur = list.indexOf(state.flowerIdx);
  const pos = cur < 0 ? (dir > 0 ? 0 : list.length - 1) : (cur + dir + list.length) % list.length;
  state.flowerIdx = list[pos];
  state.manualPaletteOverride = false;
  state.paletteIdx = FLOWERS[state.flowerIdx].defaultPalette;
  syncBar();
  refreshFlowerGrid();
  clearTimeout(flowerStepTimer);
  flowerStepTimer = setTimeout(() => requestBouquet(true), 260);
}

// Colour pill: ‹ Berry ›. Mixed presets also offer "Natural" (each flower in its own colour).
function paletteStep(dir) {
  const natural = !!FLOWERS[state.flowerIdx].natural;
  const list = natural ? [-1, ...PALETTES.map((_, i) => i)] : PALETTES.map((_, i) => i);
  const cur = isNaturalView() ? -1 : state.paletteIdx;
  const pos = (list.indexOf(cur) + dir + list.length) % list.length;
  selectPalette(list[pos]);
}

function selectPalette(idx) {
  if (idx < 0) {
    state.manualPaletteOverride = false;
    state.paletteIdx = FLOWERS[state.flowerIdx].defaultPalette;
  } else {
    state.manualPaletteOverride = true;
    state.paletteIdx = idx;
  }
  syncBar();
  recolorCurrentBouquet();
}

// ---------------------------------------------------------------------------------------
// Wrap
// ---------------------------------------------------------------------------------------
// Paper swatches (circle = paper colour, ring = its ribbon)
function buildWrapColors() {
  const row = $('wrap-colors');
  row.textContent = '';
  WRAPS.forEach((W, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn swatch' + (W.paper ? '' : ' no-wrap');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', W.name);
    b.title = W.name;
    if (W.paper) {
      b.style.background = `radial-gradient(circle at 35% 30%, ${rgbCss(W.paper.hi)}, ${rgbCss(W.paper.lo)})`;
      b.style.setProperty('--sw-accent', TRIMS[trimIndex(W.ribbon)].dot);
    }
    b.addEventListener('click', () => selectWrap(i));
    row.appendChild(b);
  });
  syncWrapControls();
}

function syncWrapControls() {
  $('wrap-colors').querySelectorAll('.swatch').forEach((b, i) => {
    b.classList.toggle('active', i === state.wrap);
    b.setAttribute('aria-checked', i === state.wrap ? 'true' : 'false');
  });
  $('wrap-name').textContent = WRAPS[state.wrap].name;
  syncTrimPills();
}

function selectWrap(idx) {
  state.wrap = idx;
  const W = WRAPS[idx];
  if (W.paper) {                       // each paper comes with a matching ribbon and trim
    state.ribbon = trimIndex(W.ribbon);
    state.line = trimIndex(W.line);
  }
  syncBar();
  syncWrapControls();
  recolorCurrentBouquet();
}

function syncTrimPills() {
  const r = TRIMS[state.ribbon], l = TRIMS[state.line];
  $('rib-dot').style.background = r.dot;
  $('rib-name').textContent = r.name;
  $('line-dot').style.background = l.dot || 'transparent';
  $('line-name').textContent = l.name;
  const noPaper = state.wrap === 0;
  $('line-prev').disabled = $('line-next').disabled = noPaper;
  $('line-name').parentElement.style.opacity = noPaper ? 0.4 : 1;
}

function stepTrim(which, dir) {
  const n = TRIMS.length;
  if (which === 'ribbon') {                      // ribbon is never "None"
    state.ribbon = ((state.ribbon - 1 + dir + (n - 1)) % (n - 1)) + 1;
  } else {
    state.line = (state.line + dir + n) % n;
  }
  syncTrimPills();
  recolorCurrentBouquet();
}

// ---------------------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------------------
// Card style: ‹ Classic › pill (the real card in the 3D view is the preview)
function stepDesign(dir) {
  const n = CARD_DESIGNS.length;
  state.cardDesign = (state.cardDesign + dir + n) % n;
  syncCardControls();
  syncBar();
  renderCardTextures();
}

function buildCardColors() {
  const row = $('card-colors');
  row.textContent = '';
  CARD_COLORS.forEach((C, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn swatch';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', C.name);
    b.title = C.name;
    b.style.background = `radial-gradient(circle at 35% 30%, ${C.paperCenter}, ${C.paper})`;
    b.style.setProperty('--sw-accent', C.accent);
    b.addEventListener('click', () => {
      state.cardColor = i;
      syncCardControls();
      renderCardTextures();
    });
    row.appendChild(b);
  });
}

function syncCardControls() {
  $('design-name').textContent = CARD_DESIGNS[state.cardDesign].name;
  $('card-colors').querySelectorAll('.swatch').forEach((b, i) => {
    b.classList.toggle('active', i === state.cardColor);
    b.setAttribute('aria-checked', i === state.cardColor ? 'true' : 'false');
  });
  $('cc-name').textContent = CARD_COLORS[state.cardColor].name;
}

function setCardOn(on) {
  state.cardOn = on;
  $('card-on').checked = on;
  $('card-fields').classList.toggle('off', !on);
  syncBar();
  if (openSheetId === 'sheet-card') state.focus = on ? 'card' : null;
  if (!on) state.cardFlipTarget = 0;
}

function buildOccasions() {
  const sel = $('f-occasion');
  sel.textContent = '';
  OCCASIONS.forEach((o, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = o.name;
    sel.appendChild(opt);
  });
}

let ideaIdx = 0;
function applyIdea(step) {
  const occ = OCCASIONS[+$('f-occasion').value] || OCCASIONS[0];
  if (!occ.lines.length) { $('f-msg').focus(); return; }
  ideaIdx = (ideaIdx + step) % occ.lines.length;
  $('f-msg').value = occ.lines[ideaIdx];
  onComposeInput();
}

const FIELD_IDS = { to: 'f-to', msg: 'f-msg', note: 'f-note', from: 'f-from' };
function updateCounts() {
  for (const k in FIELD_IDS) {
    const el = $(FIELD_IDS[k]);
    const n = Array.from(el.value).length;
    const c = document.querySelector(`[data-count="${FIELD_IDS[k]}"]`);
    if (c) c.textContent = n ? `${n}/${LIMITS[k]}` : '';
  }
}

// Typing redraws only what changed: the front (to / message / from), the back (note),
// and the gift tag only when the "To" name changes.
let cardTypeTimer = null;
const dirty = { front: false, back: false, tag: false };
function onComposeInput() {
  for (const k in FIELD_IDS) {
    const v = cleanText($(FIELD_IDS[k]).value, LIMITS[k]);
    if (v === state.card[k]) continue;
    state.card[k] = v;
    if (k === 'note') dirty.back = true; else dirty.front = true;
    if (k === 'to') dirty.tag = true;
  }
  updateCounts();
  clearTimeout(cardTypeTimer);
  cardTypeTimer = setTimeout(flushCardDraw, 200);
}
function flushCardDraw() {
  clearTimeout(cardTypeTimer);
  if (dirty.front || dirty.back) renderCardTextures(dirty.front && dirty.back ? 'both' : dirty.front ? 'front' : 'back');
  if (dirty.tag) renderGiftTextures();
  dirty.front = dirty.back = dirty.tag = false;
}

function fillComposeFields() {
  for (const k in FIELD_IDS) $(FIELD_IDS[k]).value = state.card[k] || '';
  updateCounts();
}

// ---------------------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------------------
let lastLink = '';

async function makeLink() {
  onComposeInput();
  flushCardDraw();
  const btn = $('btn-send');
  btn.disabled = true;
  try {
    const code = await packGift();
    lastLink = surpriseUrl(code);
    const box = $('link-box');
    box.textContent = '';
    const root = lastLink.slice(0, lastLink.indexOf('#'));
    const b = document.createElement('b');
    b.textContent = root.replace(/^https?:\/\//, '');
    box.append(b, document.createTextNode(lastLink.slice(root.length)));
    $('btn-share-link').hidden = !navigator.share;
    openSheet('sheet-send');
  } catch (err) {
    console.error(err);
    showToast('Could not create the link', 1600);
  } finally {
    btn.disabled = false;
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(lastLink);
    showToast('Link copied', 1300);
  } catch (_) {
    const r = document.createRange();
    r.selectNodeContents($('link-box'));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    showToast('Press and hold to copy', 1800);
  }
}

async function shareLink() {
  try {
    await navigator.share({ title: CONFIG.text.shareTitle, text: CONFIG.text.shareText(state.card.from), url: lastLink });
  } catch (err) {
    if (err && err.name !== 'AbortError') copyLink();
  }
}

// ---------------------------------------------------------------------------------------
// Surprise me
// ---------------------------------------------------------------------------------------
function shuffleAll() {
  const pick = (n) => Math.floor(Math.random() * n);
  const choices = FLOWERS.map((_, i) => i).filter((i) => !FLOWERS[i].custom && i !== state.flowerIdx);
  const f = choices[pick(choices.length)];
  state.flowerIdx = f;
  state.manualPaletteOverride = Math.random() < 0.45;
  state.paletteIdx = state.manualPaletteOverride ? pick(PALETTES.length) : FLOWERS[f].defaultPalette;
  selectWrap(1 + pick(WRAPS.length - 1));
  state.cardDesign = pick(CARD_DESIGNS.length);
  state.cardColor = pick(CARD_COLORS.length);
  syncBar();
  renderCardTextures();
  syncCardControls();
  refreshFlowerGrid();
  requestBouquet(true);
}

// ---------------------------------------------------------------------------------------
// Welcome + tour (maker only, first visit; "?" shows it again)
// ---------------------------------------------------------------------------------------
const WELCOME_KEY = 'boomly.welcomed';

function maybeWelcome() {
  let seen = false;
  try { seen = localStorage.getItem(WELCOME_KEY) === '1'; } catch (_) {}
  if (!seen) showWelcome();
}

function showWelcome() {
  coachStop();
  $('welcome-title').textContent = CONFIG.text.welcomeTitle;
  $('welcome-text').textContent = CONFIG.text.welcomeText;
  $('welcome').hidden = false;
}

function endWelcome() {
  $('welcome').hidden = true;
  try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) {}
}

// Tips: one short line beside the control it is about; the control glows. Each tip moves on
// by itself when you do the thing (doing a later step first jumps ahead). Hidden while a sheet is open.
let coachStep = -1;

function coachStart() {
  endWelcome();
  coachStep = 0;
  coachSync();
}

function coachStop() {
  coachStep = -1;
  coachSync();
}

function coachEvent(key) {
  if (coachStep < 0) return;
  const steps = CONFIG.text.tips;
  const idx = steps.findIndex((s) => [].concat(s.done).includes(key));
  if (idx >= coachStep) {
    coachStep = idx + 1;
    if (coachStep >= steps.length) coachStep = -1;
    coachSync();
  }
}

function coachSync() {
  document.querySelectorAll('.tour-focus').forEach((el) => el.classList.remove('tour-focus'));
  const box = $('coach');
  const steps = CONFIG.text.tips;
  if (coachStep < 0 || coachStep >= steps.length || openSheetId || state.mode !== 'create') { box.hidden = true; return; }
  const s = steps[coachStep];
  const target = $(s.target);
  if (target) target.classList.add('tour-focus');
  $('coach-text').textContent = s.text;
  box.hidden = false;
  const top = s.target === 'btn-send';
  box.classList.toggle('top', top);
  // point the caret at the glowing control
  requestAnimationFrame(() => {
    if (!target || box.hidden) return;
    const t = target.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (top) box.style.setProperty('--caret-r', Math.max(14, Math.min(b.width - 14, b.right - (t.left + t.width / 2))) + 'px');
    else box.style.setProperty('--caret-x', Math.max(14, Math.min(b.width - 14, t.left + t.width / 2 - b.left)) + 'px');
  });
}

function bindMakerUI() {
  buildFlowerGrid();
  buildWrapColors();
    buildCardColors();
  buildOccasions();
  syncCardControls();
  syncBar();

  $('btn-flower').addEventListener('click', () => { setMixMode(false); openSheet('sheet-flower'); });
  document.querySelectorAll('.sheet-wrap').forEach(bindSheetDrag);
  $('flower-search').addEventListener('input', refreshFlowerGrid);
  $('btn-mix').addEventListener('click', () => setMixMode(true));
  $('mix-back').addEventListener('click', () => setMixMode(false));
  $('mix-make').addEventListener('click', applyMix);
  $('btn-wrap').addEventListener('click', () => openSheet('sheet-wrap'));
  $('btn-card').addEventListener('click', () => { syncCardControls(); openSheet('sheet-card'); });
  $('btn-send').addEventListener('click', () => { coachEvent('send'); makeLink(); });
  $('fl-prev').addEventListener('click', () => { flowerStep(-1); coachEvent('flower'); });
  $('fl-next').addEventListener('click', () => { flowerStep(1); coachEvent('flower'); });
  $('pal-prev').addEventListener('click', () => { paletteStep(-1); coachEvent('colour'); });
  $('pal-next').addEventListener('click', () => { paletteStep(1); coachEvent('colour'); });
  $('design-prev').addEventListener('click', () => stepDesign(-1));
  $('design-next').addEventListener('click', () => stepDesign(1));
  $('rib-prev').addEventListener('click', () => stepTrim('ribbon', -1));
  $('rib-next').addEventListener('click', () => stepTrim('ribbon', 1));
  $('line-prev').addEventListener('click', () => stepTrim('line', -1));
  $('line-next').addEventListener('click', () => stepTrim('line', 1));
  $('card-on').addEventListener('change', (e) => setCardOn(e.target.checked));
  $('f-occasion').addEventListener('change', () => { ideaIdx = -1; applyIdea(1); });
  $('btn-idea').addEventListener('click', () => applyIdea(1));
  for (const k in FIELD_IDS) $(FIELD_IDS[k]).addEventListener('input', onComposeInput);
  // writing the back note turns the card around so you can see it
  $('f-note').addEventListener('focus', () => { if (state.cardOn) state.cardFlipTarget = 1; });
  $('f-note').addEventListener('blur', () => { state.cardFlipTarget = 0; });
  $('btn-card-done').addEventListener('click', () => closeSheets());
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-share-link').addEventListener('click', shareLink);
  $('btn-open-link').addEventListener('click', () => window.open(lastLink, '_blank', 'noopener'));
  $('btn-shuffle').addEventListener('click', shuffleAll);
  $('btn-help').addEventListener('click', showWelcome);
  $('btn-tour').addEventListener('click', coachStart);
  $('btn-skip-welcome').addEventListener('click', endWelcome);
  $('coach-skip').addEventListener('click', coachStop);
  window.addEventListener('resize', coachSync);
}
