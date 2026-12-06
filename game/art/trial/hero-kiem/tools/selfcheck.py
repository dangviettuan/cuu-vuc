"""Self-check for a delivered/candidate 1x cell: outline IoU vs the in-game frame (best over shifts -2..2),
canon colour drift per material (mean of mapped pixels vs canon base), red off the thread, black pixels, contract."""
import sys, json
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
import pal
def iou_vs_baseline(cell):
    b0 = load(HK + '/baseline/p_idle0.png'); base = np.zeros_like(cell); base[OFF[1]:OFF[1] + 76, OFF[0]:OFF[0] + 72] = b0
    A = cell[..., 3] > 0; res = {}
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            B = translate(base, dx, dy)[..., 3] > 0
            res[(dx, dy)] = (A & B).sum() / (A | B).sum()
    best = max(res, key=res.get)
    return round(float(res[(0, 0)]), 3), round(float(res[best]), 3), best
def check(path, labels=None):
    c = load(path); a = c[..., 3] > 0; rgb = c[..., :3].astype(int)
    out = {'file': path, 'sha256': sha(path)}
    out['iou_as_placed'], out['iou_best'], out['iou_best_shift'] = iou_vs_baseline(c)
    mx = rgb.max(-1); mn = rgb.min(-1); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0); hue = hue_deg(rgb)
    thread = a & (np.abs(rgb - pal.THREAD).sum(-1) == 0)
    red = a & ((hue >= 345) | (hue <= 15)) & (sat >= 0.55) & (mx > 60)
    out['thread_px'] = int(thread.sum()); out['thread_at'] = [[int(x), int(y)] for y, x in zip(*np.nonzero(thread))]
    out['sat_red_off_thread'] = int((red & ~thread).sum()); out['sat_red_off_thread_at'] = [[int(x), int(y)] for y, x in zip(*np.nonzero(red & ~thread))]
    d24 = a & (np.sqrt(((rgb - RESERVED) ** 2).sum(-1)) <= 24) & ~thread
    out['within24_of_C8323C_off_thread'] = int(d24.sum())
    out['black_px_maxch_lt24'] = int((a & (mx < 24)).sum())
    if labels is not None:
        mat, step = np.load(labels)
        drift = {}
        for m, base in pal.BASES.items():
            sel = a & (mat == m) & (step != 'outline')
            if not sel.any(): drift[m] = None; continue
            mean = rgb[sel].mean(0)
            bsel = a & (mat == m) & (step == 'base')
            drift[m] = {'canon': '#%02x%02x%02x' % base, 'px': int(sel.sum()), 'mean': '#%02x%02x%02x' % tuple(int(v) for v in mean.round()),
                        'base_step_px': int(bsel.sum()), 'dRGB_mean_vs_canon': round(float(np.sqrt(((mean - np.array(base)) ** 2).sum())), 1),
                        'steps': {s: int((a & (mat == m) & (step == s)).sum()) for s in ('light', 'base', 'dark', 'outline')}}
        out['canon_drift'] = drift
        out['unique_colours'] = int(len(np.unique(rgb[a], axis=0)))
    m = measure(c); out['contract'] = {k: m[k] for k in ('cell', 'anchor', 'bbox', 'top_row', 'bottom_row', 'height', 'sole_row_opaque_cols', 'feet_centre_x', 'body_box_cell', 'body_box_coverage', 'body_rows_with_pixels_in_box', 'opaque_px', 'opaque_outside_box', 'x_extent', 'margin_ok', 'alpha_values', 'islands')}
    return out
if __name__ == '__main__':
    r = check(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    if len(sys.argv) > 3: json.dump(r, open(sys.argv[3], 'w'), indent=1)
    print(json.dumps({k: r[k] for k in ('iou_as_placed', 'iou_best', 'iou_best_shift', 'thread_px', 'sat_red_off_thread', 'within24_of_C8323C_off_thread', 'black_px_maxch_lt24')}))
