// WebGL2 engine: programs, buffers, render targets, glow pass and the per-frame scene draw.
'use strict';

// =======================================================================
// 6. WEBGL2 ENGINE: SHAKING GIFT + FLOATING/BREEZE BOUQUET + PNG SUPPORT
// =======================================================================
const canvas = $('scene-canvas');
let gl = null;
let useWebGL = false;
let viewW = window.innerWidth || 390;
let viewH = window.innerHeight || 844;
const MAX_DPR = 2.0;      // sharper than this is invisible on phones but costs a lot of drawing
let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

let progSolid = null, progPts = null, progLine = null, progDust = null, progAir = null;
let progBright = null, progBlur = null, progComp = null, vaoPost = null;
let screenTargets = null;
let vaoCard = null, vaoGift = null, vaoAir = null, texLut = null;
let texCardFront = null, texCardBack = null, texGiftTag = null, texBoxFront = null;
const uLoc = {};
let viewPan = [0, 0];    // set per frame: framing offset on screen (none for photos)

const AIR_STRIDE      = 9;  // corner(2) + origin(3) + params(4: size, speed, phase, tintMix)
const AIR_PETAL_COUNT = 58;

function buildAirbornePetalsMesh() {
  const rng = createRng(88421);
  const verts = new Float32Array(AIR_PETAL_COUNT * 6 * AIR_STRIDE);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  let o = 0;
  for (let i = 0; i < AIR_PETAL_COUNT; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 0.42 + Math.sqrt(rng()) * 0.96;
    const ox = Math.cos(ang) * rad;
    const oy = (rng() * 2 - 1) * 1.15;
    const oz = Math.sin(ang) * rad * 0.88;
    const size = 0.022 + rng() * 0.024;
    const speed = 0.055 + rng() * 0.075;
    const phase = rng() * Math.PI * 2;
    const tintMix = rng();
    for (let c = 0; c < 6; c++) {
      verts[o++] = corners[c][0];
      verts[o++] = corners[c][1];
      verts[o++] = ox;
      verts[o++] = oy;
      verts[o++] = oz;
      verts[o++] = size;
      verts[o++] = speed;
      verts[o++] = phase;
      verts[o++] = tintMix;
    }
  }
  return verts;
}
const airPetalMeshData = buildAirbornePetalsMesh();
const airPetalVertCount = AIR_PETAL_COUNT * 6;

function compileShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log);
  }
  return s;
}

function createProgram(vs, fs) {
  const p = gl.createProgram();
  const v = compileShader(gl.VERTEX_SHADER, vs);
  const f = compileShader(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error(log);
  }
  return p;
}

function uploadTex(tex, srcCanvas) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) {
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
}

function uploadCardTextures(sides = 'both') {
  if (!useWebGL || !gl || !texCardFront) return;
  if (sides !== 'back') uploadTex(texCardFront, cardFrontCanvas);
  if (sides !== 'front') uploadTex(texCardBack, cardBackCanvas);
}

function uploadGiftTextures() {
  if (!useWebGL || !gl || !texGiftTag) return;
  uploadTex(texGiftTag, giftTagCanvas);
  uploadTex(texBoxFront, giftFrontCanvas);
}

