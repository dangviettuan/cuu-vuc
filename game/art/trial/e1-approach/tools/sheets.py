# Evidence sheets for the approach plate joined to true E1-RT (deterministic; nothing here is shipped art).
# usage: sheets.py <plate900x810.png> <e1rt.png> <outdir> [tag]
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from measure import load, seam_bands, lane_top
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt

plate_p, e1_p, od = sys.argv[1:4]
tag = sys.argv[4] if len(sys.argv) > 4 else 'plate'
os.makedirs(od, exist_ok=True)
A = np.asarray(Image.open(plate_p).convert('RGB'))
E = np.asarray(Image.open(e1_p).convert('RGB'))
assert A.shape == (810, 900, 3), A.shape
world = np.concatenate([A, E], 1)   # world x 0..980 at 3x (approach | true E1-RT, untouched)
Image.fromarray(world).save(f'{od}/{tag}.world-0-980.3x.png')

def guides(im, scale, seam_x=None, lane=True):
    d = ImageDraw.Draw(im)
    if lane:
        y = round(642 / 3 * scale) if scale != 3 else 642
        for x in range(0, im.width, 8):
            d.line([(x, y), (x + 3, y)], fill=(255, 0, 255))
    if seam_x is not None:
        for y in range(0, im.height, 8):
            d.line([(seam_x, y), (seam_x, y + 3)], fill=(0, 255, 255))
    return im

for cam in (0, 100, 200, 300):
    v = world[:, cam * 3:cam * 3 + 1440]
    im3 = Image.fromarray(v)
    im1 = im3.resize((480, 270), Image.BOX)
    im1.save(f'{od}/{tag}.cam{cam:03d}.1x.png')
    if cam < 300:   # at camera 300 the view is E1 only (join at the left edge): 1x kept, 3x skipped to limit repo growth
        im3.save(f'{od}/{tag}.cam{cam:03d}.3x.png')
    if cam == 0:
        guides(im3.copy(), 3, 900).save(f'{od}/{tag}.cam000.3x.guides.png')

# 3x zoom on the seam, +-60 px of the 3x plate (world x 280..320), nearest x3, split into two halves for viewing
z = world[:, 840:960]
zi = Image.fromarray(z).resize((360, 2430), Image.NEAREST)
d = ImageDraw.Draw(zi)
for y in range(0, 2430, 12):
    d.line([(180, y), (180, y + 5)], fill=(0, 255, 255))   # join: left of x=180 is approach col 899
zi.crop((0, 0, 360, 1215)).save(f'{od}/{tag}.seam-zoom.top.png')
zi.crop((0, 1215, 360, 2430)).save(f'{od}/{tag}.seam-zoom.bottom.png')
zi.save(f'{od}/{tag}.seam-zoom.png')

# Seam colour table / plot: approach column 899 vs E1 column 0, per 8-row band
bm, pw = seam_bands(A[:, 899].astype(float), E[:, 0].astype(float))
bm_e, pw_e = seam_bands(E[:, 1].astype(float), E[:, 0].astype(float))   # reference: E1's own adjacent column
rows = [f'{i*8}-{i*8+7}' for i in range(len(bm))]
tab = {'definition': {
          'bandmean': 'mean over R,G,B of |mean(approach col 899, 8 rows) - mean(E1 col 0, same 8 rows)|',
          'pixelwise': 'mean over 8 rows and R,G,B of |approach col 899 - E1 col 0|',
          'reference_e1_col1_vs_col0': 'the same metrics for E1 column 1 vs E1 column 0 (what a seamless neighbour scores)'},
       'acceptance': 'packet section 2: mean of band diffs <= 16, no band > 32',
       'bandmean': {'mean': round(float(bm.mean()), 2), 'max': round(float(bm.max()), 2), 'bands_over_16': int((bm > 16).sum()), 'bands_over_32': int((bm > 32).sum())},
       'pixelwise': {'mean': round(float(pw.mean()), 2), 'max': round(float(pw.max()), 2), 'bands_over_16': int((pw > 16).sum()), 'bands_over_32': int((pw > 32).sum())},
       'reference_e1_col1': {'bandmean_mean': round(float(bm_e.mean()), 2), 'bandmean_max': round(float(bm_e.max()), 2), 'pixelwise_mean': round(float(pw_e.mean()), 2), 'pixelwise_max': round(float(pw_e.max()), 2)},
       'bands': [{'rows': r, 'bandmean': round(float(b), 2), 'pixelwise': round(float(p), 2)} for r, b, p in zip(rows, bm, pw)]}
# column-by-column: band-mean diff of approach columns 860..899 vs E1 col 0 (how fast the approach converges onto E1)
cols = {}
for c in range(860, 900):
    b, _ = seam_bands(A[:, c].astype(float), E[:, 0].astype(float))
    cols[c] = {'mean': round(float(b.mean()), 2), 'max': round(float(b.max()), 2)}
