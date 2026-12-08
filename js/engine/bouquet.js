// Flower registry + bouquet generator. Shared by the page and the background builder.
'use strict';

const Bloom = {
  flowers: {},

  // Called at the end of every flower file.
  flower(def) {
    const idx = FLOWER_INDEX[def.id];
    if (idx === undefined) throw new Error('Flower "' + def.id + '" is not in flowers/manifest.js');
    if (typeof def.build !== 'function') throw new Error('Flower "' + def.id + '" has no build(K)');
    def.colors = def.colors || {};
    const keys = Object.keys(def.colors);
    if (keys.length > CATS_PER_FLOWER) throw new Error('Flower "' + def.id + '" has more than ' + CATS_PER_FLOWER + ' colors');
    def.cat = {};
    keys.forEach((k, i) => { def.cat[k] = CORE_CATS + idx * CATS_PER_FLOWER + i; });
    def.parts = def.parts || {};
    this.flowers[def.id] = def;
    return def;
  },

  // Reuse a part of another flower (e.g. Mixed uses the rose head). List that flower in `uses`.
  part(id, name) {
    const def = this.flowers[id];
    if (!def) throw new Error('Flower "' + id + '" is not loaded (add it to `uses` in the manifest)');
    if (!def.parts[name]) throw new Error('Flower "' + id + '" has no part "' + name + '"');
    return def.parts[name];
  },

  // Helpers for deriving colour ramps from palette ramps.
  ramp: {
    mix: (a, b, t) => ({ base: mix3(a.base, b.base, t), mid: mix3(a.mid, b.mid, t), tip: mix3(a.tip, b.tip, t) }),
    lift: (r, t) => ({ base: mix3(r.base, [1, 1, 1], t * 0.5), mid: mix3(r.mid, [1, 1, 1], t), tip: mix3(r.tip, [1, 1, 1], t) }),
    scale: (r, k) => ({ base: r.base.map((v) => v * k), mid: r.mid.map((v) => v * k), tip: r.tip.map((v) => Math.min(1, v * k)) })
  }
};

let wrapPointCount = 0;   // points used by the wrapping paper in the last build (check tool)
let wrapPointStart = 0;   // index of its first point

// Generate one bouquet into the point buffers.
// onPiece(final) is optional: when given, it is called each time a finished part is ready.
function generateBouquet(flowerId, density, onPiece, mix) {
  const meta = FLOWERS[FLOWER_INDEX[flowerId]];
  const def = Bloom.flowers[flowerId];
  if (!meta || !def) throw new Error('Unknown or unloaded flower: ' + flowerId);
  const K = createKit({ seed: meta.seed, density, pointScale: def.pointScale, onPiece, mix });
  K.ribbon();        // the bundle first (bottom of the bouquet)
  def.build(K);      // then the flower, part by part
  K.wrap();          // wrapping paper, fitted under the flower heads (its own piece; may be hidden)
  K.finish();        // threads + dust, and the last piece
}

// Build a whole bouquet and return it in one block (check tool and simple callers).
function buildPacked(kind, req, flowerId, density, mix) {
  generateBouquet(flowerId, density, null, mix);
  return {
    kind, req, flowerId,
    ptsCount, hairCount: hairVertCount, connCount: connVertCount, dustCount,
    pts: new Uint8Array(ptsBuf.slice(0, ptsCount * PT_BYTES)),
    hairGeom: hairGeom.slice(0, hairVertCount * LINE_GEOM_STRIDE),
    hairCol: hairCol.slice(0, hairVertCount * 4),
    hairColKey: hairColKey.slice(0, hairVertCount),
    hairColMul: hairColMul.slice(0, hairVertCount),
    connGeom: connGeom.slice(0, connVertCount * LINE_GEOM_STRIDE),
    connCol: connCol.slice(0, connVertCount * 4),
    dust: dustMaster.slice(0, dustCount * DUST_STRIDE)
  };
}

// Build a bouquet and hand it over piece by piece: emit(message) is called for every finished
// piece while the rest is still being built. The last message (final: true) also carries the
// threads and the dust.
function streamBouquet(req, flowerId, density, emit, mix) {
  let p0 = 0, h0 = 0;
  generateBouquet(flowerId, density, (final, tag) => {
    const msg = {
      type: 'piece', req, flowerId, final, tag: tag || '',
      p0, p1: ptsCount, h0, h1: hairVertCount,
      pts: new Uint8Array(ptsBuf.slice(p0 * PT_BYTES, ptsCount * PT_BYTES)),
      hairGeom: hairGeom.slice(h0 * LINE_GEOM_STRIDE, hairVertCount * LINE_GEOM_STRIDE),
      hairCol: hairCol.slice(h0 * 4, hairVertCount * 4),
      hairColKey: hairColKey.slice(h0, hairVertCount),
      hairColMul: hairColMul.slice(h0, hairVertCount)
    };
    if (final) {
      msg.connCount = connVertCount;
      msg.connGeom = connGeom.slice(0, connVertCount * LINE_GEOM_STRIDE);
      msg.connCol = connCol.slice(0, connVertCount * 4);
      msg.dustCount = dustCount;
      msg.dust = dustMaster.slice(0, dustCount * DUST_STRIDE);
    }
    p0 = ptsCount;
    h0 = hairVertCount;
    emit(msg);
  }, mix);
}

// Buffers to hand over (not copy) when posting a piece from a worker
function pieceTransfer(m) {
  const t = [m.pts.buffer, m.hairGeom.buffer, m.hairCol.buffer, m.hairColKey.buffer, m.hairColMul.buffer];
  if (m.final) t.push(m.connGeom.buffer, m.connCol.buffer, m.dust.buffer);
  return t;
}
