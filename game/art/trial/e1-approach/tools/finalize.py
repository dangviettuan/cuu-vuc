# Deterministic post-processing of the chosen raw output into the delivered plate (no pixel is drawn or moved by code).
# usage: finalize.py <raw.png> <e1rt.png> <out_plate.png> <out_precc.png> <log.json>
# 1) crop 900x810 at (4,3)  [canvas columns 4..903, rows 3..812 = world x 0..300, view y 0..270 at 3x]
# 2) whole-plate per-channel colour match (mean/std transfer). Parameters are fitted on the model's own re-render of the
#    E1 context (raw columns 904..1279, rows 3..812) against true E1-RT columns 0..375, i.e. they undo the model's global
#    colour drift. The same gain/offset is applied to every pixel of the plate; rounding to nearest, clip 0..255.
import sys, json, hashlib
import numpy as np
from PIL import Image
raw_p, e1_p, out_p, pre_p, log_p = sys.argv[1:6]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
O = np.asarray(Image.open(raw_p).convert('RGB')).astype(np.float64)
E = np.asarray(Image.open(e1_p).convert('RGB')).astype(np.float64)
assert O.shape == (816, 1280, 3) and E.shape == (810, 2040, 3)
pre = O[3:813, 4:904]
Image.fromarray(pre.astype(np.uint8)).save(pre_p)
ctx = O[3:813, 904:1280].reshape(-1, 3); tru = E[:, 0:376].reshape(-1, 3)
gain = tru.std(0) / ctx.std(0); off = tru.mean(0) - gain * ctx.mean(0)
out = np.clip(np.rint(pre * gain + off), 0, 255).astype(np.uint8)
Image.fromarray(out).save(out_p)
log = {'raw': {'path': raw_p, 'sha256': sha(raw_p)}, 'e1rt': {'path': e1_p, 'sha256': sha(e1_p)},
       'steps': [
         {'step': 1, 'op': 'crop', 'params': 'x=4 y=3 w=900 h=810 (equivalent: ffmpeg -vf crop=900:810:4:3)', 'out': pre_p, 'out_sha256': sha(pre_p)},
         {'step': 2, 'op': 'whole-plate per-channel colour match (mean/std transfer)', 'fit_on': 'raw cols 904..1279 rows 3..812 vs E1-RT cols 0..375 rows 0..809',
          'gain_rgb': [round(float(g), 6) for g in gain], 'offset_rgb': [round(float(o), 6) for o in off],
          'formula': 'out = clip(rint(in * gain + offset), 0, 255) per channel, every pixel', 'geometry_change': 'none',
          'out': out_p, 'out_sha256': sha(out_p)}]}
json.dump(log, open(log_p, 'w'), indent=1)
print(json.dumps(log['steps'][1]['gain_rgb']), json.dumps(log['steps'][1]['offset_rgb']))
