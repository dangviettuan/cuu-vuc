# usage: eval2.py <ctx_cols> <raw.png>...: E1 context fidelity at (0,0) + seam + lane + red count in approach crop (900:810:4:3)
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from measure import *
E = load('/Users/tuandang/Workspace/personal/cuu-vuc/game/public/art/trial/environment-e1/thanh-moc-arena-e1-3x.png')
n = int(sys.argv[1])
for p in sys.argv[2:]:
    O = load(p); A = O[3:813, 4:904]
    k = min(n, O.shape[1] - 904)
    mad = np.abs(O[3:813, 904:904 + k] - E[:, :k]).mean()
    mad8 = np.abs(O[3:813, 904:912] - E[:, :8]).mean()
    bm, pw = seam_bands(A[:, 899], E[:, 0])
    lt, _ = lane_top(np.concatenate([A, E], 1), 0, 1200)
    rm = redmask(A); cols = np.where(rm.any(0))[0]
    print(os.path.basename(p), 'ctxMAD %.1f (first 8 cols %.1f)' % (mad, mad8),
          '| seam bm mean %.1f max %.1f n>16 %d n>32 %d' % (bm.mean(), bm.max(), (bm > 16).sum(), (bm > 32).sum()),
          '| lane med %d p10 %d p90 %d last30 %d' % (np.median(lt[:900]), np.percentile(lt[:900], 10), np.percentile(lt[:900], 90), np.median(lt[870:900])),
          '| red px %d, leftmost col %s' % (rm.sum(), cols.min() if len(cols) else '-'))
