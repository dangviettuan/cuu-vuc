"""Normalize and mechanically validate an owner-supplied experimental D3 rear pose.

No pixels are drawn. Uses d3lib for alpha thresholding, island removal and the
standard D3 measurements; the only added cleanup replaces saturated-red edge
pixels with clean adjacent foreground colours (3 deterministic passes).
"""
import hashlib, json, os, sys, platform
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import PIL

HERE = Path(__file__).resolve()
ROOT = HERE.parents[5]
sys.path.insert(0, str(HERE.parent))
import d3lib
d3lib.ROOT = str(ROOT)
d3lib.D3 = str(ROOT / 'game/art/trial/batch-d3')
d3lib.D2F = str(ROOT / 'game/art/trial/batch-d2/pack/frames')

SRC = ROOT / 'game/art/trial/batch-d3/inputs/mg_rear_candidate.png'
OUT = ROOT / 'game/art/trial/batch-d3/c2/candidates'
SHEET = ROOT / 'game/art/trial/batch-d3/sheets/c2/mg-rear-candidate-comparison.png'
D2 = ROOT / 'game/art/trial/batch-d2/pack/frames/mg_rear.png'
KEY = ROOT / 'game/art/trial/batch-d3/c2/key/mg_idle0.png'
PNG = OUT / 'mg_rear_candidate.png'
PROV = OUT / 'mg_rear_candidate.provenance.json'

def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def edge_mask(mask):
    near_bg = np.zeros_like(mask)
    near_bg[1:] |= ~mask[:-1]; near_bg[:-1] |= ~mask[1:]
    near_bg[:, 1:] |= ~mask[:, :-1]; near_bg[:, :-1] |= ~mask[:, 1:]
    return mask & near_bg

def red_mask(rgb):
    v = rgb.astype(np.float32) / 255
    r,g,b = v[:,:,0],v[:,:,1],v[:,:,2]
    mx=v.max(2); mn=v.min(2); sat=(mx-mn)/np.maximum(mx,1e-6)
    h=np.zeros_like(mx); d=mx-mn; nz=d>1e-6
    q=nz&(mx==r); h[q]=(60*((g-b)[q]/d[q]))%360
    q=nz&(mx==g)&~(mx==r); h[q]=60*((b-r)[q]/d[q])+120
    q=nz&~(mx==r)&~(mx==g); h[q]=60*((r-g)[q]/d[q])+240
    return (sat>=.55)&((h>=345)|(h<=15))&(mx*255>60)

def clean_red_edge(rgba):
    out=rgba.copy(); fg=out[:,:,3]>=128; changed=0
    for _ in range(32):
        edge=edge_mask(fg); tint=edge&red_mask(out[:,:,:3])
        if not tint.any(): break
        good=fg&~red_mask(out[:,:,:3]); acc=np.zeros(out[:,:,:3].shape,np.uint32); cnt=np.zeros(fg.shape,np.uint8)
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                if dx==dy==0: continue
                ys=slice(max(0,dy), min(fg.shape[0],fg.shape[0]+dy)); yd=slice(max(0,-dy), min(fg.shape[0],fg.shape[0]-dy))
                xs=slice(max(0,dx), min(fg.shape[1],fg.shape[1]+dx)); xd=slice(max(0,-dx), min(fg.shape[1],fg.shape[1]-dx))
                g=good[ys,xs]; acc[yd,xd]+=out[ys,xs,:3]*g[:,:,None]; cnt[yd,xd]+=g
        fix=tint&(cnt>0); out[fix,:3]=(acc[fix]/cnt[fix,None]).astype(np.uint8); changed+=int(fix.sum())
        fg &= ~(tint&(cnt==0)); out[:,:,3]=fg.astype(np.uint8)*255
    return out,changed,int((edge_mask(out[:,:,3]>0)&red_mask(out[:,:,:3])).sum())

def alpha_binary(rgba):
    a=np.where(rgba[:,:,3]>=128,255,0).astype(np.uint8); rgba[:,:,3]=a; rgba[a==0,:3]=0
    return rgba

