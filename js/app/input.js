// Touch / mouse gestures on the 3D view and all button wiring.
'use strict';

// =======================================================================
// 8. GESTURES & UI EVENTS
// =======================================================================
function bindCanvasGestures() {
  const pointers = new Map();
  let lastPinchDist = 0;
  let lastTapTime = 0;
  let lastTapPos = { x: 0, y: 0 };
  let moved = false;
  let lastMoveTs = 0;
  let smoothVx = 0;
  let smoothVy = 0;

  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    smoothVx = 0;
    smoothVy = 0;
    lastMoveTs = performance.now();
    state.camEaseTimer = 0;
    if (pointers.size === 1) {
      state.isDragging = true;
    } else if (pointers.size === 2) {
      state.isDragging = false;
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.hypot(dx, dy) > 3) {
      if (!moved && state.phase === 'bouquet') hideHint();
      moved = true;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const now = performance.now();
    const dtm = Math.max(0.004, (now - lastMoveTs) * 0.001);
    lastMoveTs = now;

    if (pointers.size === 1) {
      const dYaw = dx * 0.0068;
      const dPitch = dy * 0.0054;
      state.yaw += dYaw;
      state.pitch = clamp(state.pitch + dPitch, -0.68, 0.82);
      smoothVx = lerp(smoothVx, clamp(dYaw / dtm, -5.5, 5.5), 0.45);
      smoothVy = lerp(smoothVy, clamp(dPitch / dtm, -3.5, 3.5), 0.45);
      state.windTarget = clamp((smoothVx + smoothVy * 0.35) * 0.42, -2.2, 2.2);
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 8) {
        state.targetZoom = clamp(state.targetZoom * (dist / lastPinchDist), 0.50, 2.35);
      }
      lastPinchDist = dist;
    }
  });

  function onEnd(e) {
    if (!pointers.has(e.pointerId)) return;
    const wasSingle = pointers.size === 1;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
    if (pointers.size === 0) state.isDragging = false;

    if (wasSingle && moved) {
      if (performance.now() - lastMoveTs > 75) {
        state.yawVel = 0;
        state.pitchVel = 0;
      } else {
        state.yawVel = smoothVx * 0.75;
        state.pitchVel = smoothVy * 0.45;
      }
    }

    if (wasSingle && !moved) {
      if (state.phase === 'wrapped') {
        openGift();
        return;
      }
      if (state.mode === 'receive' && state.phase === 'bouquet') toggleReceiverBar();
      const now = performance.now();
      const dTap = Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y);
      if (now - lastTapTime < 320 && dTap < 36) {
        easeCameraTo(0.08, 0.6);
        state.targetZoom = DEFAULT_ZOOM;
        showToast('View reset', 1100);
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapPos = { x: e.clientX, y: e.clientY };
      }
    }
  }

  canvas.addEventListener('pointerup', onEnd);
  canvas.addEventListener('pointercancel', onEnd);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.targetZoom = clamp(state.targetZoom * (e.deltaY < 0 ? 1.08 : 0.92), 0.50, 2.35);
  }, { passive: false });
}

function bindUIEvents() {
  $('btn-photo').addEventListener('click', capturePhoto);
  $('btn-photo-recv').addEventListener('click', capturePhoto);
  $('btn-photo-download').addEventListener('click', downloadPhoto);
  $('btn-photo-share').addEventListener('click', sharePhoto);
  $('btn-replay').addEventListener('click', replayFromGiftBox);
  $('btn-replay-recv').addEventListener('click', replayFromGiftBox);

  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeSheets()));
  document.querySelectorAll('.sheet-wrap').forEach((w) => {
    w.addEventListener('click', (e) => { if (e.target === w) closeSheets(); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheets();
  });

  if (state.mode === 'create') bindMakerUI();
  bindCanvasGestures();
}
