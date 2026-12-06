"""D-3 palette map, cluster form (deterministic; maps existing pixels only, never adds, moves or removes any).
  clusters <pre.png> <k> <out.json>     k-means in Lab (fixed seed 0, 30 iterations) over the opaque pixels; writes the
                                        clusters (centroid, count, bbox, sample coords) for the material assignment.
  apply <pre.png> <clusters.json> <assign.json> <out.png> <log.json>
        assign.json: {"<cluster id>": [["<material>", "light|base|dark|outline", [x0,y0,x1,y1] or null], ...]}
          rules are tried in order, the first whose box contains the pixel wins (null = anywhere);
          material from pal.BASES, "thread" (#C8323C, only inside "_thread_box") or "line" (a drawn contour line:
          takes the outline step of the most common non-line material among its 8 neighbours, repeated until stable)
        - every pixel of a cluster takes that material's ramp colour for that step (pal.RAMPS); "thread" -> #C8323C
          only inside assign["_thread_box"], otherwise the cluster's "_else" entry;
        - silhouette-edge pixels -> their material's outline step, except top-facing light pixels (rim kept).
The cluster->material table is the only judgement call; it is logged in full."""
import sys, json
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
import pal

def kmeans(X, k, seed=0, it=30):
    rng = np.random.default_rng(seed)
    C = [X[rng.integers(len(X))]]
    for _ in range(1, k):
        d = np.min(((X[:, None] - np.array(C)[None]) ** 2).sum(-1), 1)
        C.append(X[rng.choice(len(X), p=d / d.sum())])
    C = np.array(C)
    for _ in range(it):
        lab = ((X[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        C = np.array([X[lab == i].mean(0) if (lab == i).any() else C[i] for i in range(k)])
    return C, ((X[:, None] - C[None]) ** 2).sum(-1).argmin(1)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'clusters':
        c = load(sys.argv[2]); k = int(sys.argv[3]); a = c[..., 3] > 0; ys, xs = np.nonzero(a)
        rgb = c[ys, xs, :3].astype(float); X = pal.srgb_to_lab(rgb)
        C, lab = kmeans(X, k)
        order = np.argsort(C[:, 0])
        out = []
        for new, i in enumerate(order):
            sel = lab == i; m = rgb[sel].mean(0)
            out.append({'id': new, 'lab_centroid': [round(float(v), 2) for v in C[i]], 'mean_hex': '#%02x%02x%02x' % tuple(int(v) for v in m.round()),
                        'count': int(sel.sum()), 'bbox': [int(xs[sel].min()), int(ys[sel].min()), int(xs[sel].max()), int(ys[sel].max())],
                        'pixels': [[int(x), int(y)] for x, y in zip(xs[sel], ys[sel])]})
        json.dump(out, open(sys.argv[4], 'w'))
        for o in out: print(o['id'], o['mean_hex'], o['count'], 'bbox', o['bbox'], 'sample', o['pixels'][:6])
    else:
        c = load(sys.argv[2]); cl = json.load(open(sys.argv[3])); asg = json.load(open(sys.argv[4]))
        a = c[..., 3] > 0; out = c.copy(); H, W = a.shape
        mat = np.full((H, W), '', object); step = np.full((H, W), '', object)
        x0, y0, x1, y1 = asg['_thread_box']
        def inbox(b, x, y): return b is None or (b[0] <= x <= b[2] and b[1] <= y <= b[3])
        for o in cl:
            for x, y in o['pixels']:
                for m, s_, b in asg[str(o['id'])]:
                    if inbox(b, x, y): break
                else: raise SystemExit(f'no rule for cluster {o["id"]} at {x},{y}')
                if m == 'thread' and not inbox(asg['_thread_box'], x, y): raise SystemExit(f'thread outside box at {x},{y}')
                mat[y, x], step[y, x] = m, s_
        lines = [(y, x) for y, x in zip(*np.nonzero(a)) if mat[y, x] == 'line']
        for _ in range(12):
            left = []
            for y, x in lines:
                nb = [mat[yy, xx] for yy in range(y - 1, y + 2) for xx in range(x - 1, x + 2) if (yy, xx) != (y, x)
                      and 0 <= yy < H and 0 <= xx < W and a[yy, xx] and mat[yy, xx] not in ('line', 'thread', '')]
                if nb:
                    vals, n = np.unique(nb, return_counts=True); mat[y, x] = vals[n.argmax()]; step[y, x] = 'outline'
                else: left.append((y, x))
            if len(left) == len(lines): break
            lines = left
        for y, x in lines: mat[y, x], step[y, x] = 'hair', 'outline'
        for y, x in zip(*np.nonzero(a)):
            out[y, x, :3] = pal.THREAD if mat[y, x] == 'thread' else pal.RAMPS[mat[y, x]][step[y, x]]
        P = np.pad(a, 1); up_empty = ~P[:-2, 1:-1]
        edge = a & ~(P[:-2, 1:-1] & P[2:, 1:-1] & P[1:-1, :-2] & P[1:-1, 2:])
        rim = ol = 0
        for y, x in zip(*np.nonzero(edge)):
            if mat[y, x] == 'thread': continue
            if step[y, x] == 'light' and up_empty[y, x]: rim += 1; continue
            if step[y, x] != 'outline': ol += 1
            out[y, x, :3] = pal.RAMPS[mat[y, x]]['outline']; step[y, x] = 'outline'
        save(out, sys.argv[5])
        np.save(sys.argv[5].replace('.png', '.labels.npy'), np.stack([mat.astype(str), step.astype(str)]))
        log = {'pre': sys.argv[2], 'pre_sha256': sha(sys.argv[2]), 'clusters': sys.argv[3], 'assignment': asg,
               'edge_to_outline': ol, 'top_rim_light_kept': rim, 'palette': pal.palette_table(), 'out_sha256': sha(sys.argv[5])}
        json.dump(log, open(sys.argv[6], 'w'), indent=1)
        print('mapped', sys.argv[5], 'edge->outline', ol, 'rim kept', rim)
