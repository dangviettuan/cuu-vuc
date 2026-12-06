"""Build model INPUT images (never shipped): D2 frames NN x3 on a 1200x816 #FF00FF canvas (top pad 6),
the M-MG antler crop (SC-1 §1: crop=900:560:0:0) and the full M-MG, both flattened onto #FF00FF."""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
os.makedirs(D3 + '/inputs', exist_ok=True)
log = {}
for k in KEYS:
    can = to_canvas(load_rgba(f'{D2F}/{k}.png'))
    p = f'{D3}/inputs/in-{k}-k3.png'
    Image.fromarray(can, 'RGB').save(p, optimize=True)
    log[p] = {'from': f'{D2F}/{k}.png', 'from_sha256': sha(f'{D2F}/{k}.png'), 'op': 'NN x3, paste at (0,6) on #FF00FF 1200x816', 'sha256': sha(p)}
m = load_rgba(MASTER)
flat = np.zeros(m.shape[:2] + (3,), np.uint8); flat[:] = MAGENTA
al = m[..., 3] > 127
flat[al] = m[al, :3]
p = f'{D3}/inputs/in-master.png'; Image.fromarray(flat, 'RGB').save(p, optimize=True)
log[p] = {'from': MASTER, 'from_sha256': sha(MASTER), 'op': 'alpha>127 over #FF00FF', 'sha256': sha(p)}
p2 = f'{D3}/inputs/in-master-antlers.png'; Image.fromarray(flat[0:560, 0:900], 'RGB').save(p2, optimize=True)
log[p2] = {'from': MASTER, 'from_sha256': sha(MASTER), 'op': 'alpha>127 over #FF00FF, crop 900x560 at (0,0) (SC-1 §1)', 'sha256': sha(p2)}
json.dump(log, open(f'{D3}/inputs/inputs.json', 'w'), indent=1)
print(len(log))
