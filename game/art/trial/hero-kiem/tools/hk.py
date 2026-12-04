"""Deterministic helpers for the hero `kiem` master (W1-2 step 1). Nothing here draws art.
Allowed operations: NN integer upscale of an existing frame onto a flat key canvas (model INPUT only), crop of a
reference image (model INPUT only), chroma-key cutout + edge despill of generated output, integer NN downscale,
binary alpha, island removal, whole-pixel translation, measuring, side-by-side sheets.
Run with ~/cuuvuc-imagegen/.venv/bin/python."""
import hashlib, json, os
import numpy as np
from PIL import Image

ROOT = '/Users/tuandang/Workspace/personal/cuu-vuc'
HK = ROOT + '/game/art/trial/hero-kiem'
K = 12                      # generation scale (canvas px per logical px)
SRC_K = 3                   # kept source scale (cut3x)
# canvas window in the GENERATED 72x76 cell coordinates (old cell): cols 12..59, rows 24..75
WIN_X0, WIN_Y0, WIN_W, WIN_H = 12, 24, 48, 52
# delivery cell (lead decision D-2: wider cell, same foot anchor)
CELL_W, CELL_H = 128, 116
ANCHOR = (64, 100)          # feet centre x (pixel edge), sole row
OFF = (ANCHOR[0] - 36, ANCHOR[1] - 72)   # old cell -> new cell offset (+28, +28)
MAGENTA = (255, 0, 255)
RESERVED = np.array([0xC8, 0x32, 0x3C])


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def load(path):
    return np.array(Image.open(path).convert('RGBA'))


def save(arr, path):
    Image.fromarray(arr.astype(np.uint8), 'RGBA' if arr.shape[-1] == 4 else 'RGB').save(path, optimize=True)
    return sha(path)


def base_canvas(frame72):
    """72x76 frame -> window crop -> NN xK on flat magenta (model input only)."""
    win = frame72[WIN_Y0:WIN_Y0 + WIN_H, WIN_X0:WIN_X0 + WIN_W]
    up = np.repeat(np.repeat(win, K, 0), K, 1)
    can = np.zeros(up.shape[:2] + (3,), np.uint8); can[:] = MAGENTA
    a = up[..., 3] > 127
    can[a] = up[a, :3]
    return can


def key_mask(rgb):
    a = rgb.astype(int); R, G, B = a[..., 0], a[..., 1], a[..., 2]
    t = int(os.environ.get('HK_KEY_T', '55'))  # key threshold; 30 for washed-out lilac backgrounds (logged per frame)
    return ((np.minimum(R, B) - G) > t) & (np.abs(R - B) < 80) & (np.maximum(R, B) > 60)


def despill(rgb, fg):
    out = rgb.astype(int).copy()
    for _ in range(3):
        R, G, B = out[..., 0], out[..., 1], out[..., 2]
        tint = fg & ((np.minimum(R, B) - G) > 25) & (np.abs(R - B) < 90)
        bgn = np.zeros_like(fg)
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                bgn |= np.roll(np.roll(~fg, dy, 0), dx, 1)
        tint &= bgn
        if not tint.any():
            break
        good = fg & ~tint
        acc = np.zeros(out.shape, int); cnt = np.zeros(fg.shape, int)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                g = np.roll(np.roll(good, dy, 0), dx, 1)
                acc += np.roll(np.roll(out, dy, 0), dx, 1) * g[..., None]; cnt += g
        fix = tint & (cnt > 0)
        out[fix] = acc[fix] // cnt[fix][:, None]
        fg = fg & ~(tint & (cnt == 0))
    return out.astype(np.uint8), fg


def cutout(raw_path):
    rgb = np.array(Image.open(raw_path).convert('RGB'))
    fg = ~key_mask(rgb)
    rgb2, fg2 = despill(rgb, fg)
    out = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    out[..., :3] = rgb2; out[..., 3] = fg2 * 255; out[~fg2, :3] = 0
    return out


def nn_down(img, k, off):
    """Integer NN downscale by k, sampling pixel `off` of each kxk block; binary alpha."""
    small = img[off::k, off::k].copy()
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    small[small[..., 3] == 0, :3] = 0
    return small


