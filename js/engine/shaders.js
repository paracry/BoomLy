// All GLSL shader sources (WebGL2). Lighting, glow and background live here.
'use strict';

function buildShaderSources() {
  // Shared GLSL helpers (float, rotation, breeze, camera projection) used by every program
  const commonChunk = `
vec3 bouquetFloat(float t) {
  float fy = sin(t * 1.45) * 0.048 + sin(t * 0.72) * 0.016;
  float fx = sin(t * 0.85) * 0.014;
  float fz = cos(t * 0.70) * 0.010;
  return vec3(fx, fy, fz);
}
vec3 rotateYX(vec3 p, float yaw, float pitch) {
  float cy = cos(yaw), sy = sin(yaw);
  vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float cx = cos(pitch), sx = sin(pitch);
  return vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);
}
vec3 breezeSway(vec3 pos, float swayAmp, float t, float wind) {
  float gust = clamp(wind, -2.2, 2.2);
  pos.x += (sin(t * 1.15) * 0.016 + sin(t * 0.58) * 0.008 - gust * 0.022) * swayAmp;
  pos.z += (cos(t * 0.92) * 0.012 + abs(gust) * 0.007 * sin(t * 2.2)) * swayAmp;
  return pos;
}
vec3 petalFlutter(vec3 pos, vec3 n, float tipW, float ph, float t, float wind) {
  if (tipW <= 0.001) return pos;
  float gust = clamp(wind, -2.2, 2.2);
  float gm = abs(gust);
  float f1 = sin(t * 2.35 + ph);
  float f2 = sin(t * 4.45 + ph * 1.73) * 0.42;
  float ripple = sin(t * 7.8 + ph * 2.15) * gm * 0.024;
  pos += n * (((f1 * 0.013 + f2 * 0.006) * (1.0 + gm * 1.30) + ripple * 0.78) * tipW);
  pos.x -= gust * 0.016 * tipW;
  return pos;
}
vec3 bloomSwirl(vec3 pos, float prog, float stage, float seed, out float lp) {
  float delay = stage * 0.46 + seed * 0.14;
  lp = clamp((prog - delay) / 0.48, 0.0, 1.0);
  float inv2 = (1.0 - lp) * (1.0 - lp);
  float ease = 1.0 - inv2 * inv2;
  float ang = (1.0 - ease) * (3.4 + seed * 2.8);
  float cs = cos(ang), sn = sin(ang);
  vec3 origin = vec3((seed - 0.5) * 0.34, 0.12 + (fract(seed * 5.3) - 0.5) * 0.24, (fract(seed * 7.3) - 0.5) * 0.34);
  return mix(origin, vec3(pos.x * cs - pos.z * sn, pos.y, pos.x * sn + pos.z * cs), ease);
}
// pos is already rotated & zoomed; returns clip position and the camera distance
vec4 projectPos(vec3 pos, float aspect, out float zDist) {
  zDist = max(0.45, 2.65 - pos.z);
  float fovScale = 1.98 / zDist;
  float depthNdc = clamp((pos.z + 1.6) / 3.2, 0.0, 1.0);
  return vec4((pos.x * fovScale) / aspect, pos.y * fovScale, 1.0 - depthNdc * 2.0, 1.0);
}
`;

  const solidVS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aUvMatPart;

uniform float uAspect;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform vec2  uPan;       // screen offset (clip space) used to frame the view above an open sheet
uniform int   uObjectMode;
uniform float uReveal;
uniform float uWind;
uniform float uRattleTime;
uniform float uRattleScale;
uniform float uCardFlip;   // 0..1: card turns around its upright axis to show the back
uniform vec3  uCardCenter;

out vec3  vNormal;
out vec2  vUv;
out float vMat;
out vec3  vViewPos;
out float vAlphaFade;
out float vTime;

${commonChunk}


void main() {
  vec3 pos = aPos;
  vec3 norm = aNormal;
  float part = aUvMatPart.w;
  float fade = 1.0;

  if (uObjectMode == 0) {
    if (uCardFlip > 0.001 && aUvMatPart.z < 2.5) {
      float fa = uCardFlip * 3.14159265;
      float cf = cos(fa), sf = sin(fa);
      vec3 lp = pos - uCardCenter;
      pos = uCardCenter + vec3(lp.x * cf + lp.z * sf, lp.y, -lp.x * sf + lp.z * cf);
      pos.z += sin(fa) * 0.30;                    // swing forward so it clears the wrap while turning
      norm = vec3(norm.x * cf + norm.z * sf, norm.y, -norm.x * sf + norm.z * cf);
    }
    float ease = 1.0 - pow(1.0 - clamp(uReveal, 0.0, 1.0), 3.0);
    vec3 anchor = vec3(0.04, -0.34, 0.08);
    pos = mix(anchor + (pos - anchor) * vec3(0.75, 0.25, 0.75) - vec3(0.0, 0.16, 0.0), pos, ease);

    // Synchronized buoyant bouquet float + coherent sway (zero horizontal squishing)
    float swayAmp = max(0.0, pos.y + 0.34) * 0.85;
    float gust = clamp(uWind, -2.2, 2.2);
    pos.x += (sin(uTime * 1.15) * 0.016 + sin(uTime * 0.58) * 0.008 - gust * 0.020) * swayAmp;
    pos.z += (cos(uTime * 0.92) * 0.012 + abs(gust) * 0.006 * sin(uTime * 2.2)) * swayAmp;
    pos += bouquetFloat(uTime);
    fade = smoothstep(0.0, 0.25, uReveal);
  } else {
    // Playful periodic shake/wiggle burst every 2.2s (pauses cleanly while dragging)
    float cycle = mod(uRattleTime, 2.2);
    float shakeEnv = (cycle < 0.55 && uReveal < 0.01) ? sin((cycle / 0.55) * 3.14159265) * uRattleScale : 0.0;
    float rattleAng = sin(cycle * 44.0) * 0.11 * shakeEnv;
    float hopY = abs(sin(cycle * 22.0)) * 0.042 * shakeEnv;

    float cr = cos(rattleAng), sr = sin(rattleAng);
    pos = vec3(pos.x * cr - pos.y * sr, pos.x * sr + pos.y * cr, pos.z);
    norm = vec3(norm.x * cr - norm.y * sr, norm.x * sr + norm.y * cr, norm.z);

    if (part > 0.5 && uReveal > 0.001) {
      float lidT = clamp(uReveal / 0.45, 0.0, 1.0);
      float lidEase = 1.0 - pow(1.0 - lidT, 3.0);
      float tilt = -lidEase * 0.92;
      vec3 pivot = vec3(0.0, 0.15, -0.28);
      vec3 lp = pos - pivot;
      float c = cos(tilt), s = sin(tilt);
      pos = pivot + vec3(lp.x, lp.y * c - lp.z * s, lp.y * s + lp.z * c) + vec3(0.0, lidEase * 0.36, -lidEase * 0.10);
      norm = vec3(norm.x, norm.y * c - norm.z * s, norm.y * s + norm.z * c);
    }
    float shrink = smoothstep(0.28, 0.85, uReveal);
    pos *= (1.0 - shrink * 0.65);
    pos.y += hopY - shrink * 0.22;
    fade = 1.0 - smoothstep(0.32, 0.82, uReveal);
  }

  pos = rotateYX(pos, uYaw, uPitch);
  pos.xy *= uZoom;
  pos.y += (uObjectMode == 0) ? 0.05 : 0.06;

  float camZ = 2.65;
  float zDist = max(0.45, camZ - pos.z);
  float fovScale = 1.98 / zDist;
  vec2 ndc = vec2((pos.x * fovScale) / uAspect, pos.y * fovScale);
  float depthNdc = clamp((pos.z + 1.6) / 3.2, 0.0, 1.0);

  gl_Position = vec4(ndc, 1.0 - depthNdc * 2.0, 1.0);
  gl_Position.xy += uPan;
  vNormal = normalize(rotateYX(norm, uYaw, uPitch));
  vUv = aUvMatPart.xy;
  vMat = aUvMatPart.z;
  vViewPos = pos;
  vAlphaFade = fade;
  vTime = uTime;
}
`;

  const solidFS = `#version 300 es
precision highp float;

uniform sampler2D uTexFront;
uniform sampler2D uTexBack;
uniform sampler2D uTexTag;
uniform sampler2D uTexBoxFront;
uniform vec3  uBounceTint;
uniform vec3  uEdgeColor;
uniform float uCardLight;   // 1 = light card colour (light: true in cards/manifest.js)

in vec3  vNormal;
in vec2  vUv;
in float vMat;
in vec3  vViewPos;
in float vAlphaFade;
in float vTime;

out vec4 fragColor;

void main() {
  if (vAlphaFade < 0.02) discard;

  if (vMat < 1.5) {
    vec2 p = (vUv - 0.5) * vec2(0.535, 0.348);
    vec2 b = vec2(0.2675, 0.174) - vec2(0.020);
    vec2 q = abs(p) - b;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.020;
    if (d > 0.0) discard;
  }

  vec3 N = normalize(vNormal);
  vec3 L = normalize(vec3(-0.38, 0.58, 0.72));
  vec3 V = normalize(vec3(0.0, 0.0, 2.65) - vViewPos);
  vec3 H = normalize(L + V);
  float ndl = max(dot(N, L), 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  float spec = pow(max(dot(N, H), 0.0), 32.0);

  vec3 col;
  if (vMat < 0.5) {
    vec3 tex = texture(uTexFront, vUv).rgb;
    // light cards: the whole card is dimmed a touch and gets no coloured bounce, so the ink stays dark
    col = tex * (vec3(0.93 + 0.14 * ndl) + uBounceTint * (0.05 + 0.07 * rim) * (1.0 - uCardLight));
    col *= mix(1.0, 0.86, uCardLight);
  } else if (vMat < 1.5) {
    vec3 tex = texture(uTexBack, vUv).rgb;
    col = tex * (vec3(0.91 + 0.14 * ndl) + uBounceTint * (0.05 + 0.07 * rim) * (1.0 - uCardLight));
    col *= mix(1.0, 0.86, uCardLight);
  } else if (vMat < 2.5) {
    col = uEdgeColor * (0.74 + 0.28 * ndl) + uBounceTint * 0.06;
  } else if (vMat < 3.5) {
    vec3 gold = vec3(0.90, 0.74, 0.40);
    col = gold * (0.52 + 0.62 * ndl) + vec3(1.0, 0.96, 0.80) * spec * 0.92 + uBounceTint * 0.08;
  } else if (vMat < 4.5) {
    vec3 velvet = vec3(0.048, 0.052, 0.078);
    col = velvet * (0.58 + 0.78 * ndl) + vec3(0.18, 0.17, 0.25) * rim * 0.78 + vec3(0.26, 0.24, 0.30) * spec * 0.30;
  } else if (vMat < 5.5) {
    vec3 tex = texture(uTexTag, vUv).rgb;
    col = tex * (0.80 + 0.28 * ndl) + vec3(1.0, 0.95, 0.78) * spec * 0.25;
  } else {
    vec3 tex = texture(uTexBoxFront, vUv).rgb;
    float isGold = smoothstep(0.28, 0.65, tex.r - tex.b * 0.4);
    float shimmer = 0.88 + 0.26 * (0.5 + 0.5 * sin(vTime * 2.8));
    col = tex * (0.68 + 0.50 * ndl) + tex * isGold * (shimmer * 0.45 + spec * 0.55) + vec3(0.14, 0.13, 0.20) * rim * 0.45;
  }

  fragColor = vec4(col * vAlphaFade, vAlphaFade); // premultiplied (alpha marks coverage for the background)
}
`;

  // Lit botanical points: original 3-point lighting; far side of closed shapes (stems) is skipped
  const ptsVS = `#version 300 es
precision highp float;

// Compact 24-byte point record (see writePoint) + palette lookup on the GPU
layout(location = 0) in vec4  aPosSeed;   // xyz / POS_SCALE, seed*2-1
layout(location = 1) in vec4  aNormalTip; // normal xyz, tipWeight / TIP_SCALE
layout(location = 2) in vec4  aColorMul;  // fixed rgb, colour multiplier / 1.5
layout(location = 3) in float aSize;      // size / SIZE_SCALE (negative = closed surface)
layout(location = 4) in vec3  aMeta2;     // sway / SWAY_SCALE, stage, phase / 2PI
layout(location = 5) in uint  aKey;       // (category << 6) | step ; 0 = fixed rgb
uniform highp sampler2D uLut;             // 64 x categories palette ramps

uniform float uAspect;
uniform float uDpr;
uniform float uPxScale;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform vec2  uPan;       // screen offset (clip space) used to frame the view above an open sheet
uniform float uBloomProg;
uniform float uWind;

out vec3  vLitColor;
out float vAlpha;

${commonChunk}


void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  vLitColor = vec3(0.0);
  vAlpha = 0.0;
}

void main() {
  if (uBloomProg <= 0.001) { hide(); return; }

  vec3 posIn = aPosSeed.xyz * ${PT_POS_SCALE.toFixed(4)};
  float seedV = aPosSeed.w * 0.5 + 0.5;
  vec3 nrmIn = aNormalTip.xyz;
  float tipV = aNormalTip.w * ${PT_TIP_SCALE.toFixed(4)};
  float sizeS = aSize * ${PT_SIZE_SCALE.toFixed(4)};
  float swayV = aMeta2.x * ${PT_SWAY_SCALE.toFixed(4)};
  float stageV = aMeta2.y;
  float phaseV = aMeta2.z * 6.2831853;
  vec3 baseCol = aColorMul.rgb;
  if (aKey != 0u) {
    int k = int(aKey);
    baseCol = min(texelFetch(uLut, ivec2(k & 63, k >> 6), 0).rgb * (aColorMul.a * 1.5), vec3(1.0));
  }

  vec3 pos = posIn;
  vec3 norm = nrmIn;
  bool closedSurf = sizeS < 0.0;
  float sz = abs(sizeS);
  float alpha = 1.0;

  pos = breezeSway(pos, swayV, uTime, uWind);
  pos = petalFlutter(pos, norm, tipV, phaseV, uTime, uWind);
  pos += bouquetFloat(uTime);

  if (uBloomProg < 0.999) {
    float lp;
    pos = bloomSwirl(pos, uBloomProg, stageV, seedV, lp);
    alpha = smoothstep(0.0, 0.20, lp);
  }

  pos = rotateYX(pos, uYaw, uPitch);
  vec3 N = normalize(rotateYX(norm, uYaw, uPitch));
  vec3 V = normalize(vec3(0.0, 0.0, 2.65) - pos);
  float facing = dot(N, V);

  // closed shapes: the far side is hidden by the near side, so skip it (no speckles through gaps)
  if (closedSurf && facing < -0.12 && uBloomProg > 0.999) { hide(); return; }

  // Original 3-point cinematic lighting (restored)
  vec3 L = normalize(vec3(-0.38, 0.58, 0.72));
  vec3 H = normalize(L + V);
  float ndl = dot(N, L);
  float keyLight = max(ndl, 0.0);
  float backLight = max(-ndl, 0.0) * 0.22;
  float rBase = 1.0 - abs(facing);
  float rim = rBase * rBase * (0.62 + 0.38 * rBase) * 0.38;
  float ndh = max(dot(N, H), 0.0);
  float s2 = ndh * ndh;
  float s4 = s2 * s2;
  float s8 = s4 * s4;
  float satinSpec = s8 * s8 * s2 * 0.20;
  vec3 shadowCol = baseCol * (0.38 + 0.62 * baseCol) * 0.36;
  vec3 litCol = baseCol * (0.24 + 1.12 * keyLight + backLight) + vec3(1.0, 0.96, 0.92) * satinSpec * baseCol;
  vec3 combined = mix(shadowCol, litCol, smoothstep(-0.35, 0.55, ndl)) + baseCol * rim * vec3(1.16, 1.08, 1.02);
  vec3 c = clamp(combined, 0.0, 1.0);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.26);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vLitColor = clamp(mix(vec3(lum), c, 1.18), 0.0, 1.0);
  vAlpha = alpha;

  pos.xy *= uZoom;
  pos.y += 0.05;
  float zDist;
  gl_Position = projectPos(pos, uAspect, zDist);
  gl_Position.xy += uPan;
  gl_PointSize = clamp(sz * uDpr * (2.34 / zDist) * clamp(uZoom, 0.55, 2.0), 1.85 * uPxScale, 15.0 * uPxScale);
}
`;

  const ptsFS = `#version 300 es
