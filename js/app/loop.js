// Gift opening, adaptive quality and the animation loop.
'use strict';

// =======================================================================
// 7. GIFT OPENING & ZERO AUTO-ROTATION FRICTION LOOP
// =======================================================================
let openHudTimer = null;
let recvTimers = [];

function setMakerHud(visible) {
  for (const id of ['hud-top', 'hud-bottom', 'main-pills']) $(id).classList.toggle('hud-hidden', !visible);
}

function toggleReceiverBar() {
  $('recv-bar').classList.toggle('visible');
}

function openGift() {
  if (state.phase !== 'wrapped') return;
  state.phase = 'opening';
  state.openElapsed = 0;
  state.targetZoom = DEFAULT_ZOOM;
  easeCameraTo(0.08, 0.90);
  $('trust-line').hidden = true;
  // a little tap on Android phones (iPhone browsers don't allow vibration)
  if (navigator.vibrate && CONFIG.vibrateOnOpen.length) { try { navigator.vibrate(CONFIG.vibrateOnOpen); } catch (_) {} }

  clearTimeout(openHudTimer);
  if (state.mode === 'create') {
    openHudTimer = setTimeout(() => { if (state.phase !== 'wrapped') setMakerHud(true); }, 1350);
  } else {
    recvTimers.forEach(clearTimeout);
    const done = Math.round(state.openDuration * 1000);
    recvTimers = [
      setTimeout(() => {
        if (state.phase === 'wrapped') return;
if (state.cardOn && state.card.note) showHint(CONFIG.text.receiverHintNote, 0);   // until they spin it
        else showHint(CONFIG.text.receiverHint, 4200);
      }, done + 1200),
      setTimeout(() => { if (state.phase !== 'wrapped') $('recv-bar').classList.add('visible'); }, done + 2600)
    ];
  }
  resetPerfProbe();
}

function replayFromGiftBox() {
  clearTimeout(openHudTimer);
  recvTimers.forEach(clearTimeout);
  closeSheets(true);
  hideHint();
  state.phase = 'wrapped';
  state.openElapsed = 0;
  state.morphElapsed = state.morphDuration;
  state.yaw = 0.24;
  state.pitch = 0.12;
  state.yawVel = 0;
  state.pitchVel = 0;
  state.camEaseTimer = 0;
  state.wind = 0;
  state.windTarget = 0;
  state.rattleTime = 0;
  state.rattleScale = 1.0;
  state.zoom = DEFAULT_ZOOM;
  state.targetZoom = DEFAULT_ZOOM;
  setMakerHud(false);
  $('recv-bar').classList.remove('visible');
  $('trust-line').hidden = state.mode !== 'receive';
  $('toast').style.display = 'none';
}

// Adaptive quality: only if a phone can't hold ~38 fps do we lower the render resolution
const perf = { frames: 0, time: 0, skip: 30, checks: 0 };
function resetPerfProbe() { perf.frames = 0; perf.time = 0; perf.skip = 30; }
function probePerf(rawDt) {
  if (perf.checks >= 3 || state.phase !== 'bouquet' || state.morphElapsed < state.morphDuration || document.hidden) return;
  if (!streamSettled()) { perf.frames = 0; perf.time = 0; perf.skip = 30; return; }   // not while the bouquet is still building
  if (perf.skip > 0) { perf.skip--; return; }
  perf.frames++;
  perf.time += rawDt;
  if (perf.frames < 90) return;
  const avg = perf.time / perf.frames;
  perf.frames = 0;
  perf.time = 0;
  if (avg > 1 / 38 && state.renderScale > 0.6) {
    state.renderScale = Math.max(0.6, state.renderScale * 0.82);
    perf.checks++;
    handleResize();
  } else {
    perf.checks = 3;
  }
}

