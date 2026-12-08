// Solid 3D meshes: the florist card and the gift box.
'use strict';

// =======================================================================
// 4. SOLID 3D MESHES: FLORIST CARD (Z = 0.44) & GIFT BOX
// =======================================================================
const MESH_STRIDE = 10;
const CARD_W = 0.535;
const CARD_H = 0.348;
const CARD_THICK = 0.011;
const CARD_POS = [0.07, -0.045, 0.46];
const CARD_TILT_X = -3.5 * Math.PI / 180;
const CARD_YAW_Y = -4.0 * Math.PI / 180;
const CARD_ROLL_Z = -2.0 * Math.PI / 180;

function transformCardLocal(lx, ly, lz) {
  const cz = Math.cos(CARD_ROLL_Z), sz = Math.sin(CARD_ROLL_Z);
  const x1 = lx * cz - ly * sz, y1 = lx * sz + ly * cz, z1 = lz;
  const cx = Math.cos(CARD_TILT_X), sx = Math.sin(CARD_TILT_X);
  const x2 = x1, y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx;
  const cy = Math.cos(CARD_YAW_Y), sy = Math.sin(CARD_YAW_Y);
  return [x2 * cy + z2 * sy + CARD_POS[0], y2 + CARD_POS[1], -x2 * sy + z2 * cy + CARD_POS[2]];
}

function transformCardNormal(nx, ny, nz) {
  const cz = Math.cos(CARD_ROLL_Z), sz = Math.sin(CARD_ROLL_Z);
  const x1 = nx * cz - ny * sz, y1 = nx * sz + ny * cz, z1 = nz;
  const cx = Math.cos(CARD_TILT_X), sx = Math.sin(CARD_TILT_X);
  const x2 = x1, y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx;
  const cy = Math.cos(CARD_YAW_Y), sy = Math.sin(CARD_YAW_Y);
  return norm3([x2 * cy + z2 * sy, y2, -x2 * sy + z2 * cy]);
}

function pushQuad(verts, p0, p1, p2, p3, n0, n1, n2, n3, uv0, uv1, uv2, uv3, mat, part) {
  verts.push(
    p0[0], p0[1], p0[2], n0[0], n0[1], n0[2], uv0[0], uv0[1], mat, part,
    p1[0], p1[1], p1[2], n1[0], n1[1], n1[2], uv1[0], uv1[1], mat, part,
    p2[0], p2[1], p2[2], n2[0], n2[1], n2[2], uv2[0], uv2[1], mat, part,
    p0[0], p0[1], p0[2], n0[0], n0[1], n0[2], uv0[0], uv0[1], mat, part,
    p2[0], p2[1], p2[2], n2[0], n2[1], n2[2], uv2[0], uv2[1], mat, part,
    p3[0], p3[1], p3[2], n3[0], n3[1], n3[2], uv3[0], uv3[1], mat, part
  );
}

function addBox(verts, cx, cy, cz, sx, sy, sz, mat, part) {
  const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
  const faces = [
    { n: [ 0,  0,  1], c: [[-hx,-hy, hz],[ hx,-hy, hz],[ hx, hy, hz],[-hx, hy, hz]] },
    { n: [ 0,  0, -1], c: [[ hx,-hy,-hz],[-hx,-hy,-hz],[-hx, hy,-hz],[ hx, hy,-hz]] },
    { n: [ 1,  0,  0], c: [[ hx,-hy, hz],[ hx,-hy,-hz],[ hx, hy,-hz],[ hx, hy, hz]] },
    { n: [-1,  0,  0], c: [[-hx,-hy,-hz],[-hx,-hy, hz],[-hx, hy, hz],[-hx, hy,-hz]] },
    { n: [ 0,  1,  0], c: [[-hx, hy, hz],[ hx, hy, hz],[ hx, hy,-hz],[-hx, hy,-hz]] },
    { n: [ 0, -1,  0], c: [[-hx,-hy,-hz],[ hx,-hy,-hz],[ hx,-hy, hz],[-hx,-hy, hz]] }
  ];
  for (const f of faces) {
    const pts = f.c.map((p) => [p[0] + cx, p[1] + cy, p[2] + cz]);
    pushQuad(verts, pts[0], pts[1], pts[2], pts[3], f.n, f.n, f.n, f.n, [0, 1], [1, 1], [1, 0], [0, 0], mat, part);
  }
}

