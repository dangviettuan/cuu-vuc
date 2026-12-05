"""D-3a removal (logged): narrow the key's two strips to <=3 px by deleting generated-layer strip pixels so the
layer below (inputs/c2/base-r1-nochar.1x.png: D2 / transparent) shows through. Nothing drawn or moved.
Left strip (cols 193-198): only its free-hanging part below the beam (rows 129-141) is narrowed, cols 193-195 removed
  (rows 118-128 cross IN FRONT of the beam; removing there would open a hole in the beam, so they stay).
Right strip (cols 239-242, rows 116-142, free air): col 242 removed.
Before image kept: c2/key/mg_idle0.before-strips.png."""
import sys; sys.path.insert(0, sys.path[0])
from c2_layer import *
before = load_rgba(D3 + '/c2/key/mg_idle0.before-strips.png')
base = load_rgba(D3 + '/inputs/c2/base-r1-nochar.1x.png')
ch, rb, am = classes(before)
strip = rb.copy()
# include the strip's dark maroon edge pixels: reddish hue, not charred-grey
rgb = before[..., :3].astype(int); hue = hue_deg(rgb)
op = before[..., 3] > 0
red = op & ((hue < 25) | (hue > 330)) & (rgb[..., 0] - rgb[..., 1] > 15)
strip |= red
R = np.zeros_like(strip)
R[129:142, 193:196] = True
R[116:143, 242] = True
R &= strip
out = before.copy(); out[R] = base[R]
save_rgba(out, D3 + '/c2/key/mg_idle0.png')
print('removed px', int(R.sum()), 'revealed opaque base px', int((base[R][..., 3] > 0).sum()))
