# Cửu Vực — Hero Kiếm Khách prototype v0.1

Experimental art, not a drop-in replacement for the existing character animation system.

- `hero.png`: 256×192 RGBA atlas, 4×3 cells of 64×64.
- `hero.json`: Phaser JSON Hash atlas. Nominal standing height 48 pixels; baseline y=56. Frames are untrimmed.
- `source.png`: generated source; `build.py`: reproducible bake (Pillow and NumPy), `python build.py source.png`.
- `preview.png`: 4× nearest-neighbor contact sheet. `validation.json`: mechanical checks.
- Individual PNGs included for hand-pixel cleanup.

## Phaser smoke integration example
```js
// preload
this.load.atlas('hero-art-prototype', 'hero.png', 'hero.json');
// create
const hero = this.add.sprite(120, 214, 'hero-art-prototype', 'idle');
hero.setOrigin(0.5, 0.875);
this.anims.create({key:'hero-proto-run', frames: ['run_0','run_1','run_2','run_3'].map(frame=>({key:'hero-art-prototype',frame})),frameRate:8,repeat:-1});
hero.play('hero-proto-run');
```
Use pixelArt:true or nearest filtering in the test scene. Do not change combat hitboxes or timing on the basis of this sample.

## Validation / known gaps
All 12 frames are nonempty, fixed dimensions, binary alpha, and use a 24-color provisional palette based on concept picks (plus shading/weapon neutrals). Idle opaque bounds are 48 px high. The 12 poses are not a full production animation set. Run poses are visually similar, registration is approximate and derived from bounding boxes, sword reach varies, costume colors and proportions depart from the locked concept (especially trousers and long coat), red ribbon placement is heuristic, and exact Art Bible compliance is not verified. No runtime test or repository changes performed. Existing game frame names, per-class variants, outlines, animation timings and manifest entries still need mapping/validation. Treat this as a candidate for artist cleanup and a dedicated test scene.
