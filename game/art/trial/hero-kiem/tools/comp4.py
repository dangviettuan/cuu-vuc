"""Lead's binding readability composites (round 4+): 1x (and 3x) with the runtime _ol ring (RGBA 8,10,14,235,
4-neighbour, under the frame), sole on view y 214, both facings, at E1 x 40 and x 120 (camera 0), E1 right end
(camera 200, x 360) and Reset C wide (camera 0 x 120, camera 180 x 360). Baseline (left) vs candidate (right) per tile.
usage: comp4.py <cell.png> <outprefix>"""
import sys
sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
from sheets import ol_ring, old_to_cell, label, hcat, vcat
from PIL import Image
R = ROOT + '/game/public/art/trial/'
def plate(kind, cam, s):
    if kind == 'E1':
        p = Image.open(R + 'environment-e1/thanh-moc-arena-e1-3x.png').convert('RGBA').crop((cam * 3, 0, cam * 3 + 1440, 810))
        return p if s == 3 else p.resize((480, 270), Image.BOX)
    p = Image.open(R + f'reset-c/arena-wide-{s}x.png').convert('RGBA')
    return p.crop((cam * s, 0, (cam + 480) * s, 270 * s))
def put(p, cell, vx, flip, s):
    c = cell[:, ::-1] if flip else cell
    for L in (ol_ring(c), c):
        im = Image.fromarray(L); im = im.resize((im.width * s, im.height * s), Image.NEAREST) if s > 1 else im
        p.alpha_composite(im, ((vx - ANCHOR[0]) * s, (214 - ANCHOR[1]) * s))
SPOTS = [('E1', 0, 40), ('E1', 0, 120), ('E1', 200, 360), ('RC', 0, 120), ('RC', 180, 360)]
if __name__ == '__main__':
    cell = load(sys.argv[1]); base = old_to_cell(load(HK + '/baseline/p_idle0.png')); pre = sys.argv[2]
    for s in (1, 3):
        rows = []
        for kind, cam, vx in SPOTS:
            tiles = []
            for flip in (False, True):
                p = plate(kind, cam, s)
                put(p, base, vx - 22, flip, s); put(p, cell, vx + 22, flip, s)
                x0 = max(0, (vx - 70) * s); crop = p.crop((x0, (214 - 70) * s, x0 + 140 * s, (214 + 12) * s))
                if s == 1: crop = crop.resize((crop.width * 3, crop.height * 3), Image.NEAREST)
                tiles.append(label(crop, f"{kind} cam{cam} x{vx} {'facing L' if flip else 'facing R'}  (in-game | new)"))
            rows.append(hcat(tiles))
        vcat(rows).save(f'{pre}.{s}x{"-shown-3x" if s == 1 else ""}.png')
    print('ok')