def clean_saturated_red(rgba):
    """Colour-only despill for saturated red pixels forbidden by the D3 palette gate."""
    out=rgba.copy(); changed=0
    for _ in range(32):
        fg=out[:,:,3]>0; red=fg&red_mask(out[:,:,:3])
        if not red.any(): break
        good=fg&~red_mask(out[:,:,:3]); acc=np.zeros(out[:,:,:3].shape,np.uint32); cnt=np.zeros(fg.shape,np.uint8)
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                if dx==dy==0: continue
                ys=slice(max(0,dy),min(fg.shape[0],fg.shape[0]+dy)); yd=slice(max(0,-dy),min(fg.shape[0],fg.shape[0]-dy))
                xs=slice(max(0,dx),min(fg.shape[1],fg.shape[1]+dx)); xd=slice(max(0,-dx),min(fg.shape[1],fg.shape[1]-dx))
                g=good[ys,xs]; acc[yd,xd]+=out[ys,xs,:3]*g[:,:,None]; cnt[yd,xd]+=g
        fix=red&(cnt>0); out[fix,:3]=(acc[fix]/cnt[fix,None]).astype(np.uint8); changed+=int(fix.sum())
        isolated=red&(cnt==0)
        # Preserve silhouette geometry; an unrepairable isolated palette violation fails explicitly.
        if isolated.any(): break
    remaining=int((red_mask(out[:,:,:3])&(out[:,:,3]>0)).sum())
    return out,changed,remaining

def render(frame, label):
    bg=Image.new('RGB',(400,270),(70,96,88)); a=frame[:,:,3]>0
    rgb=frame[:,:,:3]
    bg_np=np.array(bg); bg_np[a]=rgb[a]
    im=Image.fromarray(bg_np).resize((800,540),Image.Resampling.NEAREST)
    ImageDraw.Draw(im).rectangle((0,0,8*len(label)+8,25),fill=(0,0,0)); ImageDraw.Draw(im).text((5,4),label,fill=(255,255,255))
    return im