precision highp float;
in vec3  vLitColor;
in float vAlpha;
out vec4 fragColor;

void main() {
  if (vAlpha < 0.05) discard;
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  fragColor = vec4(vLitColor, 1.0);
}
`;

  // Hair fuzz & connecting threads
  const lineVS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColorAlpha;
layout(location = 2) in vec3 aMeta;    // sway, stage, seed
layout(location = 3) in vec3 aNormal;
layout(location = 4) in vec2 aFlutter; // tipWeight (0..1), per-petal/leaf phase

uniform float uAspect;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform vec2  uPan;       // screen offset (clip space) used to frame the view above an open sheet
uniform float uBloomProg;
uniform float uWind;
uniform float uLineAlpha;

out vec4 vColor;

${commonChunk}

void main() {
  if (uBloomProg <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }

  vec3 pos = aPos;
  float alpha = aColorAlpha.a * uLineAlpha;
  pos = breezeSway(pos, aMeta.x, uTime, uWind);
  pos = petalFlutter(pos, aNormal, aFlutter.x, aFlutter.y, uTime, uWind);
  pos += bouquetFloat(uTime);

  if (uBloomProg < 0.999) {
    float lp;
    pos = bloomSwirl(pos, uBloomProg, aMeta.y, aMeta.z, lp);
    alpha *= smoothstep(0.15, 0.55, lp);
  }

  pos = rotateYX(pos, uYaw, uPitch);
  pos.xy *= uZoom;
  pos.y += 0.05;
  float zDist;
  gl_Position = projectPos(pos, uAspect, zDist);
  gl_Position.xy += uPan;
  vColor = vec4(aColorAlpha.rgb, alpha);
}
`;

  const lineFS = `#version 300 es
precision highp float;
in vec4 vColor;
out vec4 fragColor;
void main() {
  if (vColor.a < 0.01) discard;
  fragColor = vec4(vColor.rgb * vColor.a, vColor.a); // premultiplied
}
`;

  const dustVS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in vec4 aMeta;

