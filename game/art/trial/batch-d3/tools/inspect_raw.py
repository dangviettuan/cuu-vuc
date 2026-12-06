"""Cut out + measure raw generations and write a preview beside the D2 reference frame.
usage: python inspect_raw.py <ref_key> <raw.png> [...]
For each raw: cutout at 3x (work/<job>/<name>.cut3x.png), NN/3 to 1x untranslated (…/<name>.1x.png),
and prints: 1x bbox, lowest row, body-band width ratio vs the D2 frame (scale check), measurements.
"""
import sys
sys.path.insert(0, sys.path[0])
from d3lib import *
from sheets import flat, label

ref_key = sys.argv[1]
ref = load_rgba(f'{D2F}/{ref_key}.png')
idle0 = load_rgba(f'{D2F}/mg_idle0.png')


def body_stats(f):
    a = f[..., 3] > 0
    ys, xs = np.nonzero(a)
    band = a[175:262]           # torso + upper legs band, below antlers/head for standing poses
    bys, bxs = np.nonzero(band)
    return dict(bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
                band_w=int(bxs.max() - bxs.min() + 1) if len(bxs) else 0, px=int(a.sum()))


rs = body_stats(ref)
for p in sys.argv[2:]:
    job = os.path.basename(os.path.dirname(p))
    name = os.path.splitext(os.path.basename(p))[0]
    wd = f'{D3}/work/{job}'; os.makedirs(wd, exist_ok=True)
    cut = cutout_kx(p)
    save_rgba(cut, f'{wd}/{name}.cut3x.png')
    TOP = int(os.environ.get('TOP', '0'))
    X0 = int(os.environ.get('X0', '-1'))
    if X0 >= 0:
        small = downscale_box(cut, TOP, X0, cut.shape[0] - 3 * (270 - TOP))
        edge = (cut[..., 3] > 0)
        print('   canvas-edge opaque px: left', int(edge[:, :3].sum()), 'right', int(edge[:, -3:].sum()), 'top', int(edge[:3].sum()))
    elif TOP:
        small = downscale_top(cut, TOP, cut.shape[0] - 3 * (270 - TOP))
    else:
        small = downscale_nn(cut)
    small, isl = remove_islands(small, 4)
    save_rgba(small, f'{wd}/{name}.1x.png')
    st = body_stats(small)
    m = measure(small, idle0)
    print(name, 'bbox', st['bbox'], 'ref', rs['bbox'], 'px', st['px'], 'ref', rs['px'],
          'band_w', st['band_w'], 'ref', rs['band_w'], 'ratio', round(st['band_w'] / max(1, rs['band_w']), 3), 'islands', isl)
    print('   top', m['top_row'], 'centroid', m['centroid_tex'], 'front', m['front_tex'], 'rear', m['rear_tex'],
          'contacts', m['contacts_269_tex'], 'ember', m['ember'], 'dark', m['dark'], 'iou_idle0', m['iou_vs_idle0'],
          'C8323C', m['reserved_within24'], 'satred', m['sat_red_px'])
    print('   hooves(tex x0,x1,low)', hooves(small), 'height', m['height'])
    pv = Image.new('RGB', (800, 270))
    pv.paste(label(Image.fromarray(flat(ref)), 'D2 ' + ref_key), (0, 0))
    pv.paste(label(Image.fromarray(flat(small)), name), (400, 0))
    pv = pv.resize((1600, 540), Image.NEAREST)
    pv.save(f'{wd}/{name}.preview.png')