function initWebGL() {
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    if (!gl) return false;

      const { solidVS, solidFS, ptsVS, ptsFS, lineVS, lineFS, dustVS, dustFS, airVS, airFS, postVS, brightFS, blurFS, compositeFS } = buildShaderSources();

    progSolid = createProgram(solidVS, solidFS);
    progPts   = createProgram(ptsVS, ptsFS);
    progLine  = createProgram(lineVS, lineFS);
    progDust  = createProgram(dustVS, dustFS);
    progAir   = createProgram(airVS, airFS);
    progBright = createProgram(postVS, brightFS);
    progBlur   = createProgram(postVS, blurFS);
    progComp   = createProgram(postVS, compositeFS);
    vaoPost = gl.createVertexArray();

    uLoc.brSrc = gl.getUniformLocation(progBright, 'uSrc');
    uLoc.brTexel = gl.getUniformLocation(progBright, 'uTexel');
    uLoc.brThresh = gl.getUniformLocation(progBright, 'uThresh');
    uLoc.blSrc = gl.getUniformLocation(progBlur, 'uSrc');
    uLoc.blDir = gl.getUniformLocation(progBlur, 'uDir');
    uLoc.cScene = gl.getUniformLocation(progComp, 'uScene');
    uLoc.cB1 = gl.getUniformLocation(progComp, 'uB1');
    uLoc.cB2 = gl.getUniformLocation(progComp, 'uB2');
    uLoc.cBgIn = gl.getUniformLocation(progComp, 'uBgInner');
    uLoc.cBgOut = gl.getUniformLocation(progComp, 'uBgOuter');
    uLoc.cBloom = gl.getUniformLocation(progComp, 'uBloomStr');
    uLoc.cAspect = gl.getUniformLocation(progComp, 'uAspect');
    uLoc.pPx     = gl.getUniformLocation(progPts, 'uPxScale');
    uLoc.pLut    = gl.getUniformLocation(progPts, 'uLut');
    uLoc.lAlpha  = gl.getUniformLocation(progLine, 'uLineAlpha');
    uLoc.dPx     = gl.getUniformLocation(progDust, 'uPxScale');

    uLoc.sAspect = gl.getUniformLocation(progSolid, 'uAspect');
    uLoc.sTime   = gl.getUniformLocation(progSolid, 'uTime');
    uLoc.sYaw    = gl.getUniformLocation(progSolid, 'uYaw');
    uLoc.sPitch  = gl.getUniformLocation(progSolid, 'uPitch');
    uLoc.sZoom   = gl.getUniformLocation(progSolid, 'uZoom');
    uLoc.sMode   = gl.getUniformLocation(progSolid, 'uObjectMode');
    uLoc.sReveal = gl.getUniformLocation(progSolid, 'uReveal');
    uLoc.sTexF   = gl.getUniformLocation(progSolid, 'uTexFront');
    uLoc.sTexB   = gl.getUniformLocation(progSolid, 'uTexBack');
    uLoc.sTexT   = gl.getUniformLocation(progSolid, 'uTexTag');
    uLoc.sTexBF  = gl.getUniformLocation(progSolid, 'uTexBoxFront');
    uLoc.sBounce = gl.getUniformLocation(progSolid, 'uBounceTint');
    uLoc.sEdge   = gl.getUniformLocation(progSolid, 'uEdgeColor');
    uLoc.sWind   = gl.getUniformLocation(progSolid, 'uWind');
    uLoc.sRatT   = gl.getUniformLocation(progSolid, 'uRattleTime');
    uLoc.sRatS   = gl.getUniformLocation(progSolid, 'uRattleScale');

    uLoc.pAspect = gl.getUniformLocation(progPts, 'uAspect');
    uLoc.pDpr    = gl.getUniformLocation(progPts, 'uDpr');
    uLoc.pTime   = gl.getUniformLocation(progPts, 'uTime');
    uLoc.pYaw    = gl.getUniformLocation(progPts, 'uYaw');
    uLoc.pPitch  = gl.getUniformLocation(progPts, 'uPitch');
    uLoc.pZoom   = gl.getUniformLocation(progPts, 'uZoom');
    uLoc.pBloom  = gl.getUniformLocation(progPts, 'uBloomProg');
    uLoc.pWind   = gl.getUniformLocation(progPts, 'uWind');

    uLoc.lAspect = gl.getUniformLocation(progLine, 'uAspect');
    uLoc.lTime   = gl.getUniformLocation(progLine, 'uTime');
    uLoc.lYaw    = gl.getUniformLocation(progLine, 'uYaw');
    uLoc.lPitch  = gl.getUniformLocation(progLine, 'uPitch');
    uLoc.lZoom   = gl.getUniformLocation(progLine, 'uZoom');
    uLoc.lBloom  = gl.getUniformLocation(progLine, 'uBloomProg');
    uLoc.lWind   = gl.getUniformLocation(progLine, 'uWind');

    uLoc.dAspect = gl.getUniformLocation(progDust, 'uAspect');
    uLoc.dDpr    = gl.getUniformLocation(progDust, 'uDpr');
    uLoc.dTime   = gl.getUniformLocation(progDust, 'uTime');
    uLoc.dYaw    = gl.getUniformLocation(progDust, 'uYaw');
    uLoc.dPitch  = gl.getUniformLocation(progDust, 'uPitch');
    uLoc.dZoom   = gl.getUniformLocation(progDust, 'uZoom');
    uLoc.dBurst  = gl.getUniformLocation(progDust, 'uBurstProg');

    uLoc.aAspect = gl.getUniformLocation(progAir, 'uAspect');
    uLoc.aTime   = gl.getUniformLocation(progAir, 'uTime');
    uLoc.aYaw    = gl.getUniformLocation(progAir, 'uYaw');
    uLoc.aPitch  = gl.getUniformLocation(progAir, 'uPitch');
    uLoc.aZoom   = gl.getUniformLocation(progAir, 'uZoom');
    uLoc.aBloom  = gl.getUniformLocation(progAir, 'uBloomProg');
    uLoc.aWind   = gl.getUniformLocation(progAir, 'uWind');
    uLoc.aColA   = gl.getUniformLocation(progAir, 'uPetalColA');
    uLoc.aColB   = gl.getUniformLocation(progAir, 'uPetalColB');

    uLoc.sPan = gl.getUniformLocation(progSolid, 'uPan');
    uLoc.pPan = gl.getUniformLocation(progPts, 'uPan');
    uLoc.lPan = gl.getUniformLocation(progLine, 'uPan');
    uLoc.dPan = gl.getUniformLocation(progDust, 'uPan');
    uLoc.aPan = gl.getUniformLocation(progAir, 'uPan');
    uLoc.sFlip = gl.getUniformLocation(progSolid, 'uCardFlip');
    uLoc.sCardC = gl.getUniformLocation(progSolid, 'uCardCenter');
    uLoc.sCardLight = gl.getUniformLocation(progSolid, 'uCardLight');

    function setupSolidVAO(data) {
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const stride = MESH_STRIDE * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 24);
      gl.bindVertexArray(null);
      return vao;
    }

    vaoCard = setupSolidVAO(cardMeshData);
    vaoGift = setupSolidVAO(giftMeshData);

    texLut = gl.createTexture();

    const vboAir = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboAir);
    gl.bufferData(gl.ARRAY_BUFFER, airPetalMeshData, gl.STATIC_DRAW);
    vaoAir = gl.createVertexArray();
    gl.bindVertexArray(vaoAir);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, AIR_STRIDE * 4, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, AIR_STRIDE * 4, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, AIR_STRIDE * 4, 20);
    gl.bindVertexArray(null);

    texCardFront = gl.createTexture();
    texCardBack = gl.createTexture();
    texGiftTag = gl.createTexture();
    texBoxFront = gl.createTexture();
    return true;
  } catch (err) {
    console.error('WebGL2 init error:', err);
    gl = null;
    return false;
  }
}

