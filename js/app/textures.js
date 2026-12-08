// Card front/back, gift tag and box-front textures (drawn on 2D canvases).
// Card decoration comes from cards/<id>.js; the text layout is shared and lives here.
'use strict';

const CARD_TEX_W = 1024;
const CARD_TEX_H = 680;
const CARD_TEX_SCALE = 2.0;
const SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, "Times New Roman", serif';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
const cardFrontCanvas = makeCanvas(CARD_TEX_W * CARD_TEX_SCALE, CARD_TEX_H * CARD_TEX_SCALE);
const cardBackCanvas = makeCanvas(CARD_TEX_W * CARD_TEX_SCALE, CARD_TEX_H * CARD_TEX_SCALE);
const cardFrontCtx = cardFrontCanvas.getContext('2d');
const cardBackCtx = cardBackCanvas.getContext('2d');
const giftTagCanvas = makeCanvas(512, 256);
const giftTagCtx = giftTagCanvas.getContext('2d');
const giftFrontCanvas = makeCanvas(512, 512);
const giftFrontCtx = giftFrontCanvas.getContext('2d');

// ---------------------------------------------------------------------------------------
// Card design registry (cards/<id>.js call BoomCards.design)
// ---------------------------------------------------------------------------------------
const BoomCards = {
  designs: {},
  design(def) {
    if (CARD_DESIGN_INDEX[def.id] === undefined) { console.warn('Card design "' + def.id + '" is not in cards/manifest.js'); return; }
    def.layout = def.layout || {};
    this.designs[def.id] = def;
  }
};

function loadCardDesigns() {
  return Promise.all(CARD_DESIGNS.map((d) => new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'cards/' + d.id + '.js';
    s.onload = resolve;
    s.onerror = () => { console.warn('Could not load cards/' + d.id + '.js'); resolve(); };
    document.head.appendChild(s);
  })));
}

// ---------------------------------------------------------------------------------------
// Drawing helpers given to card designs as `U`
// ---------------------------------------------------------------------------------------
const CardKit = {
  rng: createRng,
  paper(ctx, w, h, C) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.08, w * 0.5, h * 0.5, w * 0.68);
    bg.addColorStop(0, C.paperCenter);
    bg.addColorStop(1, C.paper);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(7711);
    ctx.lineWidth = 1;
    const dark = C.light ? 'rgba(80,60,40,0.05)' : 'rgba(0,0,0,0.24)';
    const lite = C.light ? 'rgba(255,255,255,0.08)' : 'rgba(255,240,220,0.035)';
    for (let i = 0; i < 1400; i++) {
      const x = rng() * w, y = rng() * h, len = 4 + rng() * 14, ang = rng() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? dark : lite;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  },
  frame(ctx, w, h, C, pad = 26, width = 2.6, r = 16) {
    ctx.save();
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = width;
    ctx.globalAlpha = 0.88;
    const bw = w - pad * 2, bh = h - pad * 2;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + bw - r, pad);
    ctx.quadraticCurveTo(pad + bw, pad, pad + bw, pad + r);
    ctx.lineTo(pad + bw, pad + bh - r);
    ctx.quadraticCurveTo(pad + bw, pad + bh, pad + bw - r, pad + bh);
    ctx.lineTo(pad + r, pad + bh);
    ctx.quadraticCurveTo(pad, pad + bh, pad, pad + bh - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  },
  leaf(ctx, x, y, size, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.32, size, 0);
    ctx.quadraticCurveTo(size * 0.5, size * 0.32, 0, 0);
    ctx.fill();
    ctx.restore();
  },
  heart(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    const s = size / 32;
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-18, 2, -20, -14, -9, -17);
    ctx.bezierCurveTo(-3, -18.5, 0, -12, 0, -9);
    ctx.bezierCurveTo(0, -12, 3, -18.5, 9, -17);
    ctx.bezierCurveTo(20, -14, 18, 2, 0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  star(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.38 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  motif(ctx, cx, cy, scale, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-13, 1, -12, -18, 0, -26);
    ctx.bezierCurveTo(12, -18, 13, 1, 0, 11);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 10); ctx.bezierCurveTo(-20, 3, -22, -14, -10, -21);
    ctx.moveTo(2, 10); ctx.bezierCurveTo(20, 3, 22, -14, 10, -21);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 11); ctx.lineTo(0, 32);
    ctx.moveTo(0, 26); ctx.quadraticCurveTo(-12, 22, -15, 14);
    ctx.moveTo(0, 26); ctx.quadraticCurveTo(12, 22, 15, 14);
    ctx.stroke();
    ctx.restore();
  }
};