function addTube(verts, points, radius, radialSegs, mat, part) {
  for (let i = 0; i < points.length - 1; i++) {
    const pA = points[i], pB = points[i + 1];
    const t = norm3([pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]]);
    const up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const b = norm3(cross3(t, up));
    const c = cross3(b, t);

    for (let s = 0; s < radialSegs; s++) {
      const a0 = (s / radialSegs) * Math.PI * 2;
      const a1 = ((s + 1) / radialSegs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const n0 = [b[0] * c0 + c[0] * s0, b[1] * c0 + c[1] * s0, b[2] * c0 + c[2] * s0];
      const n1 = [b[0] * c1 + c[0] * s1, b[1] * c1 + c[1] * s1, b[2] * c1 + c[2] * s1];
      const v0 = [pA[0] + n0[0] * radius, pA[1] + n0[1] * radius, pA[2] + n0[2] * radius];
      const v1 = [pA[0] + n1[0] * radius, pA[1] + n1[1] * radius, pA[2] + n1[2] * radius];
      const v2 = [pB[0] + n1[0] * radius, pB[1] + n1[1] * radius, pB[2] + n1[2] * radius];
      const v3 = [pB[0] + n0[0] * radius, pB[1] + n0[1] * radius, pB[2] + n0[2] * radius];
      pushQuad(verts, v0, v1, v2, v3, n0, n1, n1, n0, [0, 0], [1, 0], [1, 1], [0, 1], mat, part);
    }
  }
}

function buildCardMesh() {
  const verts = [];
  const hw = CARD_W * 0.5, hh = CARD_H * 0.5, hz = CARD_THICK * 0.5;

  const fn = transformCardNormal(0, 0, 1);
  pushQuad(verts,
    transformCardLocal(-hw, -hh, hz), transformCardLocal(hw, -hh, hz),
    transformCardLocal(hw, hh, hz), transformCardLocal(-hw, hh, hz),
    fn, fn, fn, fn, [0, 1], [1, 1], [1, 0], [0, 0], 0, 0
  );
  const bn = transformCardNormal(0, 0, -1);
  pushQuad(verts,
    transformCardLocal(hw, -hh, -hz), transformCardLocal(-hw, -hh, -hz),
    transformCardLocal(-hw, hh, -hz), transformCardLocal(hw, hh, -hz),
    bn, bn, bn, bn, [0, 1], [1, 1], [1, 0], [0, 0], 1, 0
  );

  const rad = 0.020, segs = 6, ring = [];
  const cDefs = [
    { cx:  hw - rad, cy:  hh - rad, a0: 0,             a1: Math.PI * 0.5 },
    { cx: -hw + rad, cy:  hh - rad, a0: Math.PI * 0.5, a1: Math.PI },
    { cx: -hw + rad, cy: -hh + rad, a0: Math.PI,       a1: Math.PI * 1.5 },
    { cx:  hw - rad, cy: -hh + rad, a0: Math.PI * 1.5, a1: Math.PI * 2.0 }
  ];
  for (const cd of cDefs) {
    for (let s = 0; s <= segs; s++) {
      const a = lerp(cd.a0, cd.a1, s / segs);
      ring.push({ x: cd.cx + Math.cos(a) * rad, y: cd.cy + Math.sin(a) * rad, nx: Math.cos(a), ny: Math.sin(a) });
    }
  }
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const na = transformCardNormal(a.nx, a.ny, 0), nb = transformCardNormal(b.nx, b.ny, 0);
    pushQuad(verts,
      transformCardLocal(a.x, a.y, hz), transformCardLocal(b.x, b.y, hz),
      transformCardLocal(b.x, b.y, -hz), transformCardLocal(a.x, a.y, -hz),
      na, nb, nb, na, [0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5], 2, 0
    );
  }

  addTube(verts, [
    transformCardLocal(0, -hh - 0.010, 0),
    transformCardLocal(0, -hh + 0.014, hz + 0.006),
    transformCardLocal(0, -hh + 0.044, hz + 0.005)
  ], 0.0044, 6, 3, 0);
  addTube(verts, [
    transformCardLocal(0, -hh - 0.010, 0),
    transformCardLocal(0, -hh + 0.014, -hz - 0.006),
    transformCardLocal(0, -hh + 0.044, -hz - 0.005)
  ], 0.0044, 6, 3, 0);

  const p0 = transformCardLocal(0, -hh - 0.008, 0);
  const p1 = [p0[0] * 0.85, lerp(p0[1], WAIST_Y, 0.38), p0[2] * 0.72];
  const p2 = [lerp(p0[0], 0.02, 0.70), lerp(p0[1], WAIST_Y, 0.74), lerp(p0[2], 0.06, 0.70)];
  const p3 = [0.02, WAIST_Y - 0.03, 0.06];
  const pickPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, inv = 1 - t;
    pickPts.push([
      inv*inv*inv*p0[0] + 3*inv*inv*t*p1[0] + 3*inv*t*t*p2[0] + t*t*t*p3[0],
      inv*inv*inv*p0[1] + 3*inv*inv*t*p1[1] + 3*inv*t*t*p2[1] + t*t*t*p3[1],
      inv*inv*inv*p0[2] + 3*inv*inv*t*p1[2] + 3*inv*t*t*p2[2] + t*t*t*p3[2]
    ]);
  }
  addTube(verts, pickPts, 0.0048, 7, 3, 0);
  return new Float32Array(verts);
}

