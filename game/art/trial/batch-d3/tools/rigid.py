"""Rigid antler transfer for keep-frames whose head only translates (idle1, walk0-3):
find the whole-pixel (dx,dy) that best registers the frame's D2 head to D2 idle0's head, then paste the
antler key's masked layer, translated by (dx,dy), inside the translated idle0 mask. Outside: D2 bytes."""
import sys
sys.path.insert(0, sys.path[0])
from compose import *

HEAD = (slice(118, 178), slice(60, 175))   # rows, cols (pack): head, muzzle, upper mane


def head_offset(d2_idle0, frame, r=12):
    ref = d2_idle0[HEAD]
    best = None
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            sh = translate(d2_idle0, dx, dy)
            ys, xs = HEAD
            a = sh[ys, xs]; b = frame[ys, xs]
            aa = a[..., 3] > 0; ba = b[..., 3] > 0
            both = aa & ba
            cost = (aa ^ ba).sum() * 200 + np.abs(a[..., :3].astype(int) - b[..., :3].astype(int)).sum(-1)[both].sum()
            if best is None or cost < best[0]:
                best = (cost, dx, dy)
    return best[1], best[2], best[0]


if __name__ == '__main__':
    idle0 = load_rgba(f'{D2F}/mg_idle0.png')
    key = load_rgba(sys.argv[1])
    m0 = mask_from_poly(MASKS['mg_idle0'])
    layer = key.copy(); layer[~m0] = 0
    res = {}
    for k in sys.argv[3:]:
        f = load_rgba(f'{D2F}/{k}.png')
        dx, dy, cost = head_offset(idle0, f)
        mt = np.zeros_like(m0)
        ys, xs = np.nonzero(m0)
        ny, nx = ys + dy, xs + dx
        ok = (ny >= 0) & (ny < 270) & (nx >= 0) & (nx < 400)
        mt[ny[ok], nx[ok]] = True
        lt = translate(layer, dx, dy)
        out = composite(f, lt, mt)
        save_rgba(out, f'{sys.argv[2]}/{k}.png')
        oc = mask_overlay(f, out, mt, f'{D3}/sheets/masks/{k}.diff.png')
        res[k] = dict(dx=dx, dy=dy, cost=int(cost), outside_changed=oc)
        print(k, res[k])
    json.dump(res, open(f'{sys.argv[2]}/rigid.json', 'w'), indent=1)
