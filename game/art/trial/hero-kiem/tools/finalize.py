"""Chosen candidate -> delivered frame. Only palette mapping of existing generated pixels (no geometry change):
 1. thread: opaque pixels inside the near-wrist box with hue 345..15, sat >= .55, R >= 150 -> #C8323C (SC-1 §4 / hero §1)
 2. outline: silhouette-edge pixels with max channel < 24 (pure black) -> 0.42 x mean of their non-black opaque
    8-neighbours (SC-1 §3 "darkened local hue, generated frames use neighbour shade x 0.42, never pure black").
usage: finalize.py <work prefix> <wrist box x0,y0,x1,y1 (cell, inclusive)>"""
import sys, json, shutil
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
pre, box = sys.argv[1], [int(v) for v in sys.argv[2].split(',')]
c = load(pre + '.png'); out = c.copy(); a = c[..., 3] > 0; rgb = c[..., :3].astype(int)
mx = rgb.max(-1); mn = rgb.min(-1); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0); hue = hue_deg(rgb)
thr = np.zeros_like(a); x0, y0, x1, y1 = box
thr[y0:y1 + 1, x0:x1 + 1] = True
thr &= a & ((hue >= 345) | (hue <= 15)) & (sat >= 0.55) & (rgb[..., 0] >= 150)
thread = [[int(x), int(y), [int(v) for v in c[y, x, :3]]] for y, x in zip(*np.nonzero(thr))]
out[thr, :3] = (0xC8, 0x32, 0x3C)
inner = np.zeros_like(a); inner[1:-1, 1:-1] = a[:-2, 1:-1] & a[2:, 1:-1] & a[1:-1, :-2] & a[1:-1, 2:]
edge = a & ~inner & (mx < 24)
ol = []
H, W = a.shape
for y, x in zip(*np.nonzero(edge)):
    nb = [rgb[yy, xx] for yy in range(y - 1, y + 2) for xx in range(x - 1, x + 2)
          if (yy, xx) != (y, x) and 0 <= yy < H and 0 <= xx < W and a[yy, xx] and mx[yy, xx] >= 24]
    if not nb: continue
    new = np.round(np.mean(nb, 0) * 0.42).astype(int)
    ol.append([int(x), int(y), [int(v) for v in c[y, x, :3]], [int(v) for v in new]])
for x, y, _, new in ol:
    out[y, x, :3] = new
fsha = save(out, HK + '/frames/p_idle0.png')
shutil.copy(pre + '.cut3x.png', HK + '/source/p_idle0.cut3x.png')
shutil.copy(pre + '.cut12x.png', HK + '/source/p_idle0.cut12x.png')
pj = json.load(open(pre + '.post.json'))
pj['palette_maps'] = {'thread_to_C8323C': {'box': box, 'pixels_from': thread},
                      'black_edge_to_local_outline': {'count': len(ol), 'pixels_from_to': ol}}
pj['final_sha256'] = fsha; pj['final_measure'] = measure(out)
json.dump(pj, open(HK + '/work/final.post.json', 'w'), indent=1)
m = pj['final_measure']
print('thread px', len(thread), 'outline px', len(ol), 'red24', m['reserved_within24_px'], m['reserved_within24_at'], 'satred', m['sat_red_px'], 'luma', m['mean_luma'], 'cols', m['colours'])
