"""Phase A evidence sheet: <key1x> beside D2 idle0, the round-1 key and the M-MG crown, at 1x and 3x; plus E1 composites.
usage: python c2_key_sheet.py <key1x.png> <outdir> <tag>"""
import sys; sys.path.insert(0, sys.path[0])
from sheets import *
from d3lib import *
kp, od, tag = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(od, exist_ok=True)
k = load_rgba(kp); d2 = load_rgba(f'{D2F}/mg_idle0.png'); r1 = load_rgba(f'{D3}/frames/mg_idle0.png')
m = Image.open(f'{D3}/inputs/in-master-antlers.png').convert('RGB')
# 1x strip (true size) and 3x strip
row = [(d2, 'D2 idle0'), (r1, 'D3 r1 key (rejected)'), (k, f'C2 key {tag}')]
s1 = Image.new('RGB', (1200, 270))
for i, (im, lb) in enumerate(row): s1.paste(label(Image.fromarray(flat(im)), lb), (400 * i, 0))
s1.save(f'{od}/c2-key-{tag}.1x.png')
s3 = s1.resize((3600, 810), Image.NEAREST)
mm = m.resize((int(m.width * 810 / m.height), 810), Image.LANCZOS)
out = Image.new('RGB', (3600 + mm.width, 810), (20, 20, 20)); out.paste(s3, (0, 0)); out.paste(label(mm, 'M-MG crown (master, scaled)'), (3600, 0))
out.save(f'{od}/c2-key-{tag}.3x-vs-master.png')
# crown close-up 3x: rows 70..160, cols 60..300 of each
cc = Image.new('RGB', (3 * 240 * 3 + 20, 3 * 90), (20, 20, 20))
for i, (im, lb) in enumerate(row):
    cc.paste(label(Image.fromarray(flat(im)[70:160, 60:300]).resize((720, 270), Image.NEAREST), lb), (i * 730, 0))
cc.save(f'{od}/c2-key-{tag}.crown3x.png')
for cam, bx, nm in [(300, 620, 'left-end'), (480, 760, 'right-end')]:
    for sc in (1, 3):
        e1_composite(k, cam, bx, sc).save(f'{od}/c2-key-{tag}.e1-{nm}.{sc}x.png')
print('ok')