def islands(rgba, min_px=4):
    a = rgba[..., 3] > 0; H, W = a.shape
    lab = np.zeros((H, W), int); n = 0; comps = []
    for y in range(H):
        for x in range(W):
            if a[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n; pts = []
                while st:
                    cy, cx = st.pop(); pts.append((cy, cx))
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; st.append((ny, nx))
                comps.append(pts)
    return comps


def remove_islands(rgba, min_px=4):
    out = rgba.copy(); removed = []
    for pts in islands(rgba):
        if len(pts) < min_px:
            for y, x in pts:
                out[y, x] = 0
            removed.append([[int(x), int(y)] for y, x in pts])
    return out, removed


def translate(rgba, dx, dy):
    out = np.zeros_like(rgba); H, W = rgba.shape[:2]
    ys, xs = np.nonzero(rgba[..., 3]); ny, nx = ys + dy, xs + dx
    ok = (ny >= 0) & (ny < H) & (nx >= 0) & (nx < W)
    out[ny[ok], nx[ok]] = rgba[ys[ok], xs[ok]]
    return out


def place_in_cell(win1x, dx=0, dy=0):
    """Window (48x52, old-cell window coords) -> 128x116 delivery cell, plus a whole-pixel shift."""
    cell = np.zeros((CELL_H, CELL_W, 4), np.uint8)
    x0, y0 = WIN_X0 + OFF[0] + dx, WIN_Y0 + OFF[1] + dy
    h, w = win1x.shape[:2]
    cell[y0:y0 + h, x0:x0 + w] = win1x
    return cell


def measure(cell):
    a = cell[..., 3] > 0; ys, xs = np.nonzero(a)
    rgb = cell[..., :3].astype(int)
    m = {'cell': [CELL_W, CELL_H], 'anchor': list(ANCHOR)}
    m['bbox'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    m['top_row'] = int(ys.min()); m['bottom_row'] = int(ys.max())
    m['height'] = int(ys.max() - ys.min() + 1)
    sole = a[ANCHOR[1]:ANCHOR[1] + 2]
    sx = np.nonzero(sole.any(0))[0]
    m['sole_row_opaque_cols'] = [int(sx.min()), int(sx.max())] if len(sx) else None
    m['feet_centre_x'] = (int(sx.min()) + int(sx.max()) + 1) / 2 if len(sx) else None
    bx0, by0 = 31 + OFF[0], 28 + OFF[1]
    box = a[by0:by0 + 44, bx0:bx0 + 10]
    m['body_box_cell'] = [bx0, by0, 10, 44]
    m['body_box_coverage'] = round(float(box.mean()), 3)
    m['body_rows_with_pixels_in_box'] = int(box.any(1).sum())
    outside = a.copy(); outside[by0:by0 + 44, bx0:bx0 + 10] = False
    m['opaque_px'] = int(a.sum()); m['opaque_outside_box'] = int(outside.sum())
    cols = np.nonzero(a.any(0))[0]
    m['x_extent'] = [int(cols.min()), int(cols.max())]
    m['margin_ok'] = bool(not a[0].any() and not a[-1].any() and not a[:, 0].any() and not a[:, -1].any())
    d = np.sqrt(((rgb - RESERVED) ** 2).sum(-1))
    near = a & (d <= 24)
    m['reserved_within24_px'] = int(near.sum())
    m['reserved_within24_at'] = [[int(x), int(y)] for y, x in zip(*np.nonzero(near))][:20]
    mx = rgb.max(-1); mn = rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    hue = hue_deg(rgb)
    red = a & (sat >= 0.55) & ((hue >= 345) | (hue <= 15)) & (mx > 60)
    m['sat_red_px'] = int(red.sum()); m['sat_red_at'] = [[int(x), int(y)] for y, x in zip(*np.nonzero(red))][:20]
    m['colours'] = int(len(np.unique(cell[a][:, :3], axis=0)))
    m['alpha_values'] = sorted(int(v) for v in np.unique(cell[..., 3]))
    m['islands'] = [len(p) for p in islands(cell)]
    luma = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    m['mean_luma'] = round(float(luma[a].mean()), 1)
    return m


def hue_deg(rgb):
    r, g, b = [rgb[..., i] / 255.0 for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-9
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return np.where(mx - mn < 1e-6, 0, h)
