"""crop sheet: D2 key + candidates. usage: pb_crop.py <key> <y0> <y1> <x0> <x1> <out> <1x files...>"""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *; from sheets import flat, label
k, y0, y1, x0, x1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
s = 3
tiles = [(load_rgba(f'{D2F}/{k}.png'), 'D2')] + [(load_rgba(f), os.path.basename(f)[:-7]) for f in sys.argv[7:]]
W = (x1 - x0) * s; H = (y1 - y0) * s; o = Image.new('RGB', (W * len(tiles), H))
for i, (im, lb) in enumerate(tiles):
    o.paste(label(Image.fromarray(flat(im)[y0:y1, x0:x1]).resize((W, H), Image.NEAREST), lb), (i * W, 0))
o.save(out)
