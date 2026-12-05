"""usage: finalize.py <key> <work 1x png> <dx> <dy>  -> frames/<key>.png (whole-pixel translation only) + measurements"""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
k, p, dx, dy = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
f = translate(load_rgba(p), dx, dy)
if os.environ.get('MAINONLY'):
    # keep only the largest 4-connected component: deletes detached generated fragments (e.g. floating sap drops); logged
    a = f[..., 3] > 0; lab = np.zeros(a.shape, int); n = 0; sizes = {}
    for y0 in range(270):
        for x0 in range(400):
            if a[y0, x0] and not lab[y0, x0]:
                n += 1; st = [(y0, x0)]; lab[y0, x0] = n; c = 0
                while st:
                    cy, cx = st.pop(); c += 1
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < 270 and 0 <= nx < 400 and a[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; st.append((ny, nx))
                sizes[n] = c
    big = max(sizes, key=sizes.get)
    rm = (lab > 0) & (lab != big)
    print('MAINONLY removed', len(sizes) - 1, 'components,', int(rm.sum()), 'px')
    f[rm] = 0
save_rgba(f, f'{D3}/frames/{k}.png')
m = measure(f, load_rgba(f'{D3}/frames/mg_idle0.png'))
print(k, {x: m[x] for x in ('top_row', 'height', 'centroid_tex', 'front_tex', 'rear_tex', 'hooves_tex', 'iou_vs_idle0', 'ember', 'dark', 'reserved_within24', 'sat_red_px', 'row0_opaque')})