// ---------------- Render targets ----------------
function makeColorTarget(w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo, w, h };
}

function allocTargets(w, h) {
  const scene = makeColorTarget(w, h);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    throw new Error('Scene framebuffer incomplete');
  }
  const w4 = Math.max(1, Math.ceil(w / 4)), h4 = Math.max(1, Math.ceil(h / 4));
  const w8 = Math.max(1, Math.ceil(w / 8)), h8 = Math.max(1, Math.ceil(h / 8));
  const t = {
    w, h, scene, depth,
    b1a: makeColorTarget(w4, h4), b1b: makeColorTarget(w4, h4),
    b2a: makeColorTarget(w8, h8), b2b: makeColorTarget(w8, h8)
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return t;
}

function freeTargets(t) {
  if (!t || !gl) return;
  for (const k of ['scene', 'b1a', 'b1b', 'b2a', 'b2b']) {
    gl.deleteTexture(t[k].tex);
    gl.deleteFramebuffer(t[k].fbo);
  }
  gl.deleteRenderbuffer(t.depth);
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function postPass(prog, target) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
  gl.useProgram(prog);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Full frame: scene -> bloom chain -> composite (to screen or to an offscreen target)
function renderFrame(t, out, outW, outH, aspect, dprEff, pxScale) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.scene.fbo);
  gl.viewport(0, 0, t.w, t.h);
  drawScene(aspect, dprEff, pxScale);

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.depthMask(false);
  gl.bindVertexArray(vaoPost);
  gl.activeTexture(gl.TEXTURE0);

  // bright pass (4-tap, quarter res)
  gl.viewport(0, 0, t.b1a.w, t.b1a.h);
  gl.useProgram(progBright);
  gl.uniform1i(uLoc.brSrc, 0);
  gl.uniform2f(uLoc.brTexel, 1 / t.w, 1 / t.h);
  gl.uniform1f(uLoc.brThresh, 0.62);
  gl.bindTexture(gl.TEXTURE_2D, t.scene.tex);
  postPass(progBright, t.b1a);

  gl.useProgram(progBlur);
  gl.uniform1i(uLoc.blSrc, 0);
  const blur = (src, dst, dx, dy) => {
    gl.viewport(0, 0, dst.w, dst.h);
    gl.uniform2f(uLoc.blDir, dx / src.w, dy / src.h);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    postPass(progBlur, dst);
  };
  blur(t.b1a, t.b1b, 1, 0);
  blur(t.b1b, t.b1a, 0, 1);
  blur(t.b1a, t.b2b, 1, 0);   // downsample + wide blur
  blur(t.b2b, t.b2a, 0, 1);
  blur(t.b2a, t.b2b, 1.6, 0);
  blur(t.b2b, t.b2a, 0, 1.6);

  // composite
  const pal = PALETTES[state.paletteIdx];
  const dot = hexToRgb(pal.dot);
  gl.viewport(0, 0, outW, outH);
  gl.useProgram(progComp);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.scene.tex); gl.uniform1i(uLoc.cScene, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.b1a.tex);   gl.uniform1i(uLoc.cB1, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.b2a.tex);   gl.uniform1i(uLoc.cB2, 2);
  gl.uniform3f(uLoc.cBgIn, 0.030 + dot[0] * 0.050, 0.026 + dot[1] * 0.040, 0.040 + dot[2] * 0.055);
  gl.uniform3f(uLoc.cBgOut, 0.0, 0.0, 0.0);
  gl.uniform1f(uLoc.cBloom, 0.75);
  gl.uniform1f(uLoc.cAspect, aspect);
  postPass(progComp, out);

  gl.activeTexture(gl.TEXTURE0);
  gl.depthMask(true);
  gl.bindVertexArray(null);
}