function drawPinkHeart(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 32;
  ctx.scale(s, s);
  const grad = ctx.createRadialGradient(-5, -8, 2, 0, 0, 22);
  grad.addColorStop(0, '#ffb3d9');
  grad.addColorStop(0.45, '#ff5fa2');
  grad.addColorStop(1, '#e11d74');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-18, 2, -20, -14, -9, -17);
  ctx.bezierCurveTo(-3, -18.5, 0, -12, 0, -9);
  ctx.bezierCurveTo(0, -12, 3, -18.5, 9, -17);
  ctx.bezierCurveTo(20, -14, 18, 2, 0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-7, -9.5, 4.2, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Word-wrap `text` into at most `maxLines` lines that fit `maxW`, shrinking the font as needed.
function fitText(ctx, text, maxW, maxLines, startPx, minPx, weight = 'italic 600') {
  const words = text.split(' ').filter(Boolean);
  for (let px = startPx; px >= minPx; px -= 2) {
    ctx.font = `${weight} ${px}px ${SERIF}`;
    const lines = [];
    let line = '';
    for (const w of words) {
      const tryLine = line ? `${line} ${w}` : w;
      if (ctx.measureText(tryLine).width <= maxW) { line = tryLine; continue; }
      if (line) lines.push(line);
      if (ctx.measureText(w).width <= maxW) { line = w; continue; }
      let chunk = '';
      for (const ch of Array.from(w)) {
        if (ctx.measureText(chunk + ch).width > maxW && chunk) { lines.push(chunk); chunk = ch; }
        else chunk += ch;
      }
      line = chunk;
    }
    if (line) lines.push(line);
    const ok = lines.length <= maxLines;
    if (ok || px - 2 < minPx) {
      if (!ok) {
        lines.length = maxLines;
        let last = lines[maxLines - 1];
        while (last.length > 1 && ctx.measureText(last + '\u2026').width > maxW) last = Array.from(last).slice(0, -1).join('');
        lines[maxLines - 1] = last + '\u2026';
      }
      return { lines, px };
    }
  }
  return { lines: [text], px: minPx };
}

function drawLines(ctx, fit, cx, cy, lineH) {
  const top = cy - ((fit.lines.length - 1) * lineH) / 2;
  fit.lines.forEach((ln, i) => ctx.fillText(ln, cx, top + i * lineH, CARD_TEX_W - 100));
}

function currentCardLook() {
  const design = BoomCards.designs[CARD_DESIGNS[state.cardDesign].id] || BoomCards.designs.classic || null;
  return { design, C: CARD_COLORS[state.cardColor] };
}

// Draws one card face at 1024 x 680 logical size (the caller sets the scale).
function drawCardFace(ctx, side, design, C, card, isCreate) {
  const w = CARD_TEX_W, h = CARD_TEX_H;
  if (design) design[side](ctx, w, h, C, CardKit);
  else CardKit.paper(ctx, w, h, C);
  const L = (design && design.layout) || {};
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (side === 'front') {
    const msg = card.msg || (isCreate ? 'Your message goes here' : '');
    if (msg) {
      ctx.fillStyle = C.ink;
      ctx.globalAlpha = card.msg ? 1 : (C.light ? 0.66 : 0.42);
      const fit = fitText(ctx, msg, w - 170, 3, 68, 38);
      ctx.font = `italic 600 ${fit.px}px ${SERIF}`;
      drawLines(ctx, fit, w * 0.5, L.msgY || (fit.lines.length >= 3 ? 262 : 274), fit.px * 1.16);
      ctx.globalAlpha = 1;
    }
    const nameText = card.to || (isCreate ? 'Their name' : '');
    if (nameText) {
      const heartSize = 70, gap = 22;
      let namePx = 116;
      ctx.font = `italic 700 ${namePx}px ${SERIF}`;
      while (namePx > 54 && ctx.measureText(nameText).width + gap + heartSize > w - 150) {
        namePx -= 4;
        ctx.font = `italic 700 ${namePx}px ${SERIF}`;
      }
      const textW = Math.min(ctx.measureText(nameText).width, w - 150 - gap - heartSize);
      const startX = (w - (textW + gap + heartSize)) * 0.5;
      const nameY = L.nameY || 488;
      ctx.fillStyle = C.nameInk;
      ctx.globalAlpha = card.to ? 1 : (C.light ? 0.66 : 0.42);
      ctx.textAlign = 'left';
      ctx.fillText(nameText, startX, nameY, textW);
      ctx.globalAlpha = 1;
      drawPinkHeart(ctx, startX + textW + gap + heartSize * 0.5, nameY - 4, heartSize);
    }
    if (card.from) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = C.sigInk;
      ctx.font = `italic 600 42px ${SERIF}`;
      ctx.fillText(`\u2014 ${card.from}`, w - 64, h - 46, w * (L.sigX || 0.6));
    }
  } else {
    if (card.note) {
      ctx.fillStyle = C.nameInk;
      const fit = fitText(ctx, card.note, w - 170, 4, 84, 38, 'italic 700');
      ctx.font = `italic 700 ${fit.px}px ${SERIF}`;
      drawLines(ctx, fit, w * 0.5, 360, fit.px * 1.2);
    } else {
      ctx.fillStyle = C.sigInk;
      ctx.font = `italic 600 48px ${SERIF}`;
      ctx.fillText('made with love', w * 0.5, 360);
    }
  }
}

