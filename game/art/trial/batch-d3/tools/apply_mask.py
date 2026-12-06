"""usage: apply_mask.py <key> <gen1x> '<json polyline>' <outdir>  -> composite + diff evidence + view"""
import sys; sys.path.insert(0, sys.path[0])
from compose import *
from sheets import flat
k, gp, poly, od = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]), sys.argv[4]
d2 = load_rgba(f'{D2F}/{k}.png'); g = load_rgba(gp)
m = mask_from_poly(poly)
out = composite(d2, g, m)
save_rgba(out, f'{od}/{k}.png')
print(k, 'outside changed', mask_overlay(d2, out, m, f'{D3}/sheets/masks/{k}.diff.png'), 'classes', antler_classes(out, m), 'top', measure(out)['top_row'])
pv = Image.new('RGB', (800, 270)); pv.paste(Image.fromarray(flat(d2)), (0, 0)); pv.paste(Image.fromarray(flat(out)), (400, 0))
pv.resize((1600, 540), Image.NEAREST).save(f'{od}/{k}.view.png')
