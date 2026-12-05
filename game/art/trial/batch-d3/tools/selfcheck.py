"""Producer self-check against docs/06-art/production/packets/d3-mocgiac.md §4-§5 (numeric targets only).
Writes measurement-report.json and prints a table. Visual items (strip count, flower count, anatomy) are
recorded by hand in selections.json 'visual' and are NOT computed here. This is not approval.
usage: python selfcheck.py
"""
import sys
sys.path.insert(0, sys.path[0])
from compose import *

F = {k: load_rgba(f'{D3}/frames/{k}.png') for k in KEYS}
D2 = {k: load_rgba(f'{D2F}/{k}.png') for k in KEYS}
sel = json.load(open(f'{D3}/selections.json'))
M = {k: measure(F[k], F['mg_idle0']) for k in KEYS}
rep = {}


def chk(k, name, val, ok, target):
    rep.setdefault(k, {'checks': []})['checks'].append({'check': name, 'value': val, 'target': target, 'pass': bool(ok)})


def lowest_in(f, x0, x1, y0=0):
    t = mirror(f)[..., 3] > 0
    sub = t[y0:, x0:x1 + 1]
    ys = np.nonzero(sub.any(1))[0]
    return int(ys.max() + y0) if len(ys) else None


for k in KEYS:
    f, m = F[k], M[k]
    a = f[..., 3]
    chk(k, 'size 400x270', list(f.shape[:2][::-1]), f.shape[:2] == (270, 400), '400x270')
    chk(k, 'binary alpha', m['alpha_values'], set(m['alpha_values']) <= {0, 255}, '{0,255}')
    chk(k, 'feet on row 269', m['bottom_row'], m['bottom_row'] == 269, 269)
    chk(k, 'no opaque pixel on row 0', m['row0_opaque'], not m['row0_opaque'], False)
    chk(k, 'within 24 of #C8323C', m['reserved_within24'], m['reserved_within24'] == 0, 0)
    chk(k, 'height <= 205 (rear may reach 205)', m['height'], m['height'] <= 205, '<=205')
    s = sel[k]
    if s.get('mask') or s.get('rigid'):
        if s.get('mask'):
            mk = mask_from_poly(s['mask'])
        else:
            m0 = mask_from_poly(MASKS['mg_idle0']); dx, dy = s['rigid']
            mk = np.zeros_like(m0); ys, xs = np.nonzero(m0); ny, nx = ys + dy, xs + dx
            ok = (ny >= 0) & (ny < 270) & (nx >= 0) & (nx < 400); mk[ny[ok], nx[ok]] = True
        outside = int(((F[k] != D2[k]).any(-1) & ~mk).sum())
        chk(k, 'keep-frame: pixels changed outside the antler mask', outside, outside == 0, 0)
        cls = antler_classes(f, mk)
        rep[k]['antler_classes_in_mask'] = cls
        if k in ('mg_idle0', 'mg_idle1', 'mg_walk0', 'mg_walk1', 'mg_walk2', 'mg_walk3', 'mg_hurt'):
            r = round(cls['charred'] / max(1, cls['living']), 2)
            chk(k, 'charred/living area (colour-class proxy, head-up frame)', r, r >= 0.6, '>=0.6')

# idle / walk
w = antler_window_iou(F['mg_idle0'], F['mg_idle1'])
chk('mg_idle1', 'antler-window IoU idle0/idle1', round(w, 3), w >= 0.85, '>=0.85')
chk('mg_idle0', 'top row', M['mg_idle0']['top_row'], M['mg_idle0']['top_row'] >= 79, '>=79')
chk('mg_idle1', 'top row', M['mg_idle1']['top_row'], M['mg_idle1']['top_row'] >= 79, '>=79')
walks = ['mg_walk0', 'mg_walk1', 'mg_walk2', 'mg_walk3']
for i, k in enumerate(walks):
    n = walks[(i + 1) % 4]
    v = antler_window_iou(F[k], F[n])
    chk(k, f'antler-window IoU {k}/{n} (packet metric, no x alignment)', round(v, 3), v >= 0.75, '>=0.75')
    tgt = {'mg_walk0': 81, 'mg_walk1': 85, 'mg_walk2': 87, 'mg_walk3': 89}[k]
    chk(k, 'top row >= D2', M[k]['top_row'], M[k]['top_row'] >= tgt, f'>={tgt}')
chk('mg_low', 'top row', M['mg_low']['top_row'], M['mg_low']['top_row'] >= 99, '>=99')
chk('mg_hurt', 'top row', M['mg_hurt']['top_row'], M['mg_hurt']['top_row'] >= 76, '>=76')
fr = M['mg_sweep']['front_tex']
chk('mg_sweep', 'front (texture)', fr, fr <= 346, '<=346 (D2 347)')
t = mirror(F['mg_sweep'])[..., 3] > 0
lead = int(np.nonzero(t[:, fr])[0].min())
chk('mg_sweep', 'leading-edge column within rows 226-269', lead, lead >= 226, '>=226')

