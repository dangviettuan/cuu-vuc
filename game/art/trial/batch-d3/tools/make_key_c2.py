"""Cycle 2, Phase A model INPUTS (never shipped). Logged to inputs/c2/inputs.json.
 1. in-d3idle0-top79-k3.png: the round-1 key frame (frames/mg_idle0.png) NN x3 on 1200x576 magenta, canvas top = cell row 79.
 2. in-d3idle0-nochar-top79-k3.png: same, with the old charred antler + strips (charred/ribbon colour classes inside the
    antler mask, pack x>=160, rows<132) replaced by flat magenta, so the model has empty space to paint a new antler in.
    Removal of pixels from an INPUT only; no pixel is drawn.
 3. in-rear-charred.png: crop of the generated mg_rear 3x cutout around its charred antler (identity reference), on magenta.
"""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
from compose import MASKS, mask_from_poly
out = D3 + '/inputs/c2'; os.makedirs(out, exist_ok=True)
log = {}
f = load_rgba(D3 + '/frames/mg_idle0.png')
can, pad = to_canvas_top(f, 79, 576)
p = out + '/in-d3idle0-top79-k3.png'; Image.fromarray(can, 'RGB').save(p, optimize=True)
log[p] = dict(src=D3 + '/frames/mg_idle0.png', src_sha256=sha(D3 + '/frames/mg_idle0.png'), op='to_canvas_top(top=79,H=576)', pad=pad, sha256=sha(p))
# charred/ribbon classes
m = mask_from_poly(MASKS['mg_idle0'])
rgb = f[..., :3].astype(int); R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1); luma = .299 * R + .587 * G + .114 * B
hue = hue_deg(rgb)
op = f[..., 3] > 0
reg = np.zeros_like(m); reg[:132, 160:] = True
rib = op & ((hue < 20) | (hue > 340)) & (sat > .3) & (R > 80) & (R - G > 30)
amb = op & (hue >= 15) & (hue <= 55) & (sat > .5) & (R > 150)
char = op & (((luma < 80) & (sat < .5)) | amb | rib) & m & reg
# grow by 1 px to catch anti-alias rim pixels of the old antler (input only)
g = char.copy()
for dy, dx in [(-1,0),(1,0),(0,-1),(0,1)]:
    g |= np.roll(np.roll(char, dy, 0), dx, 1)
g &= m & reg & op
# plus every remaining opaque pixel of the old crown fragments right of the head (pack x>=168, rows<134, inside the mask)
reg2 = np.zeros_like(m); reg2[:134, 168:] = True; reg2[:140, 200:] = True
g |= op & m & reg2
f2 = f.copy(); f2[g] = 0
can2, _ = to_canvas_top(f2, 79, 576)
p = out + '/in-d3idle0-nochar-top79-k3.png'; Image.fromarray(can2, 'RGB').save(p, optimize=True)
log[p] = dict(src=D3 + '/frames/mg_idle0.png', op='charred+ribbon colour classes inside MASKS[mg_idle0] & rows<132 & x>=160, grown 1px, plus all opaque mask px at x>=168 rows<134 and x>=200 rows<140, set transparent -> magenta; then to_canvas_top(79,576)', removed_px=int(g.sum()), sha256=sha(p))
Image.fromarray(np.where(g[..., None], 255, 40).astype(np.uint8).repeat(3, -1)).resize((800, 540), Image.NEAREST).save(D3 + '/sheets/c2-inputA-removed-mask.png')
r = load_rgba(D3 + '/source/mg_rear.cut3x.png')
crop = r[10:230, 585:810]
flat = np.zeros(crop.shape[:2] + (3,), np.uint8); flat[:] = MAGENTA
a = crop[..., 3] > 127; flat[a] = crop[a, :3]
p = out + '/in-rear-charred.png'; Image.fromarray(flat, 'RGB').save(p, optimize=True)
log[p] = dict(src=D3 + '/source/mg_rear.cut3x.png', src_sha256=sha(D3 + '/source/mg_rear.cut3x.png'), op='crop rows 10:230 cols 585:810, alpha>127 over magenta', sha256=sha(p))
json.dump(log, open(out + '/inputs.json', 'w'), indent=1)
print(json.dumps({k: v.get('removed_px', '') for k, v in log.items()}, indent=1))
# 1x version of input 2 (r1 key minus its old charred antler + strips): the base layer for c2_layer.py
save_rgba(f2, out + '/base-r1-nochar.1x.png')
