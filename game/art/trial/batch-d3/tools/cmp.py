"""usage: cmp.py <key> <out.png> <crop y0 y1 x0 x1> <1x frames...>  -> D2 frame + candidates side by side, 2x"""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *
from sheets import flat
k, out = sys.argv[1], sys.argv[2]; y0, y1, x0, x1 = map(int, sys.argv[3:7])
ims = [load_rgba(f'{D2F}/{k}.png')] + [load_rgba(p) for p in sys.argv[7:]]
W, H = x1 - x0, y1 - y0
o = Image.new('RGB', (len(ims) * W, H))
for i, f in enumerate(ims): o.paste(Image.fromarray(flat(f)[y0:y1, x0:x1]), (W * i, 0))
o.resize((len(ims) * W * 2, H * 2), Image.NEAREST).save(out)
