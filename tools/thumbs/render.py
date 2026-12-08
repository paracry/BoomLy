# Software point renderer used to make flower thumbnails (same lighting as the app, no WebGL).
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
from PIL import Image, ImageDraw
def render(name, yaw=0.0, pitch=0.10, W=420, H=560, label=None, zoom=0.82, yoff=0.05, psz=1):
    a = np.fromfile(os.path.join(HERE, 'tmp', name + '.bin'), dtype=np.float32).reshape(-1, 10)
    p, n, c, sz = a[:, :3].copy(), a[:, 3:6].copy(), a[:, 6:9], a[:, 9]
    def rot(v):
        cy, sy = np.cos(yaw), np.sin(yaw)
        x = v[:, 0] * cy + v[:, 2] * sy; z = -v[:, 0] * sy + v[:, 2] * cy; y = v[:, 1]
        cx, sx = np.cos(pitch), np.sin(pitch)
        return np.stack([x, y * cx - z * sx, y * sx + z * cx], 1)
    p = rot(p); n = rot(n); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-6
    V = np.array([0, 0, 2.65]) - p; V /= np.linalg.norm(V, axis=1, keepdims=True)
    L = np.array([-0.38, 0.58, 0.72]); L /= np.linalg.norm(L)
    ndl = n @ L; facing = np.sum(n * V, 1)
    key = np.clip(ndl, 0, None); back = np.clip(-ndl, 0, None) * 0.22
    rb = 1 - np.abs(facing); rim = rb * rb * (0.62 + 0.38 * rb) * 0.38
    shadow = c * (0.38 + 0.62 * c) * 0.36
    lit = c * (0.24 + 1.12 * key + back)[:, None]
    t = np.clip((ndl + 0.35) / 0.9, 0, 1); t = t * t * (3 - 2 * t)
    col = shadow + (lit - shadow) * t[:, None] + c * rim[:, None] * np.array([1.16, 1.08, 1.02])
    col = np.clip(col, 0, 1); col = col + (col * col * (3 - 2 * col) - col) * 0.26
    lum = col @ np.array([0.299, 0.587, 0.114]); col = np.clip(lum[:, None] + (col - lum[:, None]) * 1.18, 0, 1)
    zd = np.maximum(0.45, 2.65 - p[:, 2]); f = 1.98 / zd
    sx = (p[:, 0] * zoom * f) / (W / H); sy = (p[:, 1] * zoom + yoff) * f
    px = ((sx * 0.5 + 0.5) * W).astype(int); py = ((0.5 - sy * 0.5) * H).astype(int)
    order = np.argsort(p[:, 2])
    img = np.zeros((H, W, 3), np.float32); img[:] = [0.03, 0.025, 0.04]
    offs = [(0,0),(1,0),(0,1),(1,1)] if psz == 1 else [(dx,dy) for dx in range(-1,3) for dy in range(-1,3)]
    zs = p[order, 2]
    for dx, dy in offs:
        X = px[order] + dx; Y = py[order] + dy
        ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H)
        lin = (Y * W + X)[ok]; cc = col[order][ok]
        rev = lin[::-1]
        u, first = np.unique(rev, return_index=True)   # nearest (last drawn) per pixel
        last = len(lin) - 1 - first
        if dx == offs[0][0] and dy == offs[0][1]:
            zbuf = np.full(W * H, -1e9, np.float32)
        zz = zs[ok][last]
        better = zz > zbuf[u]
        zbuf[u[better]] = zz[better]
        img.reshape(-1, 3)[u[better]] = cc[last][better]
    im = Image.fromarray((img * 255).astype(np.uint8))
    if label: ImageDraw.Draw(im).text((8, 8), label, fill=(240, 220, 160))
    return im
if __name__ == '__main__':
    names = sys.argv[1].split(','); out = sys.argv[2]
    yaw = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
    ims = [render(nm, yaw=yaw, label=nm) for nm in names]
    cols = min(4, len(ims)); rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 420, rows * 560))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * 420, (i // cols) * 560))
    sheet.save(out)
