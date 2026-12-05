"""Deterministic post-processing and measurement helpers for Batch D3 (Mộc Giác).

Nothing in here draws or synthesises art. Operations are limited to:
  - placing an existing frame on a flat key canvas (NN integer upscale, for model INPUTS only),
  - chroma-keying the flat #FF00FF background out of generated output,
  - cropping, nearest-neighbour downscale by an integer factor (centre sample),
  - whole-pixel translation, mask compositing of generated pixels onto D2 pixels,
  - binary alpha, island removal, measuring.
Run with ~/cuuvuc-imagegen/.venv/bin/python (PIL + numpy).
"""
import hashlib, json, os
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = str(Path(__file__).resolve().parents[5])
D3 = ROOT + '/game/art/trial/batch-d3'
D2F = ROOT + '/game/art/trial/batch-d2/pack/frames'
MASTER = ROOT + '/game/art/trial/batch-d/pack/source/mocgiac-master.png'
KEYS = ['mg_idle0', 'mg_idle1', 'mg_walk0', 'mg_walk1', 'mg_walk2', 'mg_walk3', 'mg_low', 'mg_sweep',
        'mg_rear', 'mg_stomp', 'mg_charge', 'mg_bleed', 'mg_bow', 'mg_hurt', 'mg_stun', 'mg_down']
K = 3
PAD = 6           # canvas rows 0..5 are pad; cell row r = canvas rows PAD+3r .. PAD+3r+2
CW, CH = 1200, 816
MAGENTA = (255, 0, 255)
RESERVED = np.array([0xC8, 0x32, 0x3C])


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def load_rgba(path):
    return np.array(Image.open(path).convert('RGBA'))


def save_rgba(arr, path):
    Image.fromarray(arr.astype(np.uint8), 'RGBA').save(path, optimize=True)
    return sha(path)


def to_canvas(frame_rgba, dx=0, dy=0):
    """D2 1x frame -> 1200x816 magenta canvas, NN x3, top pad 6 (model input only)."""
    up = np.repeat(np.repeat(frame_rgba, K, 0), K, 1)
    can = np.zeros((CH, CW, 3), np.uint8)
    can[:] = MAGENTA
    a = up[..., 3] > 127
    ys, xs = np.nonzero(a)
    can[ys + PAD + dy, xs + dx] = up[ys, xs, :3]
    return can


def key_mask(rgb):
    """True where the generated pixel is background (magenta family incl. the darker vignette/shadow)."""
    a = rgb.astype(int)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    # magenta hue: R and B both well above G, R~B. Works for bright #FF00FF and the dark-magenta vignette.
    return ((np.minimum(R, B) - G) > 55) & (np.abs(R - B) < 80) & (np.maximum(R, B) > 60)


def despill(rgb, fg):
    """Edge pixels of the foreground that still carry magenta tint: replace with the mean of
    non-tinted opaque 8-neighbours (iterated). Purely a matte clean-up of generated pixels."""
    out = rgb.astype(int).copy()
    H, W = fg.shape
    for _ in range(3):
        R, G, B = out[..., 0], out[..., 1], out[..., 2]
        tint = fg & ((np.minimum(R, B) - G) > 25) & (np.abs(R - B) < 90)
        # only near the edge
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
                acc += np.roll(np.roll(out, dy, 0), dx, 1) * g[..., None]
                cnt += g
        fix = tint & (cnt > 0)
        out[fix] = acc[fix] // cnt[fix][:, None]
        # tinted pixels with no clean neighbour are dropped from the matte
        drop = tint & (cnt == 0)
        fg = fg & ~drop
    return out.astype(np.uint8), fg


def cutout_kx(raw_path):
    rgb = np.array(Image.open(raw_path).convert('RGB'))
    fg = ~key_mask(rgb)
    rgb2, fg2 = despill(rgb, fg)
    out = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    out[..., :3] = rgb2
    out[..., 3] = fg2 * 255
    out[~fg2, :3] = 0
    return out


