"""Decision D-3 palette map (deterministic; maps existing pixels, never adds or moves any).
Canon bases (picks B / SC-1 §5) -> per material a 3-step ramp (light, base, dark) plus an outline step.
  light   = base mixed 30% toward warm pale #f2e6c4 (top light)
  dark    = base x 0.68
  outline = base x 0.45, raised uniformly until max channel >= 28 (never black)
Sword metal uses the shared-palette steel #b9c2c4 (Diệp's spear head); scabbard/grip use the belt/strap leathers.
Thread #C8323C is allowed only inside the declared wrist box."""
import numpy as np
BASES = {
    'hair': (0x1f, 0x1a, 0x19), 'skin': (0xd9, 0xa2, 0x7c), 'coat': (0x4b, 0x5f, 0x45), 'tunic': (0x8a, 0x6a, 0x45),
    'belt': (0x4a, 0x34, 0x24), 'strap': (0x5e, 0x3f, 0x27), 'satchel': (0x7a, 0x55, 0x34), 'trousers': (0x3f, 0x3a, 0x33),
    'wraps': (0xa9, 0x9a, 0x78), 'boots': (0x3a, 0x2a, 0x20), 'steel': (0xb9, 0xc2, 0xc4),
}
THREAD = (0xC8, 0x32, 0x3C)
WARM = np.array((0xf2, 0xe6, 0xc4), float)

def ramp(base):
    b = np.array(base, float)
    light = b + 0.30 * (WARM - b)
    dark = b * 0.68
    ol = b * 0.45
    if ol.max() < 28: ol = ol * (28 / max(ol.max(), 1))
    if dark.max() < 28: dark = dark * (30 / max(dark.max(), 1))
    if base == BASES['hair']:  # hair is the darkest mass: keep its steps above the black floor
        dark = np.maximum(b * 0.85, 0); ol = dark
        if dark.max() < 26: dark = dark * (26 / dark.max())
        ol = dark
    return {'light': np.round(light), 'base': b, 'dark': np.round(dark), 'outline': np.round(ol)}

RAMPS = {m: ramp(b) for m, b in BASES.items()}
STEPS = ('light', 'base', 'dark')

def srgb_to_lab(rgb):
    c = np.asarray(rgb, float) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[..., 1] - 16; a = 500 * (f[..., 0] - f[..., 1]); bb = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, bb], -1)

PAL = [(m, s, RAMPS[m][s]) for m in BASES for s in STEPS]
PAL_LAB = srgb_to_lab(np.array([p[2] for p in PAL]))

def palette_table():
    return {m: {s: '#%02x%02x%02x' % tuple(int(v) for v in RAMPS[m][s]) for s in ('light', 'base', 'dark', 'outline')} for m in BASES}

def apply(cell, thread_box, exclude=()):
    """cell RGBA (binary alpha). Returns mapped cell, per-pixel (material, step) labels, log."""
    a = cell[..., 3] > 0; rgb = cell[..., :3].astype(float)
    lab = srgb_to_lab(rgb)
    out = cell.copy(); H, W = a.shape
    mat = np.full((H, W), '', object); step = np.full((H, W), '', object)
    allowed = [i for i, p in enumerate(PAL) if p[0] not in exclude]
    d = ((lab[..., None, :] - PAL_LAB[None, None, allowed, :]) ** 2 * np.array([0.6, 1.0, 1.0])).sum(-1)
    idx = np.array(allowed)[d.argmin(-1)]
    for y, x in zip(*np.nonzero(a)):
        m, s, c = PAL[idx[y, x]]
        mat[y, x], step[y, x] = m, s; out[y, x, :3] = c
    # thread: saturated red inside the wrist box only
    x0, y0, x1, y1 = thread_box
    r = rgb.astype(int); mx = r.max(-1); mn = r.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    from hk import hue_deg
    hue = hue_deg(r)
    red = a & ((hue >= 340) | (hue <= 18)) & (sat >= 0.45) & (r[..., 0] >= 110)
    box = np.zeros_like(a); box[y0:y1 + 1, x0:x1 + 1] = True
    thr = red & box
    out[thr, :3] = THREAD; mat[thr] = 'thread'; step[thr] = 'base'
    # coloured outline: silhouette-edge pixels -> their material's outline step, except a top-facing light pixel (rim)
    P = np.pad(a, 1)
    up_empty = ~P[:-2, 1:-1]
    edge = a & ~(P[:-2, 1:-1] & P[2:, 1:-1] & P[1:-1, :-2] & P[1:-1, 2:])
    kept_rim = 0; ol_n = 0
    for y, x in zip(*np.nonzero(edge)):
        m = mat[y, x]
        if m == 'thread': continue
        if step[y, x] == 'light' and up_empty[y, x]: kept_rim += 1; continue
        out[y, x, :3] = RAMPS[m]['outline']; step[y, x] = 'outline'; ol_n += 1
    log = {'thread_px': [[int(x), int(y)] for y, x in zip(*np.nonzero(thr))], 'red_outside_box_mapped': int((red & ~box).sum()),
           'edge_to_outline': ol_n, 'top_rim_light_kept': kept_rim,
           'material_counts': {m: int((mat == m).sum()) for m in list(BASES) + ['thread']}}
    return out, mat, step, log
