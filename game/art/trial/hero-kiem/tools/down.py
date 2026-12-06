"""Alternative integer downscales of the 12x cutout (deterministic): box mean and block mode (dominant colour after
coarse 4-bit-per-channel binning, output = mean of the pixels in the dominant bin). Alpha: block coverage >= 50%."""
import sys; sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *

def blocks(img, k):
    H, W = img.shape[:2]; h, w = H // k, W // k
    return img[:h * k, :w * k].reshape(h, k, w, k, -1).transpose(0, 2, 1, 3, 4).reshape(h, w, k * k, -1)

def box_down(img, k):
    b = blocks(img, k).astype(float); a = b[..., 3] > 127
    cov = a.mean(-1); cnt = np.maximum(a.sum(-1), 1)
    rgb = (b[..., :3] * a[..., None]).sum(-2) / cnt[..., None]
    out = np.zeros(cov.shape + (4,), np.uint8)
    on = cov >= 0.5; out[on, :3] = np.round(rgb[on]); out[on, 3] = 255
    return out

def mode_down(img, k, bits=4):
    b = blocks(img, k).astype(int); a = b[..., 3] > 127
    cov = a.mean(-1); h, w = cov.shape
    out = np.zeros((h, w, 4), np.uint8)
    q = (b[..., :3] >> (8 - bits)); code = (q[..., 0] << (2 * bits)) | (q[..., 1] << bits) | q[..., 2]
    for y in range(h):
        for x in range(w):
            if cov[y, x] < 0.5: continue
            c = code[y, x][a[y, x]]; vals, n = np.unique(c, return_counts=True); best = vals[n.argmax()]
            sel = a[y, x] & (code[y, x] == best)
            out[y, x, :3] = np.round(b[y, x][sel][:, :3].mean(0)); out[y, x, 3] = 255
    return out
