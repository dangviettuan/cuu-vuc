import sys; sys.path.insert(0, '/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem/tools')
from hk import *
from PIL import Image
base = load(HK + '/baseline/p_idle0.png')
assert hashlib.sha256(base.tobytes()).hexdigest() == 'c1b18d306eee6d947b71b6b693eed4bf2994fc35193cc4e74eea618ca71d8023'
print('in-base-k12', save(base_canvas(base), HK + '/inputs/in-base-p_idle0-k12.png'))
rc = Image.open(ROOT + '/docs/06-art/review/reset-c/reference/approved-direction.png').convert('RGB')
rc.crop((268, 555, 500, 752)).save(HK + '/inputs/in-rcdir-hero.png')
print('in-rcdir-hero', sha(HK + '/inputs/in-rcdir-hero.png'))
