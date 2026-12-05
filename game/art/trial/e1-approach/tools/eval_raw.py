# usage: eval_raw.py <raw.png> [...]: registration of the E1 context + seam metrics of the cropped approach (crop 900:810:4:3)
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from measure import *
E = load('/Users/tuandang/Workspace/personal/cuu-vuc/game/public/art/trial/environment-e1/thanh-moc-arena-e1-3x.png')
for p in sys.argv[1:]:
    O = load(p)
    (dx, dy, m), m0 = registration(O, E, search=12, step=2)
    A = O[3:813, 4:904]
    bm, pw = seam_bands(A[:, 899], E[:, 0])
    lt, _ = lane_top(np.concatenate([A, E], 1), 0, 1200)
    print(os.path.basename(p), 'reg best dx=%d dy=%d mad=%.1f (at 0,0: %.1f)' % (dx, dy, m, m0),
          '| seam bandmean mean %.1f max %.1f n>32 %d | pixelwise mean %.1f' % (bm.mean(), bm.max(), (bm > 32).sum(), pw.mean()),
          '| lane med approach %d (p10 %d p90 %d) last30 %d' % (np.median(lt[:900]), np.percentile(lt[:900], 10), np.percentile(lt[:900], 90), np.median(lt[870:900])))
