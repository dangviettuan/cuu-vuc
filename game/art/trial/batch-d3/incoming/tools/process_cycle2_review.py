#!/usr/bin/env python3
"""Deterministically refine transparent mask margins and assemble isolated D3 C2 review evidence."""
import hashlib, json, shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[6]
D3=ROOT/'game/art/trial/batch-d3'; D2=ROOT/'game/art/trial/batch-d2/pack/frames'
IN=D3/'incoming'; REV=IN/'evidence/cycle2-review'; FR=REV/'frames'; MASKS=REV/'masks'; BEFORE=REV/'before'; PRE=REV/'previews'
for p in (FR,MASKS,BEFORE,PRE): p.mkdir(parents=True,exist_ok=True)
KEYS=['mg_idle0','mg_idle1','mg_walk0','mg_walk1','mg_walk2','mg_walk3','mg_low','mg_sweep','mg_rear','mg_stomp','mg_charge','mg_bleed','mg_bow','mg_hurt','mg_stun','mg_down']
MAP={'mg_low':'mg_low_antler_candidate.png','mg_bow':'mg_bow_antler_candidate.png','mg_down':'mg_down_antler_candidate.png'}
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(p): return np.array(Image.open(p).convert('RGBA'))
def binary(a):
 a=a.copy(); a[...,3]=np.where(a[...,3]>=128,255,0); a[a[...,3]==0,:3]=0; return a
def flat(a,bg=(70,96,88)):
 o=np.full(a.shape[:2]+(3,),bg,np.uint8); m=a[...,3]>0;o[m]=a[m,:3];return o
# Retain exact old composite/mask evidence; don't rewrite source files.
for k in ('mg_low','mg_bow','mg_down'):
 shutil.copy2(D3/'frames'/f'{k}.png',BEFORE/f'{k}.composite.original.png')
 shutil.copy2(IN/'masks'/f'{k}.mask.png',BEFORE/f'{k}.mask.original.png')
# Re-register full raw antler candidate rasters; refine masks only on generated opaque pixels
# that extend at most 8 px beyond the old region and fall on transparent D2 pixels.
mask_rows={}; stats={}
for k,srcname in MAP.items():
 src=IN/'antler-repaint/inputs'/srcname; d2=rgba(D2/f'{k}.png'); old=rgba(IN/'masks'/f'{k}.mask.png')[...,3]>0
 raw=rgba(src)
 # Raw source is already transparent RGBA. Nearest-neighbour is the documented uniform registration.
 small=np.array(Image.fromarray(raw).resize((400,270),Image.Resampling.NEAREST).convert('RGBA'))
 small=binary(small)
 # Match alpha outside the old editable region by whole-pixel translation, deterministic tie order.
 best=None
 for dy in range(-24,25):
  for dx in range(-24,25):
   moved=np.zeros_like(small); y0=max(0,dy);y1=min(270,270+dy);x0=max(0,dx);x1=min(400,400+dx)
   if y1>y0 and x1>x0:moved[y0:y1,x0:x1]=small[y0-dy:y1-dy,x0-dx:x1-dx]
   mismatch=int((((moved[...,3]>0)^(d2[...,3]>0))&~old).sum())
   item=(mismatch,dy,dx,moved)
   if best is None or item[:3]<best[:3]:best=item
 _,dy,dx,registered=best
 # Candidate-informed mask expansion: candidate alpha, outside old mask, <=8 px from mask, D2 transparent.
 # A 17x17 max-filter is implemented by shifts to avoid scipy and preserve deterministic behavior.
 near=np.zeros_like(old)
 for oy in range(-8,9):
  for ox in range(-8,9):
   sy0=max(0,-oy);sy1=min(270,270-oy);sx0=max(0,-ox);sx1=min(400,400-ox)
   dy0=sy0+oy;dy1=sy1+oy;dx0=sx0+ox;dx1=sx1+ox
   near[dy0:dy1,dx0:dx1] |= old[sy0:sy1,sx0:sx1]
 ext=(registered[...,3]>0)&~old&near&(d2[...,3]==0)
 refined=old|ext
 mask_rgba=np.zeros((270,400,4),np.uint8);mask_rgba[refined]=[255,255,255,255]
 Image.fromarray(mask_rgba).save(MASKS/f'{k}.mask.refined.png')
 # Edit D2 only in old mask, plus new pixels on transparent D2 pixels.
 out=d2.copy(); edit=old|ext; out[edit]=registered[edit];out=binary(out)
 Image.fromarray(out).save(FR/f'{k}.png')
 # Hard preservation gate: every old D2 pixel outside original mask remains byte-identical.
 outside=~old
 opaque_outside=outside&(d2[...,3]>0)
 assert np.array_equal(out[opaque_outside],d2[opaque_outside]),f'{k}: original opaque D2 pixels outside mask changed'
 # Evidence: D2 / registered raw / refined composite and mask extension overlay.
 strip=Image.new('RGB',(1200,300),(45,50,48));
 for i,a in enumerate((d2,registered,out)):
  im=Image.fromarray(flat(a)).resize((400,270),Image.Resampling.NEAREST)
  strip.paste(im,(i*400,20))
 dr=ImageDraw.Draw(strip);dr.text((5,3),f'{k}: D2 / registered candidate / refined composite',fill='white')
 strip.save(PRE/f'{k}.mask-refinement.png')
 stats[k]={'source_sha256':sha(src),'old_mask_sha256':sha(IN/'masks'/f'{k}.mask.png'),'refined_mask_sha256':sha(MASKS/f'{k}.mask.refined.png'),'old_mask_pixels':int(old.sum()),'extension_pixels_added':int(ext.sum()),'new_mask_pixels':int(refined.sum()),'registration_dxdy':[dx,dy],'outside_original_mask_changed_pixels':int((np.any(out!=d2,axis=2)&~old).sum()),'outside_original_mask_opaque_d2_pixels_changed':int((np.any(out!=d2,axis=2)&opaque_outside).sum()),'binary_alpha':sorted(int(x) for x in np.unique(out[...,3]))}
