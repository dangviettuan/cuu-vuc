# Builds provenance/runs.json (every generation run: command, inputs+SHA, prompt SHA, seed, timing, raw SHA, verdict)
# usage: provenance.py <verdicts.json>
import json, hashlib, glob, os, re, sys
EA = '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/e1-approach'
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
verd = json.load(open(sys.argv[1]))
runs = []
for job in sorted(os.listdir(f'{EA}/raw')):
    jd = f'{EA}/raw/{job}'
    if not os.path.isdir(jd): continue
    log = open(f'{jd}/run.log').read() if os.path.exists(f'{jd}/run.log') else ''
    cmds = re.findall(r'^cmd: (.*)$', log, re.M)
    el = dict(re.findall(r'^seed (\d+) rc=0 elapsed_s: (\d+)$', log, re.M))
    for png in sorted(glob.glob(f'{jd}/{job}_s*.png')):
        seed = re.search(r'_s(\d+)\.png$', png).group(1)
        meta = json.load(open(png.replace('.png', '.metadata.json')))
        cmd = next((c for c in cmds if f'--seed {seed} ' in c), None)
        ins = [{'path': f'{EA}/{p}' if not p.startswith('/') else p, 'sha256': sha(f'{EA}/{p}' if not p.startswith('/') else p)} for p in meta['image_paths']]
        runs.append({'job': job, 'seed': int(seed), 'raw': os.path.relpath(png, EA), 'raw_sha256': sha(png),
                     'sidecar': os.path.relpath(png.replace('.png', '.metadata.json'), EA),
                     'model': meta['model'] + ' (FLUX.2 [klein] 4B, Apache-2.0, snapshot rev e7b7dc27f91deacad38e78976d1f2b499d76a294)',
                     'runner': 'mflux ' + meta['mflux_version'] + ' mflux-generate-flux2-edit', 'quantize': meta['quantize'],
                     'steps': meta['steps'], 'guidance': meta['guidance'], 'width': meta['width'], 'height': meta['height'],
                     'negative_prompt': meta['negative_prompt'], 'lora': 'none',
                     'prompt_file': os.path.relpath(f'{jd}/prompt.txt', EA), 'prompt_sha256': sha(f'{jd}/prompt.txt'),
                     'inputs': ins, 'command': cmd, 'gpu_seconds': int(el.get(seed, meta.get('generation_time_seconds', 0))),
                     'created_at': meta['created_at'], 'verdict': verd.get(f'{job}_s{seed}', 'unreviewed')})
json.dump({'asset': 'thanh-moc-approach', 'packet': 'docs/06-art/production/packets/e1-approach.md (E1-APP r1, SC-1)',
           'total_gpu_seconds': sum(r['gpu_seconds'] for r in runs), 'runs': runs}, open(f'{EA}/provenance/runs.json', 'w'), indent=1)
print(len(runs), 'runs', sum(r['gpu_seconds'] for r in runs), 'gpu s')
