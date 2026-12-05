"""Salience-weighted block mode (deterministic selection of an existing colour per block; nothing drawn).
Per k x k block: bin opaque pixels at 4 bits/channel; score(bin) = count * (1 + dist(bin mean, block mean)/48);
bins under min_frac of the block are ignored unless no bin passes. Output = mean colour of the winning bin.
Opaque if block coverage >= 50%. Thin dark/bright landmarks (strap, guard, thread) survive more often than with plain mode."""
import numpy as np

def sal_mode(img, k, min_frac=0.12, w=48.0, oy=0, ox=0):
    img = img[oy:, ox:]
    H, W = img.shape[:2]; h, w_ = H // k, W // k
    b = img[:h * k, :w_ * k].reshape(h, k, w_, k, 4).transpose(0, 2, 1, 3, 4).reshape(h, w_, k * k, 4).astype(int)
    a = b[..., 3] > 127; cov = a.mean(-1)
    out = np.zeros((h, w_, 4), np.uint8)
    for y in range(h):
        for x in range(w_):
            if cov[y, x] < 0.5: continue
            px = b[y, x][a[y, x]][:, :3]
            code = ((px >> 4) * np.array([256, 16, 1])).sum(-1)
            mean = px.mean(0)
            vals, inv = np.unique(code, return_inverse=True)
            best, bs = None, -1
            n_all = len(px)
            for i in range(len(vals)):
                sel = px[inv == i]; n = len(sel)
                if n < min_frac * k * k: continue
                s = n * (1 + np.sqrt(((sel.mean(0) - mean) ** 2).sum()) / w)
                if s > bs: bs, best = s, sel.mean(0)
            if best is None:
                n = np.bincount(inv); best = px[inv == n.argmax()].mean(0)
            out[y, x, :3] = np.round(best); out[y, x, 3] = 255
    return out