# Normalize newly supplied stomp: crop only transparent bounds, uniform scale to D2 stomp silhouette height,
# nearest whole-pixel placement; no geometry is invented. Preserve source and record checks.
src=IN/'inputs/mg_stomp_candidate.png'; raw=rgba(src); a=raw[...,3]>=128; ys,xs=np.where(a); bbox=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
crop=raw[bbox[1]:bbox[3],bbox[0]:bbox[2]]
d2st=rgba(D2/'mg_stomp.png'); yy,xx=np.where(d2st[...,3]>0); target_h=175  # top row 95 target for the head-down stomp pose
w=max(1,round(crop.shape[1]*target_h/crop.shape[0])); art=np.array(Image.fromarray(crop).resize((w,target_h),Image.Resampling.LANCZOS));art=binary(art)
# Align bottom contact row; place frontmost hoof near pack x=105 (right-facing texture x=294).
# Source faces left; x maps from cropped source proportions without mirroring.
solid=art[...,3]>0; rowx=np.where(solid[-1])[0]
x0=109-int(rowx.min()) if len(rowx) else 80; y0=269-(target_h-1)
canvas=np.zeros((270,400,4),np.uint8); xa=max(0,x0);xb=min(400,x0+w);ya=max(0,y0);yb=min(270,y0+target_h)
canvas[ya:yb,xa:xb]=art[ya-y0:yb-y0,xa-x0:xb-x0];canvas=binary(canvas)
# Remove isolated matte noise under the established D3 4-connected <4 px rule.
sys.path.insert(0,str(D3/'tools')); import d3lib
canvas,stomp_islands_removed=d3lib.remove_islands(canvas,4)
# Palette-only cleanup for saturated red pixels introduced by the hosted matte.
def is_red(rgb):
 v=rgb.astype(np.float32)/255; mx=v.max(2);mn=v.min(2);sat=(mx-mn)/np.maximum(mx,1e-6);r,g,b=v[:,:,0],v[:,:,1],v[:,:,2];delta=mx-mn;h=np.zeros_like(mx);nz=delta>1e-6;q=nz&(mx==r);h[q]=(60*((g-b)[q]/delta[q]))%360;q=nz&(mx==g)&~(mx==r);h[q]=(60*((b-r)[q]/delta[q])+120);q=nz&~(mx==r)&~(mx==g);h[q]=(60*((r-g)[q]/delta[q])+240);return (sat>=.55)&((h>=345)|(h<=15))&(mx*255>60)
