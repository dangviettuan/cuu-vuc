# Deterministic canvas build (input only, never shipped).
# usage: build_canvas.py <e1rt.png> <out.png> <W> [fill_hex]
# Canvas W x 816. Rows 3..812 = view rows 0..809. Columns 4..903 = new approach area (flat fill).
# Columns 904..W-1 = E1-RT columns 0..W-905 (pixel copy, conditioning context only).
# Pad: columns 0..3 = fill; rows 0..2 / 813..815 = edge-replicated rows.
import sys
import numpy as np
from PIL import Image
e1 = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
out, W = sys.argv[2], int(sys.argv[3])
fill = sys.argv[4] if len(sys.argv) > 4 else '2a3a30'
c = np.zeros((816, W, 3), np.uint8)
c[:, :] = [int(fill[i:i+2], 16) for i in (0, 2, 4)]
n = W - 904
c[3:813, 904:W] = e1[:, 0:n]
c[0:3] = c[3]; c[813:816] = c[812]
Image.fromarray(c).save(out)
print(out, c.shape)