// sides: 'both' (default), 'front' or 'back' — typing only redraws the face being written on
function renderCardTextures(sides = 'both') {
  const { design, C } = currentCardLook();
  const isCreate = state.mode === 'create';
  for (const [ctx, side] of [[cardFrontCtx, 'front'], [cardBackCtx, 'back']]) {
    if (sides !== 'both' && sides !== side) continue;
    ctx.setTransform(CARD_TEX_SCALE, 0, 0, CARD_TEX_SCALE, 0, 0);
    drawCardFace(ctx, side, design, C, state.card, isCreate);
  }
  uploadCardTextures(sides);
}

function renderGiftTextures() {
  // --- GIFT TAG ("For <name>") ---
  const gt = giftTagCtx;
  const grad = gt.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#f6e2ab');
  grad.addColorStop(0.5, '#dcb769');
  grad.addColorStop(1, '#b98f44');
  gt.fillStyle = grad;
  gt.fillRect(0, 0, 512, 256);
  gt.strokeStyle = 'rgba(40, 26, 10, 0.45)';
  gt.lineWidth = 4;
  gt.strokeRect(16, 16, 480, 224);
  gt.fillStyle = 'rgba(40, 26, 10, 0.55)';
  gt.beginPath(); gt.arc(56, 128, 14, 0, Math.PI * 2); gt.fill();
  gt.fillStyle = '#1b1208';
  gt.textAlign = 'center';
  gt.textBaseline = 'middle';
  const tagText = state.card.to ? `For ${state.card.to}` : 'For you';
  let px = 58;
  gt.font = `italic 600 ${px}px ${SERIF}`;
  while (px > 26 && gt.measureText(tagText).width > 400) {
    px -= 2;
    gt.font = `italic 600 ${px}px ${SERIF}`;
  }
  gt.fillText(tagText, 276, 132, 410);

  // --- GIFT BOX FRONT FACE (foil-stamped "tap to open" on midnight velvet) ---
  const gf = giftFrontCtx;
  const vGrad = gf.createRadialGradient(256, 230, 30, 256, 256, 320);
  vGrad.addColorStop(0, '#171a2a');
  vGrad.addColorStop(1, '#08090f');
  gf.fillStyle = vGrad;
  gf.fillRect(0, 0, 512, 512);
  const vRng = createRng(9921);
  for (let i = 0; i < 900; i++) {
    gf.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.18)';
    gf.fillRect(vRng() * 512, vRng() * 512, 2, 2);
  }
  gf.strokeStyle = 'rgba(232, 198, 124, 0.32)';
  gf.lineWidth = 3;
  gf.strokeRect(24, 24, 464, 464);
  gf.strokeStyle = 'rgba(232, 198, 124, 0.16)';
  gf.lineWidth = 1.5;
  gf.strokeRect(36, 36, 440, 440);
  const foil = gf.createLinearGradient(140, 200, 420, 320);
  foil.addColorStop(0, '#f9e7b6');
  foil.addColorStop(0.5, '#e8c474');
  foil.addColorStop(1, '#fff2cf');
  gf.fillStyle = foil;
  gf.textAlign = 'center';
  gf.textBaseline = 'middle';
  gf.shadowColor = 'rgba(245, 210, 128, 0.55)';
  gf.shadowBlur = 18;
  // two lines, kept to the right of the vertical ribbon
  const words = CONFIG.text.tapToOpen.split(' ');
  const first = words.shift(), rest = words.join(' ');
  gf.font = `italic 700 104px ${SERIF}`;
  gf.fillText(first, 318, rest ? 232 : 262, 250);
  if (rest) {
    gf.font = `italic 600 54px ${SERIF}`;
    gf.fillText(rest, 318, 318, 250);
  }
  gf.shadowBlur = 0;
  uploadGiftTextures();
}
