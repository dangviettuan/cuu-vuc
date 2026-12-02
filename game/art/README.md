# Art sources

Two ways art gets into the game (and `node art/export.cjs` exports all of it for review, to `docs/06-art/review/`):

- **Authored sprites** (ADR-0011): Aseprite files in `art/src/`, exported as atlases to `public/art/`.
- **Backdrops drawn as vector drafts, then mapped back to pixel art** (below).

## Backdrops: draft → bake → game

A backdrop is drawn first as a **vector draft**, not pixels: smooth shapes, gradients, haze, at 4× the game's resolution.
A bake step then maps it to pixel art. Composition, light and depth are worked out on the draft, where they are cheap
to change; the pixel rules are applied in one consistent pass.

1. **Draft:** `art/draft/thanhmoc.mjs` writes one SVG per parallax layer to `art/draft/out/` (git-ignored).
   - Units are game pixels: the view is 480×270 and the ground line is at y = 214 on screen.
   - Scrolling layers are 960 px wide and tile horizontally.
2. **Bake:** `node art/bake.cjs` maps each layer to pixel art in `public/art/bg/`, and writes two previews to
   `art/draft/out/`: `preview_draft.png` and `preview_pixel.png`. Each layer goes through these steps:
   - rasterise at 4×, then average each 4×4 block down to one pixel;
   - alpha: fully opaque or fully clear, ordered-dithered through soft edges;
   - colour: the nearest colour in the **layer's own band of the realm palette** (in OKLab), so far layers stay pale
     and near layers dark, whatever the draft did;
   - optional narrow dither where a gradient falls between two colours (the sky, the trunk shading);
   - cleanup: a pixel whose four neighbours agree on another colour takes theirs.
3. **Game:** layers listed under `backdrops` in `public/art/manifest.json` load as `bg:<name>`. `Stage` scrolls them
   at their parallax rates, under the time-of-day washes.

```
node art/draft/thanhmoc.mjs && node art/bake.cjs
```

### Thanh Mộc (the forest)

The layers, from back to front:

| Layer | Parallax | What it holds |
|---|---|---|
| `far` | 0.12 | The sky (the bright opening above), pale hazy trunks, the canopy closing overhead, mist |
| `shafts` | 0.2 | Light shafts, drawn at 30% over the far forest |
| `mid` | 0.4 | Great banyan trunks lit from above-left, hanging aerial roots, vines, canopy |
| `near` | 0.7 | Dark ferns, root arches and grass along the lane; one near trunk |
| `front` | 1.15 | Dark leaves hanging into the top of the frame, in front of everything |

**Borrowed from the genre** (Hollow Knight's Greenpath, Ori's forests; Owlboy and Blasphemous for pixel parallax):

- value separation by depth;
- one key light, with lit and shaded sides;
- light shafts on a layer of their own;
- a dark foreground frame.

The palette is concept pick A (`docs/06-art/concept-v0.1/picks.md`). The reserved red is never used.