// While a sheet is open, frame the part it is about (flower heads, wrap, or the card) in the space
// between the top bar and the sheet's top edge. Follows the sheet live while it is dragged.
const FOCUS_BOX = {
  flowers: { c: [0.0, 0.46, 0.0], half: [0.64, 0.34] },
  wrap:    { c: [0.0, -0.40, 0.12], half: [0.52, 0.50] },
  card:    { c: [CARD_POS[0], CARD_POS[1] + 0.02, CARD_POS[2]], half: [0.29, 0.19] }
};
function updateFraming(dt) {
  let tx = 0, ty = 0;
  const box = state.focus && FOCUS_BOX[state.focus];
  const sheetTop = box ? sheetTopPx() : null;
  if (box && sheetTop !== null) {
    const H = viewH, aspect = viewW / Math.max(1, viewH);
    const vv = window.visualViewport;
    let top = $('hud-top').getBoundingClientRect().bottom + 8;
    let bot = sheetTop - 8;
    if (vv) { top = Math.max(top, vv.offsetTop + 8); bot = Math.min(bot, vv.offsetTop + vv.height - 8); }
    if (bot - top < 60) bot = top + 60;
    const yTop = 1 - (2 * top) / H, yBot = 1 - (2 * bot) / H;
    const bandC = (yTop + yBot) * 0.5, bandHalf = (yTop - yBot) * 0.5;
    // the focus point as the shaders see it (rotate, then perspective)
    const yaw = state.camEaseTimer > 0 ? state.camTargetYaw : state.yaw;
    const pitch = state.camEaseTimer > 0 ? state.camTargetPitch : state.pitch;
    const [cx, cy, cz] = box.c;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const x1 = cx * cyw + cz * syw, z1 = -cx * syw + cz * cyw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y2 = cy * cp - z1 * sp, z2 = cy * sp + z1 * cp;
    const f = 1.98 / Math.max(0.45, 2.65 - z2);
    const zoom = clamp(Math.min((bandHalf * 0.9) / (box.half[1] * f), (0.94 * aspect) / (box.half[0] * f)), 0.5, 2.35);
    state.targetZoom = zoom;
    // pan so the focus lands in the middle of the free band (computed for the zoom we are heading to)
    tx = -(x1 * zoom * f) / aspect;
    ty = bandC - (y2 * zoom + 0.05) * f;
  }
  const k = 1.0 - Math.exp(-dt * 9.0);
  state.panX = lerp(state.panX, tx, k);
  state.panY = lerp(state.panY, ty, k);
  if (Math.abs(state.panX) < 1e-4 && !box) state.panX = 0;
  if (Math.abs(state.panY) < 1e-4 && !box) state.panY = 0;
}

let lastTs = 0;
function animate(ts) {
  if (!lastTs) lastTs = ts;
  const rawDt = (ts - lastTs) * 0.001;
  const dt = Math.min(rawDt, 0.05);
  lastTs = ts;
  state.simTime += dt;
  probePerf(rawDt);
  tickStream(rawDt);     // uploads, piece timing, palette swap, clean-up of the folded bouquet
  perfFrame(rawDt, ts);

  if (state.phase === 'opening') {
    state.openElapsed += dt;
    if (state.openElapsed >= state.openDuration) {
      state.phase = 'bouquet';
      state.morphElapsed = state.morphDuration;
    }
  } else if (state.phase === 'bouquet' && state.morphElapsed < state.morphDuration) {
    state.morphElapsed = Math.min(state.morphDuration, state.morphElapsed + dt);
  }

  if (!state.isDragging) {
    if (state.camEaseTimer > 0) {
      state.camEaseTimer = Math.max(0, state.camEaseTimer - dt);
      const damp = 1.0 - Math.exp(-dt * 6.8);
      state.yaw = lerp(state.yaw, state.camTargetYaw, damp);
      state.pitch = lerp(state.pitch, state.camTargetPitch, damp);
      state.yawVel = 0;
      state.pitchVel = 0;
    } else {
      const friction = 1.0 - Math.exp(-dt * 4.5);
      state.yawVel = lerp(state.yawVel, 0, friction);
      state.pitchVel = lerp(state.pitchVel, 0, friction);
      if (Math.abs(state.yawVel) < 0.002) state.yawVel = 0;
      if (Math.abs(state.pitchVel) < 0.002) state.pitchVel = 0;
      state.yaw += state.yawVel * dt;
      state.pitch = clamp(state.pitch + state.pitchVel * dt, -0.68, 0.82);
    }
    state.windTarget = clamp(state.yawVel * 0.48, -2.2, 2.2);
  } else {
    state.windTarget = lerp(state.windTarget, 0, 1.0 - Math.exp(-dt * 9.0));
  }

  const windRate = Math.abs(state.windTarget) > Math.abs(state.wind) ? 11.0 : 3.6;
  state.wind = lerp(state.wind, state.windTarget, 1.0 - Math.exp(-dt * windRate));
  if (Math.abs(state.wind) < 0.001) state.wind = 0;

  if (state.phase === 'wrapped') {
    const boxIdle = !state.isDragging && Math.abs(state.yawVel) < 0.08 && Math.abs(state.pitchVel) < 0.08;
    if (boxIdle) {
      state.rattleTime += dt;
      state.rattleScale = lerp(state.rattleScale, 1.0, 1.0 - Math.exp(-dt * 5.0));
    } else {
      state.rattleScale = lerp(state.rattleScale, 0.0, 1.0 - Math.exp(-dt * 14.0));
    }
  }

  updateFraming(dt);
  state.cardFlip = lerp(state.cardFlip, state.cardFlipTarget, 1.0 - Math.exp(-dt * 6.5));
  if (Math.abs(state.cardFlip - state.cardFlipTarget) < 0.001) state.cardFlip = state.cardFlipTarget;
  state.zoom = lerp(state.zoom, state.targetZoom, 1.0 - Math.exp(-dt * 9.0));

  if (useWebGL && !state.contextLost && !state.isCapturingPhoto) renderWebGL();
  requestAnimationFrame(animate);
}