uniform float uAspect;
uniform float uDpr;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform vec2  uPan;       // screen offset (clip space) used to frame the view above an open sheet
uniform float uBurstProg;
uniform float uPxScale;

out vec3  vColor;
out float vAlpha;

${commonChunk}

void main() {
  vec3 pos = aPos;
  float sz = aMeta.x;
  float swayAmp = aMeta.y;
  float stage = aMeta.z;
  float seed = aMeta.w;
  float alpha = 0.0;

  if (stage > 1.5) {
    if (uBurstProg <= 0.001 || uBurstProg >= 0.999) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vColor = aColor; vAlpha = 0.0;
      return;
    }
    float t = clamp((uBurstProg - seed * 0.14) / 0.86, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - t, 2.6);
    float ang = seed * 6.28318 * 5.0 + t * 3.5;
    float spread = (0.12 + swayAmp * 0.95) * ease;
    pos.x += cos(ang) * spread;
    pos.z += sin(ang) * spread;
    pos.y += ease * (0.65 + swayAmp * 0.85) - t * t * 0.25;
    alpha = sin(t * 3.1415926) * 0.95;
  } else {
    float t = uTime * (0.20 + seed * 0.22);
    float ang = t + seed * 6.28318;
    pos.x += sin(ang) * 0.14;
    pos.z += cos(ang * 0.85) * 0.14;
    pos.y = mod(pos.y + uTime * (0.040 + seed * 0.055) + 1.05, 2.10) - 1.05;
    alpha = 0.22 + 0.42 * (0.5 + 0.5 * sin(uTime * 2.1 + seed * 22.0));
  }

  pos = rotateYX(pos, uYaw, uPitch);
  pos.xy *= uZoom;
  pos.y += 0.05;

  float camZ = 2.65;
  float zDist = max(0.45, camZ - pos.z);
  float fovScale = 1.98 / zDist;
  vec2 ndc = vec2((pos.x * fovScale) / uAspect, pos.y * fovScale);
  float depthNdc = clamp((pos.z + 1.6) / 3.2, 0.0, 1.0);

  gl_Position = vec4(ndc, 1.0 - depthNdc * 2.0, 1.0);
  gl_Position.xy += uPan;
  gl_PointSize = clamp(sz * uDpr * (1.85 / zDist) * clamp(uZoom, 0.55, 2.0), 1.5 * uPxScale, 16.0 * uPxScale);
  vColor = aColor;
  vAlpha = alpha;
}
`;

  const dustFS = `#version 300 es
