from PIL import Image,ImageOps
from pathlib import Path
import json, numpy as np, cv2, shutil
ROOT=Path(__file__).resolve().parent
A=ROOT/'arena'; C=ROOT/'characters'; R=ROOT/'reference'
master=Image.open(A/'master.png').convert('RGB')
# Art-directed crop: source ground center approx y=684, maps to game y214.
plate=master.crop((0,0,master.width,864))
for scale in (1,2,3,4):
 plate.resize((480*scale,270*scale),Image.Resampling.LANCZOS).save(A/f'arena-{scale}x.png')
# Reference-only boss mask extracted from the isolated idle illustration in the concept board.
board=Image.open(R/'boss-design-board.png').convert('RGB')
raw=np.array(board.crop((30,760,198,893)))
# Local background colour from near-uniform panel, mask by distance; preserve organic branches.
base=np.array([25,24,31]); dist=np.linalg.norm(raw.astype(float)-base,axis=2)
mask=np.zeros(raw.shape[:2],np.uint8); mask[dist>10]=cv2.GC_PR_FGD; mask[dist>28]=cv2.GC_FGD; mask[dist<=10]=cv2.GC_BGD
mask[[0,-1],:]=0;mask[:,[0,-1]]=0
try:
 cv2.grabCut(raw,mask,None,np.zeros((1,65),float),np.zeros((1,65),float),4,cv2.GC_INIT_WITH_MASK)
 fg=((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD))
except cv2.error: fg=dist>15
# Remove isolated speckle; keep smaller nearby leaf clusters. No fabricated pose geometry.
n, labels, stats, _=cv2.connectedComponentsWithStats(fg.astype('uint8'),8)
keep=np.zeros_like(fg)
for i in range(1,n):
 if stats[i,cv2.CC_STAT_AREA]>=3:keep|=labels==i
sprite=Image.fromarray(np.dstack([raw,(keep*255).astype('uint8')]),'RGBA');sprite=sprite.crop(sprite.getbbox());sprite=ImageOps.mirror(sprite);sprite.save(R/'boss-idle-extracted-reference.png')
# Preview only: reuse Batch B character idle frames, actual runtime cells.
for name in ['hero','diep']:
 atlas=Image.open(C/f'{name}-b.png').convert('RGBA');j=json.loads((C/f'{name}-b.json').read_text());f=j['frames']['idle']['frame'];cell=atlas.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']));cell.save(C/f'{name}-idle.png')
for scale in [1,3]:
 scene=Image.open(A/f'arena-{scale}x.png').convert('RGBA');ground=214*scale
 # Native character visual scale, not hand-designed camera or gameplay changes.
 for name,x,foot in [('hero',117,72),('diep',73,76)]:
  cell=Image.open(C/f'{name}-idle.png');cell=cell.resize((cell.width*scale,cell.height*scale),Image.Resampling.NEAREST);scene.alpha_composite(cell,(round(x*scale-cell.width/2),ground-(foot+1)*scale))
 # Static extracted pose for composition, not proposed runtime texture. Boss appears left-facing toward hero.
 b=sprite.resize((round(sprite.width*192/sprite.height*scale),192*scale),Image.Resampling.NEAREST);scene.alpha_composite(b,(round(345*scale-b.width/2),ground-b.height))
 scene.convert('RGB').save(R/f'boss-mockup-{scale}x-rejected.png')
# Exact screen-space split for the locked arena (not a parallax decomposition).
for scale in (1,2,3,4):
 im=Image.open(A/f'arena-{scale}x.png').convert('RGBA'); w,h=im.size; y=214*scale
 upper=Image.new('RGBA',(w,h)); upper.paste(im.crop((0,0,w,y)),(0,0))
 ground=Image.new('RGBA',(w,h)); ground.paste(im.crop((0,y,w,h)),(0,y))
 upper.save(A/f'back-{scale}x.png'); ground.save(A/f'ground-{scale}x.png')
 assert Image.alpha_composite(upper,ground).tobytes()==im.tobytes()
 # Character-only preview: no low resolution boss crop in runtime review.
 if scale in (1,3):
  scene=im.copy()
  for name,x,foot in [('hero',172,72),('diep',119,76)]:
   cell=Image.open(C/f'{name}-idle.png');cell=cell.resize((cell.width*scale,cell.height*scale),Image.Resampling.NEAREST);scene.alpha_composite(cell,(round(x*scale-cell.width/2),y-(foot+1)*scale))
  scene.convert('RGB').save(ROOT/f'character-preview-{scale}x.png')
