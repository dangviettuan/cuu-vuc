"""Antler-mask compositing (deterministic): inside the hand-placed antler mask take the generated
(or translated antler-key) pixels, outside keep the D2 frame byte-identical.

Mask = all cells with y < boundary(x), where boundary is a hand-placed polyline (pack coords, left-facing),
linearly interpolated, for x inside the polyline's x range only. The polylines are listed in MASKS and
recorded in each frame's provenance.
"""
import sys
sys.path.insert(0, sys.path[0])
from d3lib import *

# key -> polyline [(x, y), ...] (pack coords). Pixels strictly above the line are 'antler mask'.
MASKS = {
    'mg_idle0': [(30, 140), (100, 132), (106, 127), (140, 125), (160, 132), (175, 140), (240, 142), (290, 150), (360, 150)],
}


def mask_from_poly(poly):
    m = np.zeros((270, 400), bool)
    xs = np.array([p[0] for p in poly], float); ys = np.array([p[1] for p in poly], float)
    for x in range(int(xs.min()), int(xs.max()) + 1):
        b = np.interp(x, xs, ys)
        m[:int(np.ceil(b)), x] = True
    return m


def composite(d2, gen, mask):
    out = d2.copy()
    out[mask] = gen[mask]
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0)
    out[out[..., 3] == 0, :3] = 0
    return out


def mask_overlay(d2, final, mask, path):
    """Evidence: diff image. grey = unchanged D2, white = changed pixel; mask outline blue."""
    a = d2[..., 3] > 0; b = final[..., 3] > 0
    ch = (d2 != final).any(-1)
    img = np.zeros((270, 400, 3), np.uint8); img[:] = (30, 30, 30)
    img[a | b] = (90, 90, 90)
    img[ch] = (255, 255, 255)
    edge = mask ^ np.roll(mask, 1, 0)
    img[edge] = (60, 120, 255)
    outside_changed = int((ch & ~mask).sum())
    Image.fromarray(img).resize((800, 540), Image.NEAREST).save(path)
    return outside_changed


def antler_classes(rgba, mask):
    """Rough colour classes inside the mask (for the 0.6x asymmetry check; a 'hand mask' proxy).
    charred: dark low-saturation wood or amber crack; ribbon: muted rust; living: everything else opaque."""
    a = (rgba[..., 3] > 0) & mask
    rgb = rgba[..., :3].astype(int)
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1); mn = rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    luma = 0.299 * R + 0.587 * G + 0.114 * B
    hue = hue_deg(rgb)
    rib = a & (hue < 20) | a & (hue > 340)
    rib &= (sat > 0.35) & (R > 90) & (R - G > 40)
    amber = a & (hue >= 18) & (hue <= 50) & (sat > 0.6) & (R > 170) & ~rib
    char = a & ((luma < 75) & (sat < 0.45) | amber) & ~rib
    living = a & ~char & ~rib
    return dict(charred=int(char.sum()), living=int(living.sum()), ribbon=int(rib.sum()), ember_cracks=int(amber.sum()))
