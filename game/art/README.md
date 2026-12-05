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

## Art trials (candidate art, not production)

Candidate art from outside the pipeline (issue #12's Batch A) is tried **in the real game behind a flag** before anything reaches the runtime manifest:

- `art/trial/batch-a/`: the handoff pack's candidates, unchanged.
- `node art/trial/build.cjs`: registers them into the generated frames' cells and writes `public/art/trial/batch-a/` with `trial.json`, the map from clip keys to candidate frames. Keys without a candidate stay generated.
- `node art/trial/audit.cjs`: the mechanical audit (bounds, feet, colours, reserved red, outlines, layer seams).
- `?art=trial` loads them (`src/core/artTrial.ts`); `?arttrial=1` opens the side-by-side review scene.
- `node art/trial/capture.cjs` writes the before/after evidence, and `node art/trial/texture-diff.cjs` checks that the default game is unchanged.

The report, with per-asset verdicts and the defect backlog, is `docs/06-art/review/batch-a/README.md`.

### Reset C: the Thanh Mộc arena plate

Issue #12's Art Reset C replaces the backdrop of **one locked arena** with a single painted plate, kept at its original detail (a proposed Art Bible exception, for owner approval):

- `art/trial/reset-c/`: the pack's README, builder, validation and the 1672×941 master, unchanged. `node art/trial/reset-c/verify.cjs` checks every copied file (here and in `public/art/trial/reset-c/`) against the pack's checksums.
- `public/art/trial/reset-c/`: the 1×–4× plates, the retained Batch B Hero and Diệp atlases, and `trial.json`.
- `?art=reset-c` draws the plate in the Mộc Giác test arena (`src/core/arenaPlate.ts`) at the render resolution (3× at zoom 3 and 4); `&arenares=N` forces a plate resolution; `&arena=wide` draws the arena-wide plate in world space instead; `&chars=b` puts the Batch B poses on their provisional keys. `?arttrial=reset-c` opens its review pages. Only whitelisted flag values count (`src/core/mode.ts`).
- `&hero=<id>` and `&diep=<id>` put a **complete** authored Hero or Diệp set on (`src/core/characterSets.ts`): every key the game shows for that character (for the hero, per weapon the set declares: the keys that weapon's kit plays, 65/65/65/66/47), or none; incomplete, mismatched or missing files leave the generated character with a console warning, and outlines are built from the installed frames. A set may use a larger cell than the generated one, declaring its `cell` and foot `anchor`: frames are placed on the generated anchor, with the sprite's size, origin and body unchanged. Ids are whitelisted in `src/core/artTrial.ts` (`c1` is reserved for the first delivery and has no files yet). The manifest a producer delivers, and `node art/trial/validate-atlas.cjs <trial.json>` (checks a set against the running build's keys: presence, declared cell size, binary alpha, feet row relative to the anchor, reserved red, duplicates), are in `art/trial/CHARACTER-SETS.md`.
- `&boss=d` adds the Batch D Mộc Giác from `public/art/trial/batch-d/` (its `trial.json` is the frame contract): all 16 `mg_*` frames or none. `node art/trial/batch-d/capture-boss.cjs` writes its evidence to `docs/06-art/review/batch-d/`.
- `node art/trial/reset-c/capture.cjs` writes the stills and recordings, `node art/trial/reset-c/bench.cjs` the frame-time and memory benchmark, and `node art/trial/trial-checks.cjs` checks storage, fallbacks, that only visuals change, and the character-set loader and validator (with flat-block test fixtures served by the script, never shipped).

The report is `docs/06-art/review/reset-c/README.md`.
