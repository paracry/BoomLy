// Share links. Everything the receiver needs is packed into the part after `#`, which browsers
// never send to the server. Nothing is uploaded anywhere.
//
//   https://<site>/surprise/#<code>
//
// Code format (v3): 1 letter + base64url bytes
//   'A' = plain bytes, 'B' = deflate-compressed bytes (used only when it is shorter)
//   bytes: [3, flower, palette(255 = flower's own), wrap, ribbon, line, cardDesign, cardColor, flags,
//           then 4 texts (to, msg, note, from), each as length + UTF-8]
//   flags bit0 = card shown
//   "Make your own" (flower = the custom entry): after the texts, 1 count byte + that many flower indexes
// Older links (#g=z... / #g=p..., JSON) still open.
'use strict';

const LIMITS = CONFIG.limits;
const LINK_VERSION = 3;

function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  // drop control characters, collapse whitespace, cut by characters (emoji-safe)
  const t = v.replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, max).join('');
}

function b64urlFromBytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesFromB64url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function streamBytes(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

function encodePayload() {
  const c = state.card;
  const enc = new TextEncoder();
  const texts = state.cardOn
    ? [c.to, c.msg, c.note, c.from].map((t, i) => enc.encode(cleanText(t, [LIMITS.to, LIMITS.msg, LIMITS.note, LIMITS.from][i])))
    : [enc.encode(cleanText(c.to, LIMITS.to)), new Uint8Array(0), new Uint8Array(0), enc.encode(cleanText(c.from, LIMITS.from))];
  const head = [
    LINK_VERSION,
    state.flowerIdx,
    state.manualPaletteOverride ? state.paletteIdx : 255,
    state.wrap, state.ribbon, state.line,
    state.cardDesign, state.cardColor,
    state.cardOn ? 1 : 0
  ];
  const out = [];
  for (const b of head) out.push(b & 255);
  for (const t of texts) {
    let n = t.length;                      // varint length
    while (n > 127) { out.push((n & 127) | 128); n >>= 7; }
    out.push(n);
    for (const b of t) out.push(b);
  }
  if (state.flowerIdx === CUSTOM_IDX) {
    out.push(state.mix.length);
    for (const i of state.mix) out.push(i);
  }
  return new Uint8Array(out);
}

async function packGift() {
  const raw = encodePayload();
  let best = 'A' + b64urlFromBytes(raw);
  if (typeof CompressionStream === 'function') {
    try {
      const z = 'B' + b64urlFromBytes(await streamBytes(raw, new CompressionStream('deflate-raw')));
      if (z.length < best.length) best = z;
    } catch (_) { /* keep plain */ }
  }
  return best;
}

function inRange(v, n, dflt) { return Number.isInteger(v) && v >= 0 && v < n ? v : dflt; }

function decodeV3(bytes) {
  let i = 0;
  const next = () => { if (i >= bytes.length) throw new Error('short'); return bytes[i++]; };
  if (next() !== 3) throw new Error('bad version');
  const flower = next(), pal = next(), wrap = next(), ribbon = next(), line = next(), design = next(), color = next(), flags = next();
  const dec = new TextDecoder();
  const texts = [];
  for (let k = 0; k < 4; k++) {
    let n = 0, shift = 0, b;
    do { b = next(); n |= (b & 127) << shift; shift += 7; } while (b & 128);
    if (i + n > bytes.length) throw new Error('short');
    texts.push(dec.decode(bytes.subarray(i, i + n)));
    i += n;
  }
  const mix = [];
  if (flower === CUSTOM_IDX) {
    const n = next();
    for (let k = 0; k < n && k < MIX_MAX; k++) {
      const f = next();
      if (f < FLOWERS.length && !FLOWERS[f].custom) mix.push(f);
    }
    if (!mix.length) throw new Error('empty mix');
  }
  return {
    flowerIdx: inRange(flower, FLOWERS.length, 0),
    mix,
    paletteIdx: pal === 255 ? -1 : inRange(pal, PALETTES.length, -1),
    wrap: inRange(wrap, WRAPS.length, 0),
    ribbon: inRange(ribbon, TRIMS.length, 1),
    line: inRange(line, TRIMS.length, 0),
    cardDesign: inRange(design, CARD_DESIGNS.length, 0),
    cardColor: inRange(color, CARD_COLORS.length, 0),
    cardOn: !!(flags & 1),
    card: {
      to: cleanText(texts[0], LIMITS.to), msg: cleanText(texts[1], LIMITS.msg),
      note: cleanText(texts[2], LIMITS.note), from: cleanText(texts[3], LIMITS.from)
    }
  };
}

// Old JSON links (v1/v2) from earlier versions of the app.
function decodeLegacy(arr) {
  if (!Array.isArray(arr) || (arr[0] !== 1 && arr[0] !== 2)) throw new Error('bad version');
  const fIdx = FLOWERS.findIndex((f) => f.id === arr[1]);
  let pIdx = -1;
  if (arr[0] === 1) pIdx = inRange(arr[2], PALETTES.length, -1);
  else pIdx = arr[2] ? PALETTES.findIndex((p) => p.id === arr[2]) : -1;
  const oldCards = ['black', 'midnight', 'ivory', 'blush', 'burgundy', 'emerald', 'lavender', 'navy'];
  const cardId = arr[0] === 1 ? oldCards[inRange(arr[3], 8, 0)] : arr[3];
  return {
    flowerIdx: fIdx >= 0 ? fIdx : 0, paletteIdx: pIdx, mix: [],
    wrap: 0, ribbon: 1, line: 0,
    cardDesign: 0, cardColor: Math.max(0, CARD_COLORS.findIndex((c) => c.id === cardId)), cardOn: true,
    card: { to: cleanText(arr[4], LIMITS.to), msg: cleanText(arr[5], LIMITS.msg), note: cleanText(arr[6], LIMITS.note), from: cleanText(arr[7], LIMITS.from) }
  };
}

async function unpackGift(code) {
  if (!code || code.length < 4 || code.length > 2400) throw new Error('bad length');
  const kind = code[0];
  let bytes = bytesFromB64url(code.slice(1));
  if (kind === 'B' || kind === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('no-decompress');
    bytes = await streamBytes(bytes, new DecompressionStream('deflate-raw'));
  } else if (kind !== 'A' && kind !== 'p') {
    throw new Error('bad kind');
  }
  if (kind === 'A' || kind === 'B') return decodeV3(bytes);
  return decodeLegacy(JSON.parse(new TextDecoder().decode(bytes)));
}

// Root of the site, whether we are on / or on /surprise/ (surprise/index.html uses <base href="../">).
function siteRoot() {
  return new URL('./', document.baseURI).href.split('#')[0].split('?')[0];
}

function surpriseUrl(code) {
  return siteRoot() + 'surprise/#' + code;
}

// Code from the current address, if any: new links put the code straight after '#'.
function linkCode() {
  const h = location.hash.slice(1);
  if (!h) return null;
  const legacy = h.match(/(?:^|&)g=([A-Za-z0-9_-]+)/);
  if (legacy) return legacy[1];
  if (/^r=/.test(h)) return null;            // "send one back" prefill, not a gift
  return /^[A-Za-z0-9_-]{4,}$/.test(h) ? h : '';
}

// "Send one back": the receiver opens the maker with names already swapped.
function replyUrl() {
  const payload = JSON.stringify([state.card.from || '', state.card.to || '']);
  return siteRoot() + '#r=' + b64urlFromBytes(new TextEncoder().encode(payload));
}

function readReply() {
  const m = location.hash.match(/^#r=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const arr = JSON.parse(new TextDecoder().decode(bytesFromB64url(m[1])));
    return { to: cleanText(arr[0], LIMITS.to), from: cleanText(arr[1], LIMITS.from) };
  } catch (_) { return null; }
}
