"""raw 12x output -> cutout (12x) -> block-mode /4 (3x source) and /12 (1x) -> islands<4 removed
-> placed in the 128x116 cell with a whole-pixel translation so the lowest opaque row is the sole row (100) and the
feet centre sits on x 64. usage: post.py <raw.png> <outprefix> [--dx N --dy N to override the auto shift]"""
import sys, json, argparse
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
from down import mode_down
ap = argparse.ArgumentParser(); ap.add_argument('raw'); ap.add_argument('out'); ap.add_argument('--dx', type=int); ap.add_argument('--dy', type=int)
o = ap.parse_args()
log = {'raw': o.raw, 'raw_sha256': sha(o.raw), 'steps': []}
cut12 = cutout(o.raw)
log['steps'].append({'step': 'cutout 12x: key = magenta family ((min(R,B)-G)>55 & |R-B|<80 & max(R,B)>60); despill edge tint ((min(R,B)-G)>25) from clean 8-neighbours, 3 passes', 'out_sha256': save(cut12, o.out + '.cut12x.png')})
cut3 = mode_down(cut12, 4)
one = mode_down(cut12, 12)
one, removed = remove_islands(one, 4)
log['steps'].append({'step': 'block-mode integer downscale of the 12x cutout: /4 -> 3x source, /12 -> 1x (dominant colour bin per block, 4 bits/channel, output = mean of that bin; opaque if block coverage >= 50%, binary alpha); islands <4 px removed at 1x', 'islands_removed': removed})
cell = place_in_cell(one)
a = cell[..., 3] > 0; ys, xs = np.nonzero(a)
dy = ANCHOR[1] - int(ys.max()) if o.dy is None else o.dy
c2 = translate(cell, 0, dy)
m0 = measure(c2)
dx = (int(round(ANCHOR[0] - m0['feet_centre_x'])) if m0['feet_centre_x'] is not None else 0) if o.dx is None else o.dx
cell = translate(cell, dx, dy)
log['steps'].append({'step': 'whole-pixel translation in the 128x116 cell', 'dx': dx, 'dy': dy})
# 3x source in the same registration (3x cell 384x348)
c3 = np.zeros((CELL_H * 3, CELL_W * 3, 4), np.uint8)
x0, y0 = (WIN_X0 + OFF[0] + dx) * 3, (WIN_Y0 + OFF[1] + dy) * 3
h, w = cut3.shape[:2]
c3[y0:y0 + h, x0:x0 + w] = cut3
# islands removed at 1x are removed at 3x too
for comp in removed:
    for x, y in comp:
        X, Y = x + WIN_X0 + OFF[0] + dx, y + WIN_Y0 + OFF[1] + dy
        c3[Y * 3:Y * 3 + 3, X * 3:X * 3 + 3] = 0
log['cut3x_sha256'] = save(c3, o.out + '.cut3x.png')
log['frame_sha256'] = save(cell, o.out + '.png')
log['measure'] = measure(cell)
json.dump(log, open(o.out + '.post.json', 'w'), indent=1)
m = log['measure']
print(o.out, 'dx', dx, 'dy', dy, 'bbox', m['bbox'], 'h', m['height'], 'feet', m['feet_centre_x'], 'box', m['body_box_coverage'], 'red24', m['reserved_within24_px'], 'satred', m['sat_red_px'], 'cols', m['colours'], 'isl', m['islands'], 'margin', m['margin_ok'])
