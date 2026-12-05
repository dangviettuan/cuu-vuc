"""Round 4+ post: raw 12x -> cutout (12x) -> integer /12 by DOWN ('mode' block mode or 'sal' salience mode) and /4 for
the 3x source -> islands <4 removed -> whole-pixel translation (lowest opaque row = sole 100, feet centre on 64) ->
D-3 palette map (tools/pal.py) with the thread box given. Writes <out>.png (mapped 1x cell), <out>.pre.png (before
the map), <out>.cut3x.png / <out>.cut12x.png, <out>.post.json.
usage: post4.py <raw> <out> <down: mode|sal> <thread box x0,y0,x1,y1 in final cell coords>"""
import sys, json
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
from down import mode_down
from down2 import sal_mode
import pal
raw, out, down, box = sys.argv[1], sys.argv[2], sys.argv[3], [int(v) for v in sys.argv[4].split(',')]
f = (lambda i, k: mode_down(i, k)) if down == 'mode' else (lambda i, k: sal_mode(i, k))
import os
log = {'raw': raw, 'raw_sha256': sha(raw), 'downscale': down, 'key_threshold': int(os.environ.get('HK_KEY_T', '55')), 'steps': []}
c12 = cutout(raw)
log['steps'].append({'step': 'cutout 12x (magenta key + edge despill, tools/hk.py)', 'out_sha256': save(c12, out + '.cut12x.png')})
one, removed = remove_islands(f(c12, 12), 4)
c3 = f(c12, 4)
cell = place_in_cell(one); ys, xs = np.nonzero(cell[..., 3]); dy = ANCHOR[1] - int(ys.max())
m0 = measure(translate(cell, 0, dy)); dx = int(round(ANCHOR[0] - m0['feet_centre_x'])) if m0['feet_centre_x'] else 0
cell = translate(cell, dx, dy)
log['steps'].append({'step': f'{down} integer downscale /12 -> 1x (/4 -> 3x source); binary alpha; islands <4 removed', 'islands_removed': removed})
log['steps'].append({'step': 'whole-pixel translation in the 128x116 cell', 'dx': dx, 'dy': dy})
big = np.zeros((CELL_H * 3, CELL_W * 3, 4), np.uint8)
X0, Y0 = (WIN_X0 + OFF[0] + dx) * 3, (WIN_Y0 + OFF[1] + dy) * 3
big[Y0:Y0 + c3.shape[0], X0:X0 + c3.shape[1]] = c3
for comp in removed:
    for x, y in comp:
        X, Y = x + WIN_X0 + OFF[0] + dx, y + WIN_Y0 + OFF[1] + dy; big[Y * 3:Y * 3 + 3, X * 3:X * 3 + 3] = 0
log['cut3x_sha256'] = save(big, out + '.cut3x.png')
log['pre_map_sha256'] = save(cell, out + '.pre.png')
mapped, mat, step, plog = pal.apply(cell, box)
log['steps'].append({'step': 'D-3 palette map (tools/pal.py): nearest ramp colour in Lab (L weight 0.6) over 11 materials x (light, base, dark); thread #C8323C only for saturated red inside the wrist box; silhouette-edge px -> material outline step except top-facing light px (rim kept)', 'thread_box': box, **plog, 'palette': pal.palette_table()})
log['frame_sha256'] = save(mapped, out + '.png')
log['measure'] = measure(mapped)
np.save(out + '.labels.npy', np.stack([mat.astype(str), step.astype(str)]))
json.dump(log, open(out + '.post.json', 'w'), indent=1)
m = log['measure']
print(out, down, 'dx', dx, 'dy', dy, 'bbox', m['bbox'], 'h', m['height'], 'feet', m['feet_centre_x'], 'box', m['body_box_coverage'], 'thread', len(plog['thread_px']), 'satred', m['sat_red_px'], 'cols', m['colours'])