precision highp float;
in vec3  vColor;
in float vAlpha;
out vec4 fragColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  float g = pow(max(0.0, 1.0 - sqrt(r2) * 2.0), 1.8);
  fragColor = vec4(vColor * g * vAlpha, g * vAlpha); // premultiplied
}
`;

  const airVS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aOrigin;
layout(location = 2) in vec4 aParams; // size, speed, phase, tintMix

uniform float uAspect;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform vec2  uPan;       // screen offset (clip space) used to frame the view above an open sheet
uniform float uBloomProg;
uniform float uWind;

out vec2  vCorner;
out vec3  vNormal;
out float vTintMix;
out float vAlpha;

${commonChunk}

void main() {
  float bloomFade = smoothstep(0.32, 1.0, uBloomProg);
  if (bloomFade <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vCorner = aCorner; vNormal = vec3(0.0, 0.0, 1.0); vTintMix = 0.5; vAlpha = 0.0;
    return;
  }

  float sz = aParams.x;
  float spd = aParams.y;
  float ph = aParams.z;
  float gust = clamp(uWind, -2.2, 2.2);
  float gustMag = abs(gust);

  // Gently drifting, spiraling descent around the bouquet
  float y = mod(aOrigin.y - uTime * spd + 1.15, 2.30) - 1.15;
  float driftAng = uTime * (0.42 + spd * 2.2) + ph;
  vec3 center = vec3(
    aOrigin.x + sin(driftAng) * 0.16 - gust * 0.14 * (0.5 + 0.5 * sin(ph)),
    y + cos(driftAng * 0.85) * 0.04,
    aOrigin.z + cos(driftAng * 0.9) * 0.16 + gust * 0.08 * cos(ph)
  );

  // Full 3D petal tumble orientation (speeds up gently in wind gusts)
  float spinBoost = 1.0 + gustMag * 1.4;
  float rx = uTime * (0.85 + spd * 5.0) * spinBoost + ph;
  float ry = uTime * (1.10 + spd * 4.0) * spinBoost + ph * 1.7;
  float rz = uTime * 0.65 + ph * 2.3;

  vec3 lp = vec3(aCorner.x * sz * 0.80, aCorner.y * sz * 1.22, (aCorner.x * aCorner.x) * sz * 0.24);
  vec3 ln = vec3(0.0, 0.0, 1.0);

  // Rotate Z -> X -> Y
  float cz = cos(rz), szn = sin(rz);
  lp = vec3(lp.x * cz - lp.y * szn, lp.x * szn + lp.y * cz, lp.z);
  ln = vec3(ln.x * cz - ln.y * szn, ln.x * szn + ln.y * cz, ln.z);
  float cx = cos(rx), sxn = sin(rx);
  lp = vec3(lp.x, lp.y * cx - lp.z * sxn, lp.y * sxn + lp.z * cx);
  ln = vec3(ln.x, ln.y * cx - ln.z * sxn, ln.y * sxn + ln.z * cx);
  float cy = cos(ry), syn = sin(ry);
  lp = vec3(lp.x * cy + lp.z * syn, lp.y, -lp.x * syn + lp.z * cy);
  ln = vec3(ln.x * cy + ln.z * syn, ln.y, -ln.x * syn + ln.z * cy);

  vec3 pos = rotateYX(center + lp, uYaw, uPitch);
  vec3 norm = normalize(rotateYX(ln, uYaw, uPitch));

  pos.xy *= uZoom;
  pos.y += 0.05;

  float camZ = 2.65;
  float zDist = max(0.45, camZ - pos.z);
  float fovScale = 1.98 / zDist;
  vec2 ndc = vec2((pos.x * fovScale) / uAspect, pos.y * fovScale);
  float depthNdc = clamp((pos.z + 1.6) / 3.2, 0.0, 1.0);

  float edgeFade = smoothstep(-1.15, -0.78, y) * smoothstep(1.15, 0.78, y);
  gl_Position = vec4(ndc, 1.0 - depthNdc * 2.0, 1.0);
  gl_Position.xy += uPan;
  vCorner = aCorner;
  vNormal = norm;
  vTintMix = aParams.w;
  vAlpha = bloomFade * edgeFade * 0.82;
}
`;

  const airFS = `#version 300 es
precision highp float;

uniform vec3 uPetalColA;
uniform vec3 uPetalColB;

in vec2  vCorner;
in vec3  vNormal;
in float vTintMix;
in float vAlpha;

out vec4 fragColor;

void main() {
  if (vAlpha < 0.01) discard;
  // Sculpted tapered teardrop petal silhouette in [-1, 1] quad space
  float y = vCorner.y;
  float t = clamp((y + 1.0) * 0.5, 0.0, 1.0);
  float widthProfile = sin(t * 3.14159265) * (0.62 + 0.42 * (1.0 - t * 0.45));
  float ax = abs(vCorner.x);
  if (ax > widthProfile) discard;
  float edgeSoft = smoothstep(widthProfile, max(0.0, widthProfile - 0.16), ax);

  vec3 L = normalize(vec3(-0.38, 0.58, 0.72));
  vec3 N = normalize(vNormal);
  float light = 0.46 + 0.62 * abs(dot(N, L));
  float vein = 0.92 + 0.12 * exp(-ax * ax * 18.0);
  vec3 baseCol = mix(uPetalColA, uPetalColB, clamp(t * 0.65 + vTintMix * 0.35, 0.0, 1.0));
  vec3 col = clamp(baseCol * light * vein, 0.0, 1.0);
  fragColor = vec4(col * edgeSoft * vAlpha, edgeSoft * vAlpha); // premultiplied
}
`;

  // ---------------- Post-processing: bloom + background + vignette ----------------
  const postVS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;
  const brightFS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uThresh;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec3 c = texture(uSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture(uSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb
         + texture(uSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb
         + texture(uSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float sat = (l - min(c.r, min(c.g, c.b))) / max(l, 1e-3);
  float colourful = smoothstep(0.22, 0.6, sat);   // paper, white petals & text stay crisp
  fragColor = vec4(c * smoothstep(uThresh, uThresh + 0.2, l) * colourful, 1.0);
}
`;
  const blurFS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDir; // source texel size * direction
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec3 c = texture(uSrc, vUv).rgb * 0.2270270;
  c += texture(uSrc, vUv + uDir * 1.3846154).rgb * 0.3162162;
  c += texture(uSrc, vUv - uDir * 1.3846154).rgb * 0.3162162;
  c += texture(uSrc, vUv + uDir * 3.2307692).rgb * 0.0702703;
  c += texture(uSrc, vUv - uDir * 3.2307692).rgb * 0.0702703;
  fragColor = vec4(c, 1.0);
}
`;
  const compositeFS = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform vec3 uBgInner;
uniform vec3 uBgOuter;
uniform float uBloomStr;
uniform float uAspect;
in vec2 vUv;
out vec4 fragColor;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 sc = texture(uScene, vUv);
  vec2 p = vUv - vec2(0.5, 0.56);
  p.x *= uAspect;
  float r = length(p);
  vec3 bg = mix(uBgInner, uBgOuter, smoothstep(0.0, 0.8, r));
  vec3 col = sc.rgb + bg * (1.0 - sc.a);
  vec3 bl = texture(uB1, vUv).rgb * 0.55 + texture(uB2, vUv).rgb * 0.80;
  col = 1.0 - (1.0 - col) * (1.0 - clamp(bl * uBloomStr, 0.0, 1.0)); // screen blend: glow without clipping
  col *= mix(0.80, 1.0, smoothstep(1.05, 0.30, r));                    // gentle vignette
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;                         // dither: no banding in the dark gradient
  fragColor = vec4(col, 1.0);
}
`;

  return { solidVS, solidFS, ptsVS, ptsFS, lineVS, lineFS, dustVS, dustFS, airVS, airFS, postVS, brightFS, blurFS, compositeFS };
}
