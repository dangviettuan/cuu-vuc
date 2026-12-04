"""Phase B measurement helpers (read-only on frames).
dark_edge: share of silhouette-edge pixels (opaque with a transparent 4-neighbour) with luma < 45 (critic's proxy; D2 2-4 %).
charred_struct: structural checks for the charred antler on a hand mask (rows/cols box) -- tines, tip heights, beam thickness."""
import sys; sys.path.insert(0, sys.path[0])
from d3lib import *


def dark_edge(rgba):
    a = rgba[..., 3] > 0
    nb = np.zeros_like(a)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb |= ~np.roll(np.roll(a, dy, 0), dx, 1)
    e = a & nb
    rgb = rgba[..., :3].astype(int)
    luma = .299 * rgb[..., 0] + .587 * rgb[..., 1] + .114 * rgb[..., 2]
    return round(float((e & (luma < 45)).sum()) / max(1, e.sum()), 4)


if __name__ == '__main__':
    for p in sys.argv[1:]:
        print(os.path.basename(p), dark_edge(load_rgba(p)))


def dark_edge_body(rgba, crown_bottom):
    """dark_edge restricted to rows >= crown_bottom (excludes the charcoal antler, which is dark by design)."""
    f = rgba.copy(); f[:crown_bottom] = 0
    # keep the silhouette edge definition of the full frame: edges at the cut row are not counted
    a = rgba[..., 3] > 0
    nb = np.zeros_like(a)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb |= ~np.roll(np.roll(a, dy, 0), dx, 1)
    e = a & nb; e[:crown_bottom] = False
    rgb = rgba[..., :3].astype(int); luma = .299 * rgb[..., 0] + .587 * rgb[..., 1] + .114 * rgb[..., 2]
    return round(float((e & (luma < 45)).sum()) / max(1, e.sum()), 4)
