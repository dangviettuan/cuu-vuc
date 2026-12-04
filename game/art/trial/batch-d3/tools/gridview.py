"""usage: gridview.py <key> <gen1x> <out> y0 y1 x0 x1 : D2 | generated | diff, gridded every 10 px (pack coords, bright every 50)."""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
k, gp, out = sys.argv[1:4]; y0, y1, x0, x1 = map(int, sys.argv[4:8])
d = load_rgba(f'{D2F}/{k}.png'); g = load_rgba(gp)
def fl(f):
    o = np.zeros(f.shape[:2] + (3,), np.uint8); o[:] = (90, 120, 110); a = f[..., 3] > 0; o[a] = f[a, :3]; return o
da, ga = d[..., 3] > 0, g[..., 3] > 0
df = np.zeros((270, 400, 3), np.uint8); df[:] = 40
diff = np.abs(g[..., :3].astype(int) - d[..., :3].astype(int)).sum(-1)
both = da & ga; df[both] = np.clip(diff[both], 0, 255)[:, None]
df[ga & ~da] = (0, 200, 0); df[da & ~ga] = (200, 0, 0)
S = 4; panels = []
for im in (fl(d), fl(g), df):
    c = np.repeat(np.repeat(im[y0:y1, x0:x1], S, 0), S, 1)
    for x in range(x0, x1):
        if x % 10 == 0: c[:, (x - x0) * S] = (255, 255, 0) if x % 50 == 0 else (150, 150, 150)
    for y in range(y0, y1):
        if y % 10 == 0: c[(y - y0) * S, :] = (255, 255, 0) if y % 50 == 0 else (150, 150, 150)
    panels.append(c)
Image.fromarray(np.concatenate(panels, 0)).save(out)