def downscale_nn(kx, k=K, pad=PAD, oy=1, ox=1):
    """Crop pad rows, NN downscale by integer k, sampling the centre pixel (offset oy,ox) of each kxk block."""
    body = kx[pad:pad + 270 * k, :400 * k]
    small = body[oy::k, ox::k][:270, :400].copy()
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    small[small[..., 3] == 0, :3] = 0
    return small


def remove_islands(rgba, min_px=4):
    """Drop detached opaque components smaller than min_px (4-connectivity). Returns arr, removed count."""
    a = rgba[..., 3] > 0
    H, W = a.shape
    lab = np.zeros((H, W), int); n = 0; removed = 0
    sizes = {}
    for y in range(H):
        for x in range(W):
            if a[y, x] and lab[y, x] == 0:
                n += 1; stack = [(y, x)]; lab[y, x] = n; pts = []
                while stack:
                    cy, cx = stack.pop(); pts.append((cy, cx))
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and lab[ny, nx] == 0:
                            lab[ny, nx] = n; stack.append((ny, nx))
                sizes[n] = pts
    out = rgba.copy()
    for n, pts in sizes.items():
        if len(pts) < min_px:
            for (y, x) in pts:
                out[y, x] = 0
            removed += len(pts)
    return out, removed


def translate(rgba, dx, dy):
    out = np.zeros_like(rgba)
    H, W = rgba.shape[:2]
    ys, xs = np.nonzero(rgba[..., 3])
    ny, nx = ys + dy, xs + dx
    ok = (ny >= 0) & (ny < H) & (nx >= 0) & (nx < W)
    out[ny[ok], nx[ok]] = rgba[ys[ok], xs[ok]]
    return out


# ---------------- measurement (packet §1 definitions) ----------------

def mirror(rgba):
    return rgba[:, ::-1]


def measure(rgba_pack, idle0_pack=None):
    """rgba_pack: left-facing 400x270 frame. Returns dict in right-facing texture coords."""
    tex = mirror(rgba_pack)
    a = tex[..., 3] > 0
    ys, xs = np.nonzero(a)
    m = {}
    m['top_row'] = int(ys.min()) if len(ys) else None
    m['height'] = int(270 - ys.min()) if len(ys) else 0
    m['bottom_row'] = int(ys.max())
    m['front_tex'] = int(xs.max()); m['rear_tex'] = int(xs.min())
    band = a[170:270]
    by, bx = np.nonzero(band)
    m['centroid_tex'] = round(float(bx.mean()), 1) if len(bx) else None
    m['opaque_px'] = int(a.sum())
    # contacts on row 269 (texture coords) as spans
    row = a[269]
    spans = []; x = 0
    while x < 400:
        if row[x]:
            s = x
            while x < 400 and row[x]:
                x += 1
            spans.append([s, x - 1])
        else:
            x += 1
    m['contacts_269_tex'] = spans
    rgb = tex[..., :3].astype(int)
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    m['ember'] = int((a & (R >= 150) & (R - B >= 70) & (R - G >= 50)).sum())
    luma = 0.299 * R + 0.587 * G + 0.114 * B
    m['dark'] = int((a & (luma < 40)).sum())
    d = np.sqrt(((rgb - RESERVED) ** 2).sum(-1))
    m['reserved_within24'] = int((a & (d <= 24)).sum())
    # saturated red: hue 345-15, sat >= .55
    mx = rgb.max(-1); mn = rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    hue = hue_deg(rgb)
    m['sat_red_px'] = int((a & (sat >= 0.55) & ((hue >= 345) | (hue <= 15)) & (mx > 60)).sum())
    m['colours'] = int(len(np.unique(tex[a][:, :3].reshape(-1, 3), axis=0))) if a.any() else 0
    m['row0_opaque'] = bool(a[0].any())
    m['alpha_values'] = sorted(int(v) for v in np.unique(tex[..., 3]))
    m['hooves_tex'] = hooves(rgba_pack)
    if idle0_pack is not None:
        m['iou_vs_idle0'] = round(iou(rgba_pack, idle0_pack), 3)
    return m