tab['columns_860_899_vs_e1_col0'] = cols
# lane top
lt, st = lane_top(world.astype(float), 0, 1200)
tab['lane_top'] = {'detector': 'row of max luminance step (8 rows below minus 8 above), 15-col smoothing, search 600-690',
                   'approach_cols_0_899': {'median': int(np.median(lt[:900])), 'p10': int(np.percentile(lt[:900], 10)), 'p90': int(np.percentile(lt[:900], 90)),
                                            'per_60col_median': [int(np.median(lt[i:i+60])) for i in range(0, 900, 60)]},
                   'e1_cols_0_299': {'median': int(np.median(lt[900:1200])), 'p10': int(np.percentile(lt[900:1200], 10)), 'p90': int(np.percentile(lt[900:1200], 90))},
                   'approach_cols_870_899_median': int(np.median(lt[870:900]))}
json.dump(tab, open(f'{od}/{tag}.seam-table.json', 'w'), indent=1)

fig, ax = plt.subplots(1, 3, figsize=(15, 6), dpi=100)
y = np.arange(len(bm)) * 8 + 4
ax[0].plot(bm, y, label='approach c899 vs E1 c0 (band mean)'); ax[0].plot(bm_e, y, label='E1 c1 vs E1 c0 (reference)', alpha=.6)
ax[0].axvline(16, ls='--', c='g'); ax[0].axvline(32, ls='--', c='r'); ax[0].invert_yaxis(); ax[0].set_xlabel('|RGB diff| per 8-row band'); ax[0].set_ylabel('row (3x)'); ax[0].legend(fontsize=7); ax[0].set_title('Seam colour difference per band')
cc = sorted(cols); ax[1].plot(cc, [cols[c]['mean'] for c in cc], 'o-', label='mean over bands'); ax[1].plot(cc, [cols[c]['max'] for c in cc], 'x-', label='max band')
ax[1].axhline(16, ls='--', c='g'); ax[1].axhline(32, ls='--', c='r'); ax[1].set_xlabel('approach column'); ax[1].set_title('Approach columns vs E1 column 0'); ax[1].legend(fontsize=7)
ax[2].plot(np.arange(1200), lt, lw=.6); ax[2].axhline(642, c='m', ls='--'); ax[2].axvline(900, c='c', ls='--'); ax[2].set_ylim(690, 600); ax[2].set_title('Lane top per column (3x), join at 900'); ax[2].set_xlabel('world col at 3x')
plt.tight_layout(); plt.savefig(f'{od}/{tag}.seam-plot.png')
# lane-top check image: rows 560..720 full width world 0..1200 at 3x with row-642 guide
li = Image.fromarray(world[560:720, :1200].copy()); d = ImageDraw.Draw(li)
for x in range(0, 1200, 8): d.line([(x, 82), (x + 3, 82)], fill=(255, 0, 255))
for yy in range(0, 160, 8): d.line([(900, yy), (900, yy + 3)], fill=(0, 255, 255))
li.save(f'{od}/{tag}.lane-check.png')
print(json.dumps({k: tab[k] for k in ('bandmean', 'pixelwise', 'reference_e1_col1')}), json.dumps(tab['lane_top']))

# Debug-guide overlay (labelled; guides only): gameplay objects drawn over the plate at runtime and screen furniture, camera 0, 3x
g = Image.fromarray(world[:, 0:1440].copy()).convert('RGBA'); ov = Image.new('RGBA', g.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
d.rectangle([0, 0, 1439, 131], fill=(255, 255, 255, 40), outline=(255, 255, 255, 160))          # HUD band, up to view y 44 (default)
d.rectangle([0, 705, 1439, 809], fill=(0, 0, 0, 90), outline=(255, 255, 255, 160))              # control-hint strip, bottom ~35 view px
d.rectangle([564, 462, 756, 648], outline=(255, 255, 0, 255), width=3)                           # v0.9 shrine footprint x 188-252, origin (0.5,1) at groundY+2
for hx in (120, 140):
    d.rectangle([hx * 3 - 12, 612, hx * 3 + 12, 642], outline=(0, 255, 0, 255), width=2)          # antidote herbs on the ground
d.rectangle([180 - 15, 498, 180 + 15, 642], outline=(0, 200, 255, 255), width=2)                 # hero start x 60, 48 logical = 144 px tall
d.line([(0, 642), (1439, 642)], fill=(255, 0, 255, 255), width=1)                                # lane top row 642
d.line([(900, 0), (900, 809)], fill=(0, 255, 255, 255), width=1)                                 # join (world x 300)
Image.alpha_composite(g, ov).convert('RGB').save(f'{od}/{tag}.cam000.3x.debug-guides.png')