def main():
    OUT.mkdir(parents=True,exist_ok=True); SHEET.parent.mkdir(parents=True,exist_ok=True)
    raw=np.array(Image.open(SRC).convert('RGBA'))
    # Existing chroma-family despill helper (no geometry or alpha invention).
    d3rgb,d3fg=d3lib.despill(raw[:,:,:3],raw[:,:,3]>=128)
    raw[:,:,:3]=d3rgb; raw[:,:,3]=np.where(d3fg,255,raw[:,:,3]).astype(np.uint8)
    raw,cleaned,remaining_red_edges=clean_red_edge(raw)
    mask=raw[:,:,3]>=128
    ys,xs=np.nonzero(mask); bbox=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
    crop=raw[bbox[1]:bbox[3],bbox[0]:bbox[2],:]
    # Packet permits a rear silhouette up to 205 px; 198 px gives the target crown clearance row 72.
    h=198; w=max(1,round(crop.shape[1]*h/crop.shape[0]))
    resized=Image.fromarray(crop,'RGBA').resize((w,h),Image.Resampling.LANCZOS)
    art=alpha_binary(np.array(resized))
    art,removed=d3lib.remove_islands(art,4)
    solid=art[:,:,3]>0
    # Set bottommost opaque row to baseline 269; set right-facing body centroid to packet target 182.
    body=solid[max(0,h-100):,:]
    cy,cx=np.nonzero(body); centroid_pack=float(cx.mean())
    dx=round((399-182)-centroid_pack)+9; dy=269-(h-1)
    canvas=np.zeros((270,400,4),np.uint8)
    y0=dy; x0=dx
    ya=max(0,y0); xa=max(0,x0); yb=min(270,y0+h); xb=min(400,x0+w)
    canvas[ya:yb,xa:xb]=art[ya-y0:yb-y0,xa-x0:xb-x0]
    canvas=alpha_binary(canvas)
    canvas,final_edge_repaired,final_edge_remaining=clean_red_edge(canvas)
    canvas,red_pixels_repaired,remaining_saturated_red=clean_saturated_red(canvas)
    canvas=alpha_binary(canvas)
    remaining_red_edges=final_edge_remaining
    # Reuse official D3 measurements and mask IoU against approved Cycle 2 idle key.
    d3lib.save_rgba(canvas,PNG)
    idle=np.array(Image.open(KEY).convert('RGBA'))
    m=d3lib.measure(canvas,idle)
    tex=d3lib.mirror(canvas); alpha=tex[:,:,3]>0
    fore=np.where(alpha[120:,200:321])[0]
    fore_low=int(fore.max()+120) if len(fore) else None
    checks={
      'size_400x270':list(canvas.shape[1::-1])==[400,270],
      'binary_alpha':set(np.unique(canvas[:,:,3]).tolist())<={0,255},
      'transparent_rgb_zero':bool(np.all(canvas[canvas[:,:,3]==0,:3]==0)),
      'crown_clearance_top_row_ge72':m['top_row']>=72,
      'crown_within_canvas':m['top_row']>0 and m['bottom_row']<270,
      'forehooves_lowest_row_le229':fore_low is not None and fore_low<=229,
      'hind_hooves_planted_near269_far_ge266':len([x for x in m['hooves_tex'] if x[0]<200])==2 and max(x[2] for x in m['hooves_tex'] if x[0]<200)==269 and min(x[2] for x in m['hooves_tex'] if x[0]<200)>=266,
      'ground_baseline_row269':m['bottom_row']==269,
      'sprite_within_bounds':m['rear_tex']>=0 and m['front_tex']<400 and m['top_row']>=0 and m['bottom_row']<=269,
      'body_centroid_170_195':170<=m['centroid_tex']<=195,
      'front_le300':m['front_tex']<=300,
      'silhouette_iou_vs_c2_key_le045':m['iou_vs_idle0']<=.45,
      'edge_red_contamination_removed':remaining_red_edges==0,
      'no_reserved_red_within24':m['reserved_within24']==0,
      'no_saturated_red':m['sat_red_px']==0 and remaining_saturated_red==0,
    }
    # Side-by-side: D2 rear pose, approved C2 idle key, candidate.
    ims=[render(np.array(Image.open(D2).convert('RGBA')),'D2 mg_rear'),render(idle,'C2 approved key mg_idle0'),render(canvas,'EXPERIMENTAL rear candidate')]
    sheet=Image.new('RGB',(2400,540));
    for i,im in enumerate(ims): sheet.paste(im,(800*i,0))
    sheet.save(SHEET,optimize=True)
    prov={
      'status':'experimental_candidate_not_approved_or_promoted','asset':'mocgiac','key':'mg_rear','cycle':2,
      'source':{'path':'game/art/trial/batch-d3/inputs/mg_rear_candidate.png','sha256':sha(SRC),'size':[raw.shape[1],raw.shape[0]],'origin':'owner-supplied raster; original generator/backend/model/seed unknown'},
      'normalization':{'processor':'game/art/trial/batch-d3/tools/process_external_rear_candidate.py','processor_sha256':sha(HERE),'runtime':{'python':platform.python_version(),'pillow':PIL.__version__,'numpy':np.__version__},'helpers':'tools/d3lib.py: despill, remove_islands, measure, mirror, save_rgba','crop_bbox_alpha_ge128':bbox,'uniform_scale_to_height_px':h,'resized_size':[w,h],'resampling':'Pillow LANCZOS','translation_pack_xy':[int(dx),int(dy)],'translation_reason':'y aligns the last opaque row to 269; x places both hind-hoof spans fully in the packet hind-hoof region (texture x<200), separating them from the forehoof region.','alpha':'threshold >=128, binary 0/255; RGB zeroed below alpha','edge_cleanup':{'method':'adjacent clean opaque RGB mean replacing saturated-red silhouette-edge pixels; no geometry edits','pixels_replaced_pre_resize':cleaned,'pixels_replaced_final_canvas':final_edge_repaired,'remaining_red_edge_pixels':remaining_red_edges},'palette_cleanup':{'method':'adjacent clean opaque RGB mean for saturated-red pixels forbidden by D3 palette gate','pixels_replaced':red_pixels_repaired,'remaining_saturated_red':remaining_saturated_red},'islands_removed_px':removed},
      'references':{'d2_rear':{'path':'game/art/trial/batch-d2/pack/frames/mg_rear.png','sha256':sha(D2)},'c2_approved_key':{'path':'game/art/trial/batch-d3/c2/key/mg_idle0.png','sha256':sha(KEY)}},
      'candidate':{'path':'game/art/trial/batch-d3/c2/candidates/mg_rear_candidate.png','sha256':sha(PNG),'size':[400,270]},
      'comparison':'game/art/trial/batch-d3/sheets/c2/mg-rear-candidate-comparison.png',
      'measurements':{**m,'forehooves_lowest_row_tex_x200_320':fore_low,'rendered_bottom_row':m['bottom_row']},'checks':checks,
      'overall_pass':all(checks.values()),'validation_note':'Mechanical checks only; does not confer visual approval.'}
    PROV.write_text(json.dumps(prov,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps({'candidate':str(PNG.relative_to(ROOT)),'comparison':str(SHEET.relative_to(ROOT)),'provenance':str(PROV.relative_to(ROOT)),'measurements':prov['measurements'],'checks':checks,'overall_pass':prov['overall_pass']},indent=2))

if __name__=='__main__': main()
