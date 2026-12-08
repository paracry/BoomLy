// Save photo: renders one high-res frame offscreen, then offers share / download.
'use strict';

// =======================================================================
// 2b. PHOTO EXPORT: offscreen high-res render (9:16 story frame) -> JPEG
// =======================================================================
const PHOTO_W = CONFIG.photo.width;
const PHOTO_H = CONFIG.photo.height;
let photoBlob = null;
let photoUrl = null;

function photoFileName() {
  const who = cleanText(state.card.to, 24).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase();
  return who ? `bouquet-for-${who}.jpg` : 'bouquet.jpg';
}

function capturePhoto() {
  if (!useWebGL || !gl || state.isCapturingPhoto || state.contextLost) return;
  state.isCapturingPhoto = true;
  const flash = $('shutter-flash');
  flash.classList.add('flash-on');
  setTimeout(() => flash.classList.remove('flash-on'), 90);

  // let the flash paint before the heavy render
  setTimeout(() => {
    let pixels = null, w = 0, h = 0;
    try {
      const maxSz = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
      const k = Math.min(1, maxSz / PHOTO_H);
      w = Math.floor(PHOTO_W * k); h = Math.floor(PHOTO_H * k);
      pixels = renderOffscreen(w, h);
    } catch (err) {
      console.error('Photo render error:', err);
    }
    if (!pixels) {
      state.isCapturingPhoto = false;
      showToast('Could not make the photo', 1600);
      return;
    }
    const c2 = document.createElement('canvas');
    c2.width = w; c2.height = h;
    const ctx = c2.getContext('2d');
    const img = ctx.createImageData(w, h);
    const rowBytes = w * 4;
    for (let y = 0; y < h; y++) { // WebGL rows are bottom-up
      img.data.set(pixels.subarray((h - 1 - y) * rowBytes, (h - y) * rowBytes), y * rowBytes);
    }
    ctx.putImageData(img, 0, 0);
    c2.toBlob((blob) => {
      state.isCapturingPhoto = false;
      if (!blob) { showToast('Could not make the photo', 1600); return; }
      photoBlob = blob;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = URL.createObjectURL(blob);
      $('photo-preview').src = photoUrl;
      const file = new File([blob], photoFileName(), { type: 'image/jpeg' });
      const canShareFile = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      $('btn-photo-share').hidden = !canShareFile;
      openSheet('photo-sheet');
    }, 'image/jpeg', 0.94);
  }, 30);
}

function downloadPhoto() {
  if (!photoUrl) return;
  const a = document.createElement('a');
  a.href = photoUrl;
  a.download = photoFileName();
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Photo downloaded', 1400);
}

async function sharePhoto() {
  if (!photoBlob) return;
  const file = new File([photoBlob], photoFileName(), { type: 'image/jpeg' });
  try {
    await navigator.share({ files: [file] });
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    downloadPhoto();
  }
}
