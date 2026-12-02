# Hero Kiếm Khách — candidate v0.1

Experimental artwork for issue #12. This is not a drop-in replacement for the existing character animation system.

![12-pose atlas](hero.png)

- 256×192 indexed PNG with transparency, losslessly re-encoded from the generated RGBA atlas (identical decoded pixels).
- 12 untrimmed 64×64 frames; standing idle opaque height 48 px; baseline y=56.
- `hero.json`: Phaser JSON Hash atlas. `validation.json`: local mechanical checks.
- Palette: 24 opaque colours, binary alpha. Exact Art Bible compliance is not yet verified.
- The full local ZIP also contains source image, bake script and individual sprites; only the processed atlas and metadata are included here.

## Phaser smoke integration

```js
// preload
this.load.atlas('hero-art-prototype', 'hero.png', 'hero.json');
// create
const hero = this.add.sprite(120, 214, 'hero-art-prototype', 'idle');
hero.setOrigin(0.5, 0.875);
this.anims.create({
  key:'hero-proto-run',
  frames:['run_0','run_1','run_2','run_3'].map(frame=>({key:'hero-art-prototype',frame})),
  frameRate:8, repeat:-1
});
hero.play('hero-proto-run');
```

Use nearest-neighbor filtering. Do not alter gameplay hitboxes or timings based on this sample.

## Review gate

- Verify silhouette and pose readability at native 480×270 gameplay resolution and 48 px hero height.
- Clean up costume departures from the locked concept, especially coat/trousers and the reserved red thread; registration and pivot are approximate.
- Refine run cycle (several poses are visually similar); check sword reach and distinct attack anticipation/recovery.
- Map existing animation frame names, class-specific variants, outlines and manifest contracts before integrating.
- Runtime combat and animation timing not tested.

No runtime code is changed in this commit.