"""Phase B model INPUTS (never shipped), logged to inputs/pb/inputs.json.
 - in-key-k3.png: approved key (c2/key/mg_idle0.png, strips narrowed) NN x3, canvas top 79 (H 576)
 - in-key-crown-k4.png: key crop rows 76..150, cols 70..272, NN x4 on magenta (the antler identity reference)
 - in-<key>-top<T>-k3.png: D2 frame NN x3 on a top-cropped magenta canvas (framing constraint)"""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
out = D3 + '/inputs/pb'; os.makedirs(out, exist_ok=True); log = {}
K = D3 + '/c2/key/mg_idle0.png'; key = load_rgba(K)
can, pad = to_canvas_top(key, 79, 576); p = out + '/in-key-k3.png'; Image.fromarray(can, 'RGB').save(p)
log[p] = dict(src=K, src_sha256=sha(K), op='to_canvas_top(79,576)', sha256=sha(p))
crop = key[76:150, 70:272]; up = np.repeat(np.repeat(crop, 4, 0), 4, 1)
fl = np.zeros(up.shape[:2] + (3,), np.uint8); fl[:] = MAGENTA; a = up[..., 3] > 0; fl[a] = up[a, :3]
p = out + '/in-key-crown-k4.png'; Image.fromarray(fl, 'RGB').save(p)
log[p] = dict(src=K, op='crop rows 76:150 cols 70:272, NN x4, over magenta', sha256=sha(p))
plan = {'mg_low': 100, 'mg_stun': 126, 'mg_sweep': 104, 'mg_hurt': 76, 'mg_bow': 121, 'mg_down': 183,
        'mg_rear': 72, 'mg_stomp': 95, 'mg_charge': 120, 'mg_bleed': 79}
canv = {}
for k, top in plan.items():
    need = 3 * (270 - top); H = ((need + 15) // 16) * 16
    f = f'{D2F}/{k}.png'
    can, pad = to_canvas_top(load_rgba(f), top, H)
    p = f'{out}/in-{k}-top{top}-k3.png'; Image.fromarray(can, 'RGB').save(p)
    log[p] = dict(src=f, src_sha256=sha(f), op=f'to_canvas_top({top},{H})', pad=pad, sha256=sha(p))
    canv[k] = dict(top=top, H=H, pad=pad, input=p)
json.dump(log, open(out + '/inputs.json', 'w'), indent=1)
json.dump(canv, open(out + '/canvas-plan.json', 'w'), indent=1)
for k, v in canv.items(): print(k, v['top'], v['H'], v['pad'])