# rear
m = M['mg_rear']
chk('mg_rear', 'top row (hard >=65, target >=72)', m['top_row'], m['top_row'] >= 72, '>=72')
fore_low = lowest_in(F['mg_rear'], 200, 320, 120)
chk('mg_rear', 'forehooves lowest row (tex x 200-320)', fore_low, fore_low is not None and fore_low <= 229, '<=229')
hv = m['hooves_tex']
hind = [h for h in hv if h[0] < 200]
chk('mg_rear', 'hind hooves (tex x0,x1,low)', hind, len(hind) == 2 and max(h[2] for h in hind) == 269 and min(h[2] for h in hind) >= 266, 'both planted; near 269, far >=266')
chk('mg_rear', 'body centroid (tex)', m['centroid_tex'], 170 <= m['centroid_tex'] <= 195, '170-195')
chk('mg_rear', 'front (tex)', m['front_tex'], m['front_tex'] <= 300, '<=300')
chk('mg_rear', 'silhouette IoU vs idle0', m['iou_vs_idle0'], m['iou_vs_idle0'] <= 0.45, '<=0.45')

# stomp
m = M['mg_stomp']
rear_h = [h for h in M['mg_rear']['hooves_tex'] if h[0] < 200]
st_h = m['hooves_tex']
planted_front = [h for h in st_h if h[2] == 269 and h[0] >= 200]
cen = [round((h[0] + h[1]) / 2, 1) for h in planted_front]
chk('mg_stomp', 'near forehoof planted, span centre (tex)', cen, any(270 <= c <= 300 for c in cen), '270-300 on row 269')
st_hind = [h for h in st_h if h[0] < 200]
match = len(st_hind) >= 2 and all(any(abs(a[0] - b[0]) <= 4 and abs(a[1] - b[1]) <= 4 for b in st_hind) for a in rear_h)
chk('mg_stomp', 'hind hooves vs D3 rear (+-4)', {'stomp': st_hind, 'rear': rear_h}, match, 'same columns +-4, planted')
chk('mg_stomp', 'top row', m['top_row'], m['top_row'] >= 95, '>=95')
chk('mg_stomp', 'body centroid (tex)', m['centroid_tex'], 195 <= m['centroid_tex'] <= 210, '195-210')
chk('mg_stomp', 'front (tex)', m['front_tex'], m['front_tex'] <= 335, '<=335')
for o in ['mg_idle0'] + walks:
    v = iou(F['mg_stomp'], F[o])
    chk('mg_stomp', f'silhouette IoU vs {o}', round(v, 3), v <= 0.55, '<=0.55')

# charge
m = M['mg_charge']
chk('mg_charge', 'front (tex)', m['front_tex'], m['front_tex'] <= 296, '<=296')
chk('mg_charge', 'body centroid (tex)', m['centroid_tex'], 176 <= m['centroid_tex'] <= 195, '176-195')
chk('mg_charge', 'rear-most pixel (tex)', m['rear_tex'], m['rear_tex'] >= 60, '>=60')
n269 = [h for h in m['hooves_tex'] if h[2] == 269]
chk('mg_charge', 'hooves on row 269', n269, len(n269) == 1, 'exactly one (a forehoof)')
chk('mg_charge', 'top row', m['top_row'], m['top_row'] >= 120, '>=120')

# bleed
m, i0 = M['mg_bleed'], M['mg_idle0']
chk('mg_bleed', 'M-ember delta vs D3 idle0 (diagnostic)', m['ember'] - i0['ember'], m['ember'] - i0['ember'] >= 900, '>=900')
chk('mg_bleed', 'M-dark delta vs D3 idle0 (diagnostic)', m['dark'] - i0['dark'], m['dark'] - i0['dark'] >= 600, '>=600')
chk('mg_bleed', 'silhouette IoU vs idle0', m['iou_vs_idle0'], m['iou_vs_idle0'] <= 0.70, '<=0.70')
chk('mg_bleed', 'top row', m['top_row'], m['top_row'] >= 79, '>=79')
chk('mg_bleed', 'body centroid (tex)', m['centroid_tex'], 180 <= m['centroid_tex'] <= 195, '180-195')

for k in KEYS:
    rep[k]['measurements'] = M[k]
    rep[k]['visual_self_check'] = sel[k].get('visual', '')
    rep[k]['failed'] = [c['check'] for c in rep[k]['checks'] if not c['pass']]
json.dump(rep, open(f'{D3}/measurement-report.json', 'w'), indent=1)
for k in KEYS:
    m = M[k]
    print(f"{k:10s} top {m['top_row']:3d} h {m['height']:3d} cen {m['centroid_tex']:6.1f} front {m['front_tex']:3d} rear {m['rear_tex']:3d} "
          f"iou0 {m['iou_vs_idle0']:.2f} ember {m['ember']:4d} dark {m['dark']:4d} col {m['colours']:5d} FAIL: {rep[k]['failed']}")
