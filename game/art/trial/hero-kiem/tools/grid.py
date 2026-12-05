"""Coordinate grid view of a 1x cell region (for choosing palette-map exemplars). usage: grid.py <png> <out> x0 y0 x1 y1 [scale]"""
import sys
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGBA'); x0, y0, x1, y1 = map(int, sys.argv[3:7]); s = int(sys.argv[7]) if len(sys.argv) > 7 else 16
c = im.crop((x0, y0, x1 + 1, y1 + 1)); bg = Image.new('RGBA', c.size, (118, 128, 122, 255)); bg.alpha_composite(c)
big = bg.resize((c.width * s, c.height * s), Image.NEAREST); out = Image.new('RGBA', (big.width + 30, big.height + 20), (20, 20, 20, 255)); out.paste(big, (30, 20))
d = ImageDraw.Draw(out)
for i in range(c.width + 1):
    d.line([(30 + i * s, 20), (30 + i * s, 20 + big.height)], fill=(60, 60, 60, 255))
    if i < c.width and (x0 + i) % 2 == 0: d.text((30 + i * s + 2, 4), str(x0 + i), fill=(220, 220, 220, 255))
for j in range(c.height + 1):
    d.line([(30, 20 + j * s), (30 + big.width, 20 + j * s)], fill=(60, 60, 60, 255))
    if j < c.height and (y0 + j) % 2 == 0: d.text((2, 20 + j * s + 2), str(y0 + j), fill=(220, 220, 220, 255))
out.save(sys.argv[2])
