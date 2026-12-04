"""Cycle 2 Phase A: cut out a raw antler-key generation, NN/3 (top-cropped canvas, top=79), register the body
to D2 idle0 by whole-pixel translation (scored outside the antler mask), composite generated pixels inside the
mask onto D2 idle0 (outside stays byte-identical to D2), and measure the key targets.
usage: python c2_key.py <outdir> <raw.png> [...]
Measures: top row; charred/living colour-class proxy (compose.antler_classes, the round-1 proxy); ribbon widths
(per strip: run-length of the ribbon class per 1x row; max and median); outside-mask changed px.
Nothing is drawn: only keying, NN /3, whole-pixel translation, mask compositing of generated pixels, measuring."""
import sys; sys.path.insert(0, sys.path[0])
from compose import *
from sheets import flat, label

TOP, H = 79, 576
PADT = H - 3 * (270 - TOP)
d2 = load_rgba(f'{D2F}/mg_idle0.png')
MASK = mask_from_poly(MASKS['mg_idle0'])


def register(small):
    """whole-pixel (dx,dy) in +-4 minimising opaque-mismatch vs D2 idle0 in rows 150..269 outside the mask."""
    a2 = (d2[..., 3] > 0)
    best = None
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            t = translate(small, dx, dy)
            a = t[..., 3] > 0
            reg = np.zeros_like(a); reg[150:] = True; reg &= ~MASK
            mis = int((a ^ a2)[reg].sum())
            if best is None or mis < best[0]:
                best = (mis, dx, dy)
    return best


def ribbon_widths(rgba):
    rgb = rgba[..., :3].astype(int); R, G = rgb[..., 0], rgb[..., 1]
    mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
    hue = hue_deg(rgb)
    rib = (rgba[..., 3] > 0) & MASK & ((hue < 20) | (hue > 340)) & (sat > .35) & (R > 90) & (R - G > 40)
    # per row runs
    runs = []
    for y in range(270):
        row = rib[y]; x = 0
        while x < 400:
            if row[x]:
                s = x
                while x < 400 and row[x]: x += 1
                runs.append((y, s, x - s))
            x += 1
    ws = [w for _, _, w in runs if w >= 1]
    return dict(px=int(rib.sum()), max=max(ws) if ws else 0, median=float(np.median(ws)) if ws else 0,
                rows_wider_than_3=int(sum(1 for w in ws if w > 3)), rows=len(ws))


if __name__ == '__main__':
    od = sys.argv[1]; os.makedirs(od, exist_ok=True)
    res = {}
    for p in sys.argv[2:]:
        name = os.path.splitext(os.path.basename(p))[0]
        cut = cutout_kx(p)
        save_rgba(cut, f'{od}/{name}.cut3x.png')
        small = downscale_top(cut, TOP, PADT)
        small, isl = remove_islands(small, 4)
        mis, dx, dy = register(small)
        t = translate(small, dx, dy)
        out = composite(d2, t, MASK)
        save_rgba(out, f'{od}/{name}.key1x.png')
        outside = mask_overlay(d2, out, MASK, f'{od}/{name}.diff.png')
        cls = antler_classes(out, MASK)
        r = dict(translate=[dx, dy], reg_mismatch=mis, islands=isl, top=int(np.nonzero((out[..., 3] > 0).any(1))[0].min()),
                 classes=cls, ratio_charred_living=round(cls['charred'] / max(1, cls['living']), 3),
                 ribbon=ribbon_widths(out), outside_changed=outside,
                 canvas_top_touch_px=int((cut[:3, :, 3] > 0).sum()))
        res[name] = r
        print(name, json.dumps(r))
        pv = Image.new('RGB', (1200, 270))
        for i, (im, lb) in enumerate([(d2, 'D2 idle0'), (load_rgba(f'{D3}/frames/mg_idle0.png'), 'D3 r1 key'), (out, name)]):
            pv.paste(label(Image.fromarray(flat(im)), lb), (400 * i, 0))
        pv.resize((3600, 810), Image.NEAREST).save(f'{od}/{name}.view3x.png')
    json.dump(res, open(f'{od}/c2_key_measure.json', 'a'), indent=1)