function renderWebGL() {
  if (!screenTargets) return;
  viewPan = [state.panX, state.panY];
  const screenDpr = canvas.height / Math.max(1, viewH);
  renderFrame(screenTargets, null, canvas.width, canvas.height, viewW / Math.max(1, viewH), screenDpr, 1.0);
}

// Renders one frame at w x h and returns its RGBA pixels (bottom-up rows)
function renderOffscreen(w, h) {
  const t = allocTargets(w, h);
  const out = makeColorTarget(w, h);
  viewPan = [0, 0];
  try {
    const screenDpr = canvas.height / Math.max(1, viewH);
    const dprEff = h / Math.max(1, viewH);
    renderFrame(t, out, w, h, w / h, dprEff, dprEff / screenDpr);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    freeTargets(t);
    gl.deleteTexture(out.tex);
    gl.deleteFramebuffer(out.fbo);
  }
}

function drawScene(aspect, dprEff, pxScale) {
  const pal = PALETTES[state.paletteIdx];
  const cardSt = CARD_COLORS[state.cardColor];
  const yaw = state.yaw;
  const pitch = state.pitch;

  let giftOpenProg = 0, showGift = false, bloomProg = 0, burstProg = 0, cardReveal = 0;
  if (state.phase === 'wrapped') {
    showGift = true;
  } else if (state.phase === 'opening') {
    const p = clamp(state.openElapsed / state.openDuration, 0, 1);
    giftOpenProg = clamp(p / 0.55, 0, 1);
    showGift = giftOpenProg < 0.85;
    burstProg = clamp((p - 0.05) / 0.55, 0, 1);
    bloomProg = clamp((p - 0.14) / 0.86, 0, 1);
    cardReveal = clamp((p - 0.36) / 0.50, 0, 1);
  } else {
    bloomProg = clamp(state.morphElapsed / state.morphDuration, 0, 1);
    cardReveal = 1.0;
  }

  gl.clearColor(0.0, 0.0, 0.0, 0.0);
  gl.clearDepth(1.0);
  gl.depthMask(true);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Pass 1: Solid 3D Gift Box or Florist Card
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.useProgram(progSolid);
  gl.uniform1f(uLoc.sAspect, aspect);
  gl.uniform1f(uLoc.sTime, state.simTime);
  gl.uniform1f(uLoc.sYaw, yaw);
  gl.uniform1f(uLoc.sPitch, pitch);
  gl.uniform1f(uLoc.sZoom, state.zoom);
  gl.uniform3f(uLoc.sBounce, pal.bounceTint[0], pal.bounceTint[1], pal.bounceTint[2]);
  gl.uniform3f(uLoc.sEdge, cardSt.edge[0], cardSt.edge[1], cardSt.edge[2]);
  gl.uniform1f(uLoc.sWind, state.wind);
  gl.uniform1f(uLoc.sRatT, state.rattleTime);
  gl.uniform1f(uLoc.sRatS, state.rattleScale);
  gl.uniform2f(uLoc.sPan, viewPan[0], viewPan[1]);
  gl.uniform1f(uLoc.sFlip, state.cardFlip);
  gl.uniform3f(uLoc.sCardC, CARD_POS[0], CARD_POS[1], CARD_POS[2]);
  gl.uniform1f(uLoc.sCardLight, cardSt.light ? 1.0 : 0.0);

  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texCardFront); gl.uniform1i(uLoc.sTexF, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texCardBack);  gl.uniform1i(uLoc.sTexB, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texGiftTag);   gl.uniform1i(uLoc.sTexT, 2);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texBoxFront);  gl.uniform1i(uLoc.sTexBF, 3);

  if (showGift) {
    const giftFitZoom = Math.min(2.62 * aspect, 2.05);
    gl.uniform1f(uLoc.sZoom, giftFitZoom * (state.zoom / DEFAULT_ZOOM));
    gl.uniform1i(uLoc.sMode, 1);
    gl.uniform1f(uLoc.sReveal, giftOpenProg);
    gl.bindVertexArray(vaoGift);
    gl.drawArrays(gl.TRIANGLES, 0, giftVertexCount);
  }
  if (cardReveal > 0.01 && state.cardOn) {
    gl.uniform1f(uLoc.sZoom, state.zoom);
    gl.uniform1i(uLoc.sMode, 0);
    gl.uniform1f(uLoc.sReveal, cardReveal);
    gl.bindVertexArray(vaoCard);
    gl.drawArrays(gl.TRIANGLES, 0, cardVertexCount);
  }

  // Pass 2: Opaque Depth-Tested Lit 3D Botanical Points (PTS)
  if (hasBouquet()) {
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.useProgram(progPts);
    gl.uniform1f(uLoc.pAspect, aspect);
    gl.uniform1f(uLoc.pDpr, dprEff);
    gl.uniform1f(uLoc.pPx, pxScale);
    gl.uniform1f(uLoc.pTime, state.simTime);
    gl.uniform1f(uLoc.pYaw, yaw);
    gl.uniform1f(uLoc.pPitch, pitch);
    gl.uniform1f(uLoc.pZoom, state.zoom);
    gl.uniform1f(uLoc.pWind, state.wind);
    gl.uniform2f(uLoc.pPan, viewPan[0], viewPan[1]);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, texLut);
    gl.uniform1i(uLoc.pLut, 5);
    gl.activeTexture(gl.TEXTURE0);
    drawBouquetPoints(bloomProg);   // every piece draws with its own bloom progress
  }

  // Pass 3: Botanical Threads (CONN) & Sunlit Velvety Rim Fuzz Hairs (HAIR)
  if (hasBouquet()) {
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // premultiplied

    gl.useProgram(progLine);
    gl.uniform1f(uLoc.lAspect, aspect);
    gl.uniform1f(uLoc.lTime, state.simTime);
    gl.uniform1f(uLoc.lYaw, yaw);
    gl.uniform1f(uLoc.lPitch, pitch);
    gl.uniform1f(uLoc.lZoom, state.zoom);
    gl.uniform1f(uLoc.lWind, state.wind);
    gl.uniform2f(uLoc.lPan, viewPan[0], viewPan[1]);
    gl.uniform1f(uLoc.lAlpha, 1.0);
    drawBouquetLines(bloomProg);     // hairs + threads, each piece with its own bloom progress
  }

  // Pass 3.5: Airborne Drifting & Tumbling Palette-Tinted Petals
  if (bloomProg > 0.32 && airPetalVertCount > 0) {
    const pSrc = airPetalRamp(FLOWERS[state.flowerIdx], pal, isNaturalView());
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(progAir);
    gl.uniform1f(uLoc.aAspect, aspect);
    gl.uniform1f(uLoc.aTime, state.simTime);
    gl.uniform1f(uLoc.aYaw, yaw);
    gl.uniform1f(uLoc.aPitch, pitch);
    gl.uniform1f(uLoc.aZoom, state.zoom);
    gl.uniform1f(uLoc.aBloom, bloomProg);
    gl.uniform1f(uLoc.aWind, state.wind);
    gl.uniform2f(uLoc.aPan, viewPan[0], viewPan[1]);
    gl.uniform3f(uLoc.aColA, pSrc.mid[0], pSrc.mid[1], pSrc.mid[2]);
    gl.uniform3f(uLoc.aColB, pSrc.tip[0], pSrc.tip[1], pSrc.tip[2]);
    gl.bindVertexArray(vaoAir);
    gl.drawArrays(gl.TRIANGLES, 0, airPetalVertCount);
  }

  // Pass 4: Ambient Golden Dust & Opening Stardust Burst
  const dustSrc = dustSource();
  if (dustSrc) {
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // additive glow
    gl.useProgram(progDust);
    gl.uniform1f(uLoc.dAspect, aspect);
    gl.uniform1f(uLoc.dDpr, dprEff);
    gl.uniform1f(uLoc.dPx, pxScale);
    gl.uniform1f(uLoc.dTime, state.simTime);
    gl.uniform1f(uLoc.dYaw, yaw);
    gl.uniform1f(uLoc.dPitch, pitch);
    gl.uniform1f(uLoc.dZoom, state.zoom);
    gl.uniform1f(uLoc.dBurst, burstProg);
    gl.uniform2f(uLoc.dPan, viewPan[0], viewPan[1]);
    gl.bindVertexArray(dustSrc.vao);
    gl.drawArrays(gl.POINTS, 0, dustSrc.n);
  }

  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
}
