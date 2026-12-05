"""Phase B structural checks for the charred antler in head-up frames (lead/critic rule 2a-e). Read-only.
Hand boxes (pack coords, left-facing) per frame: CH = charred-antler box, LV = living-antler box (above the skull).
  charred px = charcoal class (luma<80 & sat<.5) or amber crack, inside CH, excluding strip (rust) pixels;
  living px  = opaque, non-charred, non-strip pixels inside LV.
Checks:
  a tines: tips = local minima of the charred top profile (per column, top-most charred row) with >=4 px prominence
     on both sides; listed left->right (from the skull, since frames face left) as [x, row].
  b tips: each tip's height above the back line under it (first opaque pixel after the free-air gap below the antler in
     that column); tallest tip row vs the living antler's top row (<= 8 px lower).
  c beam: vertical charred run through the beam (longest run per column) over the first third of the charred x-extent;
     reported as min / median (>= 5).
  d crown: charred bbox width >= living bbox width; charred height >= 0.7 x living height.
usage: python pb_struct.py <frame.png> '<json CH [x0,x1,y0,y1]>' '<json LV [x0,x1,y0,y1]>'"""
import sys; sys.path.insert(0, sys.path[0])
from c2_layer import classes
from d3lib import *


def struct(f, CH, LV):
    ch, rb, am = classes(f)
    op = f[..., 3] > 0
    box = np.zeros_like(op); box[CH[2]:CH[3], CH[0]:CH[1]] = True
    c = ch & box & ~rb
    lb = np.zeros_like(op); lb[LV[2]:LV[3], LV[0]:LV[1]] = True
    lv = op & lb & ~ch & ~rb
    xs = np.nonzero(c.any(0))[0]
    top = np.full(400, 999)
    for x in xs: top[x] = np.nonzero(c[:, x])[0].min()
    tips = []
    for x in xs:
        t = top[x]
        if t >= 999: continue
        L = top[max(0, x - 12):x]; R = top[x + 1:x + 13]
        if len(L) == 0 or len(R) == 0: continue
        if t <= L.min() and t < R.min() and (L.max() - t >= 4 or (L >= 999).any()) and (R.max() - t >= 4 or (R >= 999).any()):
            tips.append([int(x), int(t)])
    # merge tips closer than 5 px
    m = []
    for t in tips:
        if m and t[0] - m[-1][0] < 5:
            if t[1] < m[-1][1]: m[-1] = t
        else: m.append(t)
    tips = m
    out = dict(tips=tips, n_tips=len(tips))
    hts = []
    for x, t in tips:
        col = c[:, x]; low = np.nonzero(col)[0].max()
        y = low + 1
        while y < 270 and op[y, x]: y += 1          # rest of the antler / strip below the charred pixels
        while y < 270 and not op[y, x]: y += 1      # free air
        back = int(y) if y < 270 else None
        hts.append(None if back is None else back - t)
    out['tip_height_above_back'] = hts
    ly = np.nonzero(lv.any(1))[0]; lx = np.nonzero(lv.any(0))[0]
    out['living_top'] = int(ly.min()) if len(ly) else None
    out['tallest_tip'] = min(t for _, t in tips) if tips else None
    out['tallest_minus_living_top'] = (out['tallest_tip'] - out['living_top']) if tips and len(ly) else None
    if len(xs):
        third = xs.min() + (xs.max() - xs.min()) // 3
        runs = []
        for x in range(xs.min(), third + 1):
            col = c[:, x]; best = cur = 0
            for v in col:
                cur = cur + 1 if v else 0; best = max(best, cur)
            if best: runs.append(best)
        out['beam_first_third_run'] = dict(min=int(min(runs)), median=float(np.median(runs))) if runs else None
        cy = np.nonzero(c.any(1))[0]
        out['charred_bbox'] = [int(xs.min()), int(xs.max()), int(cy.min()), int(cy.max())]
        out['living_bbox'] = [int(lx.min()), int(lx.max()), int(ly.min()), int(ly.max())] if len(lx) else None
        cw, chh = xs.max() - xs.min() + 1, cy.max() - cy.min() + 1
        lw, lh = (lx.max() - lx.min() + 1, ly.max() - ly.min() + 1) if len(lx) else (1, 1)
        out['width_ratio'] = round(cw / lw, 2); out['height_ratio'] = round(chh / lh, 2)
    out['charred_px'] = int(c.sum()); out['living_px'] = int(lv.sum())
    return out


if __name__ == '__main__':
    f = load_rgba(sys.argv[1])
    print(json.dumps(struct(f, json.loads(sys.argv[2]), json.loads(sys.argv[3]))))