def hue_deg(rgb):
    r, g, b = [rgb[..., i] / 255.0 for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn
    h = np.zeros_like(mx)
    nz = d > 1e-6
    rr = nz & (mx == r); gg = nz & (mx == g) & ~rr; bb = nz & ~rr & ~gg
    h[rr] = (60 * ((g - b)[rr] / d[rr])) % 360
    h[gg] = 60 * ((b - r)[gg] / d[gg]) + 120
    h[bb] = 60 * ((r - g)[bb] / d[bb]) + 240
    return h


def iou(a_rgba, b_rgba):
    a = a_rgba[..., 3] > 0; b = b_rgba[..., 3] > 0
    return float((a & b).sum()) / max(1, float((a | b).sum()))


def antler_window_iou(a_rgba, b_rgba, rows=70):
    def win(x):
        al = x[..., 3] > 0
        t = np.nonzero(al.any(1))[0][0]
        w = np.zeros((rows, 400), bool)
        seg = al[t:t + rows]
        w[:seg.shape[0]] = seg
        return w
    A = win(a_rgba); B = win(b_rgba)
    return float((A & B).sum()) / max(1, float((A | B).sum()))


# ---- top-cropped canvases (framing constraint: canvas top edge = cell row `top`) ----
def to_canvas_top(frame_rgba, top, H):
    """D2 frame rows top..269 NN x3 onto a 1200xH magenta canvas; pad = H - 3*(270-top) rows at the top."""
    pad = H - 3 * (270 - top)
    assert pad >= 0
    sub = frame_rgba[top:]
    up = np.repeat(np.repeat(sub, K, 0), K, 1)
    can = np.zeros((H, CW, 3), np.uint8); can[:] = MAGENTA
    a = up[..., 3] > 127
    ys, xs = np.nonzero(a)
    can[ys + pad, xs] = up[ys, xs, :3]
    return can, pad


def downscale_top(kx, top, pad, oy=1, ox=1):
    """Inverse of to_canvas_top: returns a full 400x270 cell (rows < top are empty)."""
    body = kx[pad:pad + (270 - top) * K, :400 * K]
    small_part = body[oy::K, ox::K][:270 - top, :400]
    small = np.zeros((270, 400, 4), np.uint8)
    small[top:top + small_part.shape[0]] = small_part
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    small[small[..., 3] == 0, :3] = 0
    return small


def hooves(rgba_pack, band=(240, 270), min_w=4):
    """Leg/hoof clusters in right-facing texture coords: opaque columns in rows band, grouped into runs
    (gaps of >=2 empty columns split). Each: [x0, x1, lowest_row]. A hoof with lowest_row 269 is planted."""
    tex = mirror(rgba_pack)
    a = tex[band[0]:band[1], :, 3] > 0
    cols = a.any(0)
    out = []; x = 0
    while x < 400:
        if cols[x]:
            s = x; gap = 0
            while x < 400 and (cols[x] or (x + 1 < 400 and cols[x + 1])):
                x += 1
            e = x - 1
            if e - s + 1 >= min_w:
                sub = a[:, s:e + 1]
                low = band[0] + int(np.nonzero(sub.any(1))[0].max())
                out.append([s, e, low])
        x += 1
    return out


def to_canvas_box(frame_rgba, top, x0, W, H):
    """Framing constraint in x and y: cell rows top..269, pack columns x0..x0+W/3-1, NN x3 onto WxH magenta; pad rows on top."""
    pad = H - 3 * (270 - top)
    sub = frame_rgba[top:, x0:x0 + W // 3]
    up = np.repeat(np.repeat(sub, K, 0), K, 1)
    can = np.zeros((H, W, 3), np.uint8); can[:] = MAGENTA
    a = up[..., 3] > 127
    ys, xs = np.nonzero(a)
    can[ys + pad, xs] = up[ys, xs, :3]
    return can, pad


def downscale_box(kx, top, x0, pad, oy=1, ox=1):
    body = kx[pad:pad + (270 - top) * K]
    part = body[oy::K, ox::K][:270 - top]
    small = np.zeros((270, 400, 4), np.uint8)
    w = min(part.shape[1], 400 - x0)
    small[top:top + part.shape[0], x0:x0 + w] = part[:, :w]
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    small[small[..., 3] == 0, :3] = 0
    return small