red_fixed=0
for _ in range(32):
 fg=canvas[...,3]>0; red=fg&is_red(canvas[...,:3]);
 if not red.any(): break
 good=fg&~is_red(canvas[...,:3]); acc=np.zeros(canvas[...,:3].shape,np.uint32);cnt=np.zeros(fg.shape,np.uint8)
 for oy in (-1,0,1):
  for ox in (-1,0,1):
   if oy==ox==0:continue
   sy=slice(max(0,oy),min(270,270+oy));dy=slice(max(0,-oy),min(270,270-oy));sx=slice(max(0,ox),min(400,400+ox));dx=slice(max(0,-ox),min(400,400-ox));g=good[sy,sx];acc[dy,dx]+=canvas[sy,sx,:3]*g[...,None];cnt[dy,dx]+=g
 fix=red&(cnt>0);canvas[fix,:3]=(acc[fix]/cnt[fix,None]).astype(np.uint8);red_fixed+=int(fix.sum())
 canvas[red&(cnt==0)]=0
canvas=binary(canvas)
Image.fromarray(canvas).save(FR/'mg_stomp.png')
stomp_info={'source_sha256':sha(src),'source_bbox_xyxy':bbox,'source_size':list(Image.open(src).size),'target_height_px':target_h,'target_reason':'D3 packet head-down stomp top row >=95; uniform fit only','uniform_resized_size':[w,target_h],'resampler':'Pillow LANCZOS','translation_pack_xy':[x0,y0],'candidate_sha256':sha(FR/'mg_stomp.png'),'islands_removed_px':stomp_islands_removed,'saturated_red_repaired_px':red_fixed,'remaining_saturated_red_px':int((is_red(canvas[...,:3])&(canvas[...,3]>0)).sum()),'bounds_xyxy':[int(np.where(canvas[...,3]>0)[1].min()),int(np.where(canvas[...,3]>0)[0].min()),int(np.where(canvas[...,3]>0)[1].max()),int(np.where(canvas[...,3]>0)[0].max())]}
# Assemble latest cycle candidates and existing C2 frames. Prefer C2 frames where available, then latest experimental frames.
latest={'mg_low':'mg_low','mg_bow':'mg_bow','mg_down':'mg_down','mg_stun':'mg_stun'}
for k in KEYS:
 if k in ('mg_low','mg_bow','mg_down'): continue
 if k=='mg_stomp': continue
 if k=='mg_stun': p=IN/'antler-repaint/experimental/mg_stun.png'
 elif k=='mg_rear':
  p=IN/'evidence/normalized/rear_v2/mg_rear_candidate_v2.normalized.png'
 elif k=='mg_charge':
  p=IN/'evidence/normalized/charge/mg_charge_candidate.normalized.png'
 elif (D3/'c2/frames'/f'{k}.png').is_file(): p=D3/'c2/frames'/f'{k}.png'
 else: p=D3/'frames'/f'{k}.png'
 shutil.copy2(p,FR/f'{k}.png')
