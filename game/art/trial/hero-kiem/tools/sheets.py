"""Review sheets (deterministic layout only). usage:
  sheets.py candidates <out.png> <label=prefix> ...     (prefix = post.py out prefix; raw found in post.json)
  sheets.py final <chosen prefix>"""
import sys, json
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
from PIL import Image, ImageDraw
E1 = ROOT + '/game/public/art/trial/environment-e1/thanh-moc-arena-e1-3x.png'
BG = (118, 128, 122, 255)

def nn(img, k):
    return img.resize((img.width * k, img.height * k), Image.NEAREST)

def on_bg(rgba, bg=BG):
    b = Image.new('RGBA', rgba.size, bg); b.alpha_composite(rgba); return b

def ol_ring(cell):
    """Runtime _ol: 4-neighbour ring outside opaque pixels, RGBA 8,10,14,235 (src/outline.ts), drawn under the frame."""
    a = cell[..., 3] > 0
    r = np.zeros_like(a)
    r[1:] |= a[:-1]; r[:-1] |= a[1:]; r[:, 1:] |= a[:, :-1]; r[:, :-1] |= a[:, 1:]
    r &= ~a
    out = np.zeros_like(cell); out[r] = (8, 10, 14, 235)
    return out

def old_to_cell(frame72):
    c = np.zeros((CELL_H, CELL_W, 4), np.uint8); c[OFF[1]:OFF[1] + 76, OFF[0]:OFF[0] + 72] = frame72; return c

def label(img, text, h=14):
    out = Image.new('RGBA', (img.width, img.height + h), (24, 26, 28, 255)); out.alpha_composite(img, (0, h))
    ImageDraw.Draw(out).text((3, 1), text, fill=(235, 235, 235, 255)); return out

def hcat(ims, gap=6, bg=(24, 26, 28, 255)):
    W = sum(i.width for i in ims) + gap * (len(ims) - 1); H = max(i.height for i in ims)
    out = Image.new('RGBA', (W, H), bg); x = 0
    for i in ims: out.alpha_composite(i, (x, 0)); x += i.width + gap
    return out

def vcat(ims, gap=6, bg=(24, 26, 28, 255)):
    W = max(i.width for i in ims); H = sum(i.height for i in ims) + gap * (len(ims) - 1)
    out = Image.new('RGBA', (W, H), bg); y = 0
    for i in ims: out.alpha_composite(i, (0, y)); y += i.height + gap
    return out

def candidates(out, items):
    cols = []
    for lab, pre in items:
        pj = json.load(open(pre + '.post.json')); raw = Image.open(pj['raw']).convert('RGBA')
        rawv = raw.resize((raw.width // 2, raw.height // 2), Image.LANCZOS)
        cell = Image.open(pre + '.png').convert('RGBA')
        crop = cell.crop((24, 44, 104, 108))  # figure region
        m = pj['measure']
        txt = f"{lab}  h{m['height']} top{m['top_row']} sole{m['bottom_row']} box{m['body_box_coverage']}"
        cols.append(label(vcat([rawv, nn(on_bg(crop), 3), nn(on_bg(crop), 1)]), txt))
    hcat(cols).save(out)

def composite(cell_rgba, view_x, cam_x, scale, ring=True):
    """E1-RT plate (3x, world x 300..980 = plate x 0..2040). view window [cam_x, cam_x+480) in plate world px.
    Hero anchor at plate-world x view_x, sole on view y 214."""
    plate = Image.open(E1).convert('RGBA')
    win = plate.crop((cam_x * 3, 0, cam_x * 3 + 1440, 810))
    if scale == 1:
        win = win.resize((480, 270), Image.BOX)
    cell = Image.fromarray(cell_rgba)
    layers = []
    if ring: layers.append(Image.fromarray(ol_ring(cell_rgba)))
    layers.append(cell)
    x0, y0 = view_x - cam_x - ANCHOR[0], 214 - ANCHOR[1]
    for L in layers:
        L2 = nn(L, scale) if scale > 1 else L
        win.alpha_composite(L2, (x0 * scale, y0 * scale))
    return win, (x0, y0)

def contrast(cell_rgba, view_x, cam_x):
    plate = Image.open(E1).convert('RGB').crop((cam_x * 3, 0, cam_x * 3 + 1440, 810)).resize((480, 270), Image.BOX)
    P = np.array(plate).astype(float); L = 0.299 * P[..., 0] + 0.587 * P[..., 1] + 0.114 * P[..., 2]
    a = cell_rgba[..., 3] > 0; x0, y0 = view_x - cam_x - ANCHOR[0], 214 - ANCHOR[1]
    ys, xs = np.nonzero(a); c = cell_rgba[..., :3].astype(float)
    fl = (0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2])[a].mean()
    bx0, bx1, by0, by1 = xs.min() + x0 - 4, xs.max() + x0 + 5, ys.min() + y0 - 4, ys.max() + y0 + 5
    mask = np.ones(L.shape, bool); mask[:] = False; mask[by0:by1, bx0:bx1] = True
    fig = np.zeros(L.shape, bool); fig[ys + y0, xs + x0] = True
    bgl = L[mask & ~fig].mean()
    return round(float(fl), 1), round(float(bgl), 1)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'candidates':
        candidates(sys.argv[2], [a.split('=', 1) for a in sys.argv[3:]])
    elif mode == 'final':
        pre = sys.argv[2]
        cell = load(pre + '.png'); base = old_to_cell(load(HK + '/baseline/p_idle0.png'))
        S = HK + '/sheets/'
        # 1) chosen vs in-game, 1x and 3x, neutral bg, same foot anchor; with and without runtime ring
        c, b = Image.fromarray(cell), Image.fromarray(base)
        pair1 = hcat([label(on_bg(b), 'in-game'), label(on_bg(c), 'new')])
        pair1.save(S + 'p_idle0-vs-ingame.1x.png')
        pair3 = hcat([label(nn(on_bg(b), 3), 'in-game p_idle0 (generated, kiem) 3x'), label(nn(on_bg(c), 3), 'new p_idle0 master 3x (NN)')])
        pair3.save(S + 'p_idle0-vs-ingame.3x.png')
        # 2) E1 composites: two camera ends; hero at view x 120 (left end cam 0) and 360 (right end cam 200)
        res = {}
        for name, cam, vx in (('left-end', 0, 140), ('right-end', 200, 520)):
            for s in (1, 3):
                im, _ = composite(cell, vx, cam, s); im.save(S + f'e1-{name}-p_idle0.{s}x.png')
            # in-game baseline beside, same spot shifted 40 px, for comparison at 3x
            im, _ = composite(cell, vx, cam, 3); im2, _ = composite(base, vx - 40, cam, 3)
            res[name] = {'new': contrast(cell, vx, cam), 'ingame': contrast(base, vx, cam)}
        # side by side on one plate (1x & 3x): new and in-game 40 px apart
        for s in (1, 3):
            plate = Image.open(E1).convert('RGBA').crop((0, 0, 1440, 810))
            if s == 1: plate = plate.resize((480, 270), Image.BOX)
            for cl, vx in ((base, 100), (cell, 140)):
                for L in (Image.fromarray(ol_ring(cl)), Image.fromarray(cl)):
                    L2 = nn(L, s) if s > 1 else L
                    plate.alpha_composite(L2, ((vx - ANCHOR[0]) * s, (214 - ANCHOR[1]) * s))
            plate.save(S + f'e1-left-end-ingame-vs-new.{s}x.png')
        json.dump(res, open(S + 'contrast-e1.json', 'w'), indent=1)
        print(json.dumps(res))
