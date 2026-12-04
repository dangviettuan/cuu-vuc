"""Pack the 16 final frames into the Phaser hash atlas + trial.json (untrimmed 400x270 cells, 4x4 grid).
usage: python pack.py <frames_dir> <kinds.json>
kinds.json maps key -> kind string (e.g. "generated repaint", "D2 + generated antler composite").
"""
import sys
sys.path.insert(0, sys.path[0])
from d3lib import *

PUB = ROOT + '/game/public/art/trial/batch-d3'
fdir, kinds = sys.argv[1], json.load(open(sys.argv[2]))
os.makedirs(PUB, exist_ok=True)
atlas = np.zeros((1080, 1600, 4), np.uint8)
frames = {}
for i, k in enumerate(KEYS):
    f = load_rgba(f'{fdir}/{k}.png')
    assert f.shape == (270, 400, 4), (k, f.shape)
    assert set(np.unique(f[..., 3])) <= {0, 255}, k
    x, y = (i % 4) * 400, (i // 4) * 270
    atlas[y:y + 270, x:x + 400] = f
    frames[k] = {'frame': {'x': x, 'y': y, 'w': 400, 'h': 270}, 'rotated': False, 'trimmed': False,
                 'spriteSourceSize': {'x': 0, 'y': 0, 'w': 400, 'h': 270}, 'sourceSize': {'w': 400, 'h': 270}}
png = f'{PUB}/mocgiac-batch-d3.png'
h = save_rgba(atlas, png)
meta = {'frames': frames, 'meta': {'app': 'cuu-vuc batch-d3 tools/pack.py', 'image': 'mocgiac-batch-d3.png',
                                   'format': 'RGBA8888', 'size': {'w': 1600, 'h': 1080}, 'scale': '1',
                                   'sha256': h, 'note': 'left-facing pack; mirror once at load'}}
json.dump(meta, open(f'{PUB}/mocgiac-batch-d3.json', 'w'), indent=1)
trial = {'id': 'batch-d3', 'status': 'candidate only; not production; pending independent review',
         'contract': {'cell': [400, 270], 'feet': 'y=269', 'facing': 'right after one lossless flip',
                      'hurtbox': [107, 170, 150, 100], 'rule': 'all 16 or fallback'},
         'atlases': ['mocgiac-batch-d3'], 'backdrops': [], 'requireAll': True,
         'frames': {k: {'atlas': 'mocgiac-batch-d3', 'frame': k, 'kind': kinds[k]} for k in KEYS},
         'mirror': True, 'mirrorNote': 'Source left-facing; mirror once at load, same as Batch D and D2.'}
json.dump(trial, open(f'{PUB}/trial.json', 'w'), indent=2)
print(png, h)
