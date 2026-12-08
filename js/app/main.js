// Startup: read the link (receive mode) or start the editor (create mode).
'use strict';

// =======================================================================
// 9. RESIZE, CONTEXT LOSS & STARTUP
// =======================================================================
function handleResize() {
  viewW = window.innerWidth || 390;
  viewH = window.innerHeight || 844;
dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const k = dpr * state.renderScale;
  const w = Math.max(2, Math.floor(viewW * k));
  const h = Math.max(2, Math.floor(viewH * k));
  if (canvas.width !== w || canvas.height !== h || !screenTargets) {
    canvas.width = w;
    canvas.height = h;
    if (useWebGL && gl && !state.contextLost) {
      freeTargets(screenTargets);
      screenTargets = null;
      try {
        screenTargets = allocTargets(w, h);
      } catch (err) {
        console.error(err);
      }
    }
  }
}

function restoreGL() {
  screenTargets = null;
  useWebGL = initWebGL();
  if (!useWebGL) { $('gl-fallback').style.display = 'flex'; return; }
  state.contextLost = false;
  handleResize();
  uploadGiftTextures();
  uploadCardTextures();
  onContextRestored();
}

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();          // tells the browser we want the context back
  state.contextLost = true;
  screenTargets = null;
});
canvas.addEventListener('webglcontextrestored', restoreGL);

function applyCreateUI() {
  setMakerHud(true);
  document.title = CONFIG.text.createTitle;
  fillComposeFields();
  maybeWelcome();
}

function applyReceiveUI() {
  setMakerHud(false);
  document.title = CONFIG.text.surpriseTitle;
  $('btn-send-back').href = replyUrl();
  const t = $('trust-line');
  t.textContent = CONFIG.text.trustLine;
  t.hidden = false;
}

function showBroken() {
  $('broken-title').textContent = CONFIG.text.brokenTitle;
  $('broken-text').textContent = CONFIG.text.brokenText;
  $('broken-make').href = siteRoot();
  $('broken').style.display = 'flex';
  document.title = CONFIG.text.surpriseTitle;
}

function applyGift(gift) {
  state.mode = 'receive';
  state.phase = 'wrapped';
  state.flowerIdx = gift.flowerIdx;
  state.mix = gift.mix || [];
  if (gift.paletteIdx >= 0) {
    state.paletteIdx = gift.paletteIdx;
    state.manualPaletteOverride = true;
  } else {
    state.paletteIdx = FLOWERS[gift.flowerIdx].defaultPalette;
    state.manualPaletteOverride = false;
  }
  state.wrap = gift.wrap;
  state.ribbon = gift.ribbon;
  state.line = gift.line;
  state.cardDesign = gift.cardDesign;
  state.cardColor = gift.cardColor;
  state.cardOn = gift.cardOn;
  state.card = gift.card;
}

async function startEngine() {
  const code = linkCode();
  const onSurprisePage = /\/surprise\/?$/.test(location.pathname.replace(/index\.html$/, ''));
  let gift = null;
  if (code) {
    try { gift = await unpackGift(code); } catch (err) { console.warn('Link could not be read:', err); }
  }
  if ((code !== null && !gift) || (onSurprisePage && !gift)) { showBroken(); return; }

  if (gift) {
    applyGift(gift);
  } else {
    state.mode = 'create';
    state.phase = 'bouquet';
    state.morphElapsed = 0;
    const reply = readReply();               // "Send one back" from a received gift
    if (reply) {
      state.card.to = reply.to;
      state.card.from = reply.from;
      history.replaceState(null, '', siteRoot());
    }
  }

  useWebGL = initWebGL();
  if (!useWebGL) {
    $('gl-fallback').style.display = 'flex';
    return;
  }
  handleResize();
  await loadCardDesigns();
  bindUIEvents();
  renderGiftTextures();
  renderCardTextures();
  refreshColorLUT();
  uploadLut();
  requestBouquet(state.mode === 'create');
  if (state.mode === 'create') applyCreateUI();
  else applyReceiveUI();
  requestAnimationFrame(animate);
}

window.addEventListener('resize', handleResize);
window.addEventListener('hashchange', () => location.reload());
if (document.readyState === 'complete') {
  startEngine();
} else {
  window.addEventListener('load', startEngine);
}
