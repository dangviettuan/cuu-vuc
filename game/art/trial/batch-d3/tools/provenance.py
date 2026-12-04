"""Write provenance/<key>.json for every final frame from selections.json, plus the measurement report.
selections.json: key -> {method, raw, job, seed, top, mask?, rigid?, notes, seeds_tried}
"""
import sys, glob, datetime
sys.path.insert(0, sys.path[0])
from compose import *

sel = json.load(open(f'{D3}/selections.json'))
inputs = json.load(open(f'{D3}/inputs/inputs.json'))
idle0 = load_rgba(f'{D3}/frames/mg_idle0.png')
os.makedirs(f'{D3}/provenance', exist_ok=True)
report = {}


def gen_record(job, raw):
    raw_abs = f'{D3}/{raw}'
    side = raw_abs.replace('.png', '.metadata.json')
    md = json.load(open(side))
    cmdline = [l[5:] for l in open(f'{D3}/raw/{job}/run.log', errors='replace') if l.startswith('cmd: ') and f"--steps {md['steps']} " in l and str(md['seed']) in l][-1]
    imgs = md.get('image_paths') or []
    ins = []
    for i, p in enumerate(imgs):
        ap = p if p.startswith('/') else f'{D3}/{p}'
        ins.append({'slot': i + 1, 'path': os.path.relpath(ap, ROOT), 'sha256': sha(ap),
                    'derived_by': inputs.get(ap, {}).get('op')})
    return {'model': 'black-forest-labs/FLUX.2-klein-4B (Apache-2.0), revision e7b7dc27',
            'runner': 'mflux ' + md.get('mflux_version', '?') + ' (mflux-generate-flux2-edit)', 'quantize': md.get('quantize'),
            'command': cmdline.strip(), 'conf_sidecar': [os.path.relpath(side, ROOT), sha(side)],
            'inputs': ins, 'prompt_file': f'game/art/trial/batch-d3/raw/{job}/prompt.txt',
            'prompt_file_sha256': sha(f'{D3}/raw/{job}/prompt.txt'),
            'negative_prompt': None, 'seed': md['seed'], 'steps': md['steps'], 'guidance': md['guidance'],
            'width': md['width'], 'height': md['height'], 'lora': 'none',
            'generation_time_seconds': md.get('generation_time_seconds'), 'created_at': md.get('created_at'),
            'raw_output': os.path.relpath(raw_abs, ROOT), 'raw_output_sha256': sha(raw_abs)}


for k in KEYS:
    s = sel[k]
    fin = f'{D3}/frames/{k}.png'
    f = load_rgba(fin)
    rec = {'asset': 'mocgiac', 'key': k, 'packet': 'docs/06-art/production/packets/d3-mocgiac.md (D3-MG r1) @ SC-1',
           'method': s['method'], 'revision': 1, 'notes': s.get('notes', ''), 'seeds_tried': s.get('seeds_tried', [])}
    if s.get('raw'):
        rec['generation'] = gen_record(s['job'], s['raw'])
    if s.get('antler_source'):
        rec['antler_source'] = s['antler_source']
    post = []
    if s.get('raw'):
        post.append({'step': 'cutout', 'tool': 'tools/d3lib.py cutout_kx', 'what': 'chroma key of the #FF00FF family (min(R,B)-G>55, |R-B|<80, max>60; covers the darker vignette), edge despill by mean of clean 8-neighbours (3 passes)'})
        post.append({'step': 'crop+downscale', 'tool': 'tools/d3lib.py downscale_top' if s.get('top') else 'downscale_nn',
                     'what': f"drop top pad rows, nearest-neighbour /3 (centre sample of each 3x3 block); canvas top = cell row {s.get('top', 0)}; binary alpha (>=128)"})
        post.append({'step': 'islands', 'what': 'detached opaque components < 4 px removed'})
    if s.get('translate'):
        post.append({'step': 'translate', 'what': f"whole-pixel translation {s['translate']}"})
    if s.get('mask'):
        post.append({'step': 'antler-mask composite', 'tool': 'tools/compose.py', 'mask_polyline_pack': s['mask'],
                     'what': 'pixels strictly above the polyline come from the generated/antler-key layer; all others are the D2 frame bytes'})
    if s.get('rigid'):
        post.append({'step': 'rigid antler transfer', 'tool': 'tools/rigid.py', 'offset': s['rigid'],
                     'what': 'antler-key layer (pixels of the key inside the idle0 mask) translated by the head offset found by registering D2 idle0 head to this D2 head; pasted inside the translated mask; outside = D2 bytes'})
    rec['post'] = post
    rec['manual_edits'] = []
    rec['visual_self_check'] = s.get('visual', '')
    rec['d2_reference'] = {'path': f'game/art/trial/batch-d2/pack/frames/{k}.png', 'sha256': sha(f'{D2F}/{k}.png')}
    d2 = load_rgba(f'{D2F}/{k}.png')
    ch = (d2 != f).any(-1)
    m = measure(f, idle0)
    m['changed_px_vs_d2'] = int(ch.sum())
    if s.get('mask_np'):
        pass
    a = f[..., 3] > 0
    ys, xs = np.nonzero(a)
    rec['final'] = {'path': os.path.relpath(fin, ROOT), 'sha256': sha(fin), 'size': [400, 270], 'colours': m['colours'],
                    'bbox_pack': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]}
    rec['measurements'] = m
    rec['date'] = '2026-12-03'
    rec['operator'] = 'cuuvuc-asset-artist (Claude, W1-1)'
    rec['rights'] = 'generated locally from project-owned references; model Apache-2.0'
    rec['review'] = 'pending (independent critic); not self-approved'
    json.dump(rec, open(f'{D3}/provenance/{k}.json', 'w'), indent=1, ensure_ascii=False)
    report[k] = m
json.dump(report, open(f'{D3}/measurements.json', 'w'), indent=1)
print('ok', len(report))
