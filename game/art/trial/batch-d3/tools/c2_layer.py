"""Cycle 2 Phase A layering (deterministic compositing of generated pixels; nothing drawn or moved except the
whole-pixel registration translate already applied by c2_key.py).
Layers, back to front, all inside MASKS['mg_idle0'] (outside the mask the result stays byte-identical to D2 idle0):
  base  = round-1 key minus its old charred antler and strips (inputs/c2/base-r1-nochar.1x.png; removal only)
  C     = the new generated charred antler: generated pixels in R = mask & x>=126 (pack) that are antler classes
          (charred / amber / ribbon) or that fall where the base is transparent
  L     = the round-1 living antler + head (base pixels in the mask, x<176, not charred class) -- kept in front,
          because the charred antler is the FAR antler.
usage: python c2_layer.py <gen key1x.png> <out.png>"""
import sys; sys.path.insert(0, sys.path[0])
from compose import *
from c2_key import ribbon_widths, MASK, d2


def classes(rgba):
    rgb = rgba[..., :3].astype(int); R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1); luma = .299 * R + .587 * G + .114 * B
    hue = hue_deg(rgb); op = rgba[..., 3] > 0
    rib = op & ((hue < 20) | (hue > 340)) & (sat > .3) & (R > 80) & (R - G > 30)
    amb = op & (hue >= 15) & (hue <= 55) & (sat > .5) & (R > 150)
    char = op & (((luma < 80) & (sat < .5)) | amb) & ~rib
    return char, rib, amb


def layer(gen, base):
    X = np.arange(400)[None, :].repeat(270, 0)
    bop = base[..., 3] > 0; gop = gen[..., 3] > 0
    gch, grb, gam = classes(gen)
    bch, _, _ = classes(base)
    L = MASK & bop & (X < 176) & ~bch
    R = MASK & (X >= 126) & ~L
    take = R & gop & (gch | grb | gam | ~bop)
    out = base.copy(); out[take] = gen[take]
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0); out[out[..., 3] == 0, :3] = 0
    return out, take


if __name__ == '__main__':
    gen = load_rgba(sys.argv[1]); base = load_rgba(D3 + '/inputs/c2/base-r1-nochar.1x.png')
    out, take = layer(gen, base)
    out, isl = remove_islands(out, 4)
    save_rgba(out, sys.argv[2])
    outside = mask_overlay(d2, out, MASK, os.path.splitext(sys.argv[2])[0] + '.diff.png')
    cls = antler_classes(out, MASK)
    print(json.dumps(dict(gen_px_taken=int(take.sum()), islands_removed=isl, outside_changed=outside,
                          top=int(np.nonzero((out[..., 3] > 0).any(1))[0].min()), classes=cls,
                          ratio=round(cls['charred'] / max(1, cls['living']), 3), ribbon=ribbon_widths(out))))