function buildGiftBoxMesh() {
  const verts = [];
  // Matte midnight-velvet box body
  addBox(verts, 0, -0.07, 0, 0.56, 0.44, 0.56, 4, 0);
  // Asymmetric luxury vertical gold ribbon offset to the left so "tap me" sits cleanly on the velvet front
  addBox(verts, -0.16, -0.07, 0, 0.076, 0.446, 0.572, 3, 0);
  addBox(verts, 0, -0.07, 0, 0.572, 0.446, 0.076, 3, 0);

  // Dedicated front velvet face quad textured with foil-stamped "tap me" (mat = 6, part = 0)
  const fz = 0.2815;
  const fn = [0, 0, 1];
  pushQuad(verts,
    [-0.28, -0.29, fz], [0.28, -0.29, fz],
    [0.28,  0.15, fz], [-0.28,  0.15, fz],
    fn, fn, fn, fn, [0, 1], [1, 1], [1, 0], [0, 0], 6, 0
  );

  // Fitted lid + matching offset gold ribbon
  addBox(verts, 0, 0.20, 0, 0.60, 0.125, 0.60, 4, 1);
  addBox(verts, -0.16, 0.202, 0, 0.080, 0.132, 0.612, 3, 1);
  addBox(verts, 0, 0.202, 0, 0.612, 0.132, 0.080, 3, 1);

  addBox(verts, 0, 0.285, 0, 0.068, 0.052, 0.068, 3, 1);
  // thin gold trim along the bottom edge of the lid
  addBox(verts, 0, 0.1435, 0, 0.616, 0.012, 0.616, 3, 1);
  // two ribbon tails falling from the knot over the front-left of the lid
  addTube(verts, [[-0.02, 0.29, 0.03], [-0.09, 0.275, 0.17], [-0.15, 0.262, 0.29], [-0.19, 0.17, 0.318], [-0.23, 0.06, 0.322]], 0.018, 6, 3, 1);
  addTube(verts, [[0.0, 0.29, 0.03], [-0.04, 0.275, 0.18], [-0.08, 0.262, 0.30], [-0.10, 0.18, 0.318], [-0.115, 0.09, 0.322]], 0.016, 6, 3, 1);
  const loopAngles = [0.42, Math.PI - 0.42, Math.PI + 0.42, -0.42];
  for (const ang of loopAngles) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * Math.PI;
      const r = Math.sin(t) * 0.21;
      const y = 0.275 + Math.sin(t) * 0.14 + Math.sin(t * 2) * 0.02;
      const side = Math.sin(t) * 0.045;
      pts.push([r * ca - side * sa, y, r * sa + side * ca]);
    }
    addTube(verts, pts, 0.022, 6, 3, 1);
  }

  const tagW = 0.21, tagH = 0.105;
  const tx = 0.18, ty = 0.12, tz = 0.325;
  const nF = norm3([0.15, 0.05, 0.98]);
  pushQuad(verts,
    [tx - tagW * 0.5, ty - tagH * 0.5, tz],
    [tx + tagW * 0.5, ty - tagH * 0.5, tz - 0.02],
    [tx + tagW * 0.5, ty + tagH * 0.5, tz - 0.02],
    [tx - tagW * 0.5, ty + tagH * 0.5, tz],
    nF, nF, nF, nF, [0, 1], [1, 1], [1, 0], [0, 0], 5, 1
  );
  addTube(verts, [[0.03, 0.27, 0.04], [0.14, 0.23, 0.25], [tx, ty + tagH * 0.5, tz - 0.01]], 0.004, 5, 3, 1);
  return new Float32Array(verts);
}

const cardMeshData = buildCardMesh();
const cardVertexCount = cardMeshData.length / MESH_STRIDE;
const giftMeshData = buildGiftBoxMesh();
const giftVertexCount = giftMeshData.length / MESH_STRIDE;
