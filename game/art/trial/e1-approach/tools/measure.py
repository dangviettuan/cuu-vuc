# Deterministic measurements (no pixel changes).
import numpy as np
from PIL import Image
LUM = np.array([0.299, 0.587, 0.114])

def load(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(float)

def seam_bands(a_col, b_col, band=8):
    """a_col, b_col: (810,3). Returns per-band (bandmean_diff, pixelwise_diff)."""
    n = (len(a_col) // band) * band
    A = a_col[:n].reshape(-1, band, 3); B = b_col[:n].reshape(-1, band, 3)
    bm = np.abs(A.mean(1) - B.mean(1)).mean(1)          # |mean colour difference|, averaged over RGB
    pw = np.abs(A - B).mean((1, 2))                      # pixelwise mean abs diff
    return bm, pw

def lane_top(img, c0, c1, lo=600, hi=690, smooth=15):
    """Row of maximal luminance step (mean rows r..r+7 minus r-8..r-1) per column, columns smoothed."""
    L = img @ LUM
    k = np.ones(smooth) / smooth
    Ls = np.apply_along_axis(lambda r: np.convolve(r, k, mode='same'), 1, L[:, c0:c1])
    cs = np.cumsum(np.vstack([np.zeros((1, Ls.shape[1])), Ls]), 0)
    rows = np.arange(lo, hi)
    below = (cs[rows + 8] - cs[rows]) / 8
    above = (cs[rows] - cs[rows - 8]) / 8
    step = below - above
    return rows[step.argmax(0)], step.max(0)

def registration(out, e1, x0=904, y0=3, w=520, search=16, step=1):
    """Find integer (dx,dy) so that out[y0+dy+r, x0+dx+c] best matches e1[r, c] over the E1 context window.
    Uses luminance at full res on an interior window (rows 20..790, cols 8..w-8). Returns best (dx,dy,mad) and mad at (0,0)."""
    Lo = out @ LUM; Le = e1 @ LUM
    R = slice(20, 790); C0, C1 = 8, w - 8
    best = None
    res = {}
    for dy in range(-search, search + 1, step):
        for dx in range(-search, search + 1, step):
            a = Lo[y0 + dy + 20:y0 + dy + 790, x0 + dx + C0:x0 + dx + C1]
            if a.shape != (770, C1 - C0):
                continue
            m = np.abs(a - Le[R, C0:C1]).mean()
            res[(dx, dy)] = m
            if best is None or m < best[2]:
                best = (dx, dy, m)
    return best, res.get((0, 0))


# SC-1 section 4 saturated-red family: hue 345..15 deg, saturation >= 0.55 (value >= 0.25 to skip near-black)
def redmask(A):
    a = A / 255.0; mx = a.max(2); mn = a.min(2); d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.zeros_like(mx)
    m = (mx == r) & (d > 0); h[m] = ((g - b)[m] / d[m]) % 6
    m = (mx == g) & (d > 0); h[m] = (b - r)[m] / d[m] + 2
    m = (mx == b) & (d > 0); h[m] = (r - g)[m] / d[m] + 4
    h = h * 60
    return ((h >= 345) | (h <= 15)) & (s >= 0.55) & (mx >= 0.25)