# Replace keep frames selected for visual pass with the newly refined composites.
# Ensure order exactly the 16-key contract.
assert sorted(p.stem for p in FR.glob('*.png'))==sorted(KEYS)
# Contact sheet 4x4 and requested sequences as strips and looping GIFs.
contact=Image.new('RGB',(1600,1080),(45,50,48));
for i,k in enumerate(KEYS):
 im=Image.fromarray(flat(rgba(FR/f'{k}.png'))).resize((400,270),Image.Resampling.NEAREST)
 contact.paste(im,((i%4)*400,(i//4)*270))
 ImageDraw.Draw(contact).rectangle(((i%4)*400,(i//4)*270,(i%4)*400+8*len(k)+6,(i//4)*270+15),fill='black')
 ImageDraw.Draw(contact).text(((i%4)*400+3,(i//4)*270+1),k,fill='white')
contact.save(PRE/'contact-16.png')
seqs={'rear-stomp-idle':['mg_rear','mg_stomp','mg_idle0'],'low-charge-idle':['mg_low','mg_charge','mg_idle1'],'stun-down':['mg_stun','mg_down']}
for name,seq in seqs.items():
 ims=[Image.fromarray(flat(rgba(FR/f'{k}.png'))) for k in seq]
 strip=Image.new('RGB',(400*len(seq),270),(45,50,48))
 for i,(k,im) in enumerate(zip(seq,ims)):
  strip.paste(im,(400*i,0));ImageDraw.Draw(strip).text((400*i+3,2),k,fill='white')
 strip.save(PRE/f'{name}.png')
 ims[0].save(PRE/f'{name}.gif',save_all=True,append_images=ims[1:],duration=[650,200,700][:len(seq)],loop=0,disposal=1)
# Comparison evidence for stomp source, D2 and normalized.
stomp_cmp=Image.new('RGB',(1200,300),(45,50,48))
for i,(p,label) in enumerate([(D2/'mg_stomp.png','D2 mg_stomp'),(src,'incoming source'),(FR/'mg_stomp.png','normalized candidate')]):
 im=rgba(p); flatim=Image.fromarray(flat(im)).resize((400,270),Image.Resampling.NEAREST);stomp_cmp.paste(flatim,(400*i,20));ImageDraw.Draw(stomp_cmp).text((400*i+4,3),label,fill='white')
stomp_cmp.save(PRE/'stomp-normalization.png')
# Provenance sidecars are explicit about known inputs and preserve unknown hosted-generation details.
provdir=REV/'provenance';provdir.mkdir(exist_ok=True)
source_paths={}
for k in KEYS:
 if k in MAP: source_paths[k]=IN/'antler-repaint/inputs'/MAP[k]
 elif k=='mg_stomp': source_paths[k]=src
 elif k=='mg_rear': source_paths[k]=IN/'evidence/normalized/rear_v2/mg_rear_candidate_v2.normalized.png'
 elif k=='mg_charge': source_paths[k]=IN/'evidence/normalized/charge/mg_charge_candidate.normalized.png'
 elif k=='mg_stun': source_paths[k]=IN/'antler-repaint/experimental/mg_stun.png'
 elif (D3/'c2/frames'/f'{k}.png').is_file(): source_paths[k]=D3/'c2/frames'/f'{k}.png'
 else: source_paths[k]=D3/'frames'/f'{k}.png'
 for_path=FR/f'{k}.png'
 side={'status':'isolated_review_candidate','asset':'mocgiac','key':k,'image_sha256':sha(for_path),'source':{'path':str(source_paths[k].relative_to(ROOT)),'sha256':sha(source_paths[k]),'origin':'ChatGPT hosted image generation; model revision/seed unavailable' if k in ('mg_low','mg_bow','mg_down','mg_stomp','mg_rear','mg_charge') else 'existing project trial frame or previously processed candidate'},'not_promoted':True}
 if k=='mg_stomp':
  side['source'].update({'origin':'ChatGPT hosted image generation','model_revision':None,'seed':None,'licence_status':'unknown','references':{'d2_stomp':{'path':'game/art/trial/batch-d2/pack/frames/mg_stomp.png','sha256':sha(D2/'mg_stomp.png')},'normalized_rear_v2':{'path':'game/art/trial/batch-d3/incoming/evidence/normalized/rear_v2/mg_rear_candidate_v2.normalized.png','sha256':sha(IN/'evidence/normalized/rear_v2/mg_rear_candidate_v2.normalized.png')},'c2_idle_key':{'path':'game/art/trial/batch-d3/c2/key/mg_idle0.png','sha256':sha(D3/'c2/key/mg_idle0.png')}},'normalization':stomp_info})
 (provdir/f'{k}.json').write_text(json.dumps(side,indent=2)+'\n')
report={'status':'isolated review only','keys':KEYS,'mask_refinements':stats,'stomp_normalization':stomp_info,'review_sources':{k:('refined mask composite' if k in MAP else 'latest incoming candidate' if k in ('mg_rear','mg_charge') else 'existing C2 frame' if (D3/'c2/frames'/f'{k}.png').is_file() else 'existing D3 frame') for k in KEYS},'candidate_references':{'mg_stomp':['D2 stomp','normalized Rear V2','C2 idle key'],'origin':'ChatGPT hosted image generation','model_revision':None,'seed':None,'licence_status':'unknown'},'outputs':[str(p.relative_to(ROOT)) for p in sorted(PRE.iterdir())]}
(REV/'assembly-report.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'mask_refinements':stats,'stomp':stomp_info,'contact':str((PRE/'contact-16.png').relative_to(ROOT)),'sequences':list(seqs)},indent=2))
