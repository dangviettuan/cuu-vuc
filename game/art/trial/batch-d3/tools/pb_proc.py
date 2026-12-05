"""Phase B: cut out raw generations, NN/3 from their top-cropped canvas, then
  mode 'keep'   : register the body to the D2 frame (whole-pixel translate, scored outside the antler mask) and
                  composite generated pixels inside the hand-placed antler mask onto the D2 frame (outside = D2 bytes);
  mode 'repaint': whole generated frame (no composite); optional whole-pixel translate (env DX, DY).
Writes <out>/<name>.1x.png, a 3x preview beside D2 and the key, and prints measurements.
usage: python pb_proc.py <key> <mode> <outdir> <raw.png> [...]
Nothing is drawn: keying, NN /3, whole-pixel translation, mask compositing of generated pixels, measuring only."""
import sys; sys.path.insert(0, sys.path[0])
from compose import *
from sheets import flat, label
from pb_check import dark_edge

PLAN = json.load(open(D3 + '/inputs/pb/canvas-plan.json'))
# hand-placed antler masks (pack coords; pixels strictly above the line). r1 polylines, except bow (follows the plate outline).
PB_MASKS = {
    'mg_low': [(50, 182), (92, 176), (100, 168), (135, 164), (150, 157), (160, 150), (200, 146), (250, 150), (300, 152)],
    'mg_hurt': [(80, 114), (112, 112), (120, 110), (145, 108), (160, 118), (175, 128), (190, 138), (230, 147), (275, 147)],
    'mg_bow': [(40, 240), (92, 240), (96, 180), (130, 168), (150, 168), (153, 149), (162, 146), (172, 145), (186, 147), (205, 146)],
    'mg_sweep': [(40, 250), (98, 248), (102, 225), (115, 210), (140, 205), (150, 185), (160, 170), (205, 165), (220, 160), (260, 160)],
    'mg_stun': [(40, 190), (88, 185), (95, 175), (130, 170), (150, 175), (165, 178), (195, 180), (215, 182), (230, 180), (245, 172), (290, 170)],
    'mg_down': [(40, 250), (90, 244), (120, 236), (145, 233), (167, 237), (172, 205), (200, 200), (300, 196)],
}
if os.environ.get('POLY'):
    pass


def register(small, d2, mask, r=4):
    a2 = d2[..., 3] > 0
    best = None
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            a = translate(small, dx, dy)[..., 3] > 0
            mis = int((a ^ a2)[~mask].sum())
            if best is None or mis < best[0]:
                best = (mis, dx, dy)
    return best


def measures(f):
    idle0 = load_rgba(f'{D3}/c2/key/mg_idle0.png')
    m = measure(f, idle0)
    m['dark_edge'] = dark_edge(f)
    m['hooves'] = hooves(f)
    return m


if __name__ == '__main__':
    key, mode, od = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(od, exist_ok=True)
    pl = PLAN[os.environ.get('PLANKEY', key)]; d2 = load_rgba(f'{D2F}/{key}.png')
    poly = json.loads(os.environ['POLY']) if os.environ.get('POLY') else PB_MASKS.get(key)
    for p in sys.argv[4:]:
        name = os.path.splitext(os.path.basename(p))[0]
        cut = cutout_kx(p)
        small = downscale_top(cut, pl['top'], pl['pad'])
        small, isl = remove_islands(small, 4)
        info = dict(islands=isl, canvas_top_touch_px=int((cut[:3, :, 3] > 0).sum()))
        if mode == 'keep':
            mask = mask_from_poly(poly)
            mis, dx, dy = register(small, d2, mask)
            out = composite(d2, translate(small, dx, dy), mask)
            info.update(translate=[dx, dy], reg_mismatch=mis, outside_changed=mask_overlay(d2, out, mask, f'{od}/{name}.diff.png'))
        else:
            dx, dy = int(os.environ.get('DX', 0)), int(os.environ.get('DY', 0))
            out = translate(small, dx, dy); info.update(translate=[dx, dy])
        save_rgba(out, f'{od}/{name}.1x.png')
        m = measures(out)
        keep = ['opaque_px', 'top_row', 'centroid_tex', 'front_tex', 'rear_tex', 'contacts_269_tex', 'iou_vs_idle0', 'ember', 'dark', 'reserved_within24', 'dark_edge', 'hooves']
        print(name, json.dumps(info), json.dumps({k: m.get(k) for k in keep}))
        pv = Image.new('RGB', (1200, 270))
        for i, (im, lb) in enumerate([(d2, 'D2 ' + key), (load_rgba(f'{D3}/c2/key/mg_idle0.png'), 'key'), (out, name)]):
            pv.paste(label(Image.fromarray(flat(im)), lb), (400 * i, 0))
        pv.resize((2400, 540), Image.NEAREST).save(f'{od}/{name}.view.png')
