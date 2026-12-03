# Art Reset C: Thanh Mộc arena trial

Issue #12, branch `art/reset-c-arena`. **This is a trial, not production art, and nothing here is merged.** The plate is shown only behind a URL flag, in one test arena. Without the flag the game is unchanged.

Source: `cuuvuc-art-reset-c.zip`. Its SHA-256 matches (`8cf926c1…700c`), and so do all 30 per-file checksums. The 13 files copied into the repo are unchanged; `node game/art/trial/reset-c/verify.cjs` checks them against the pack.

## How to look at it

| URL (on a local build) | What you see |
|---|---|
| `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c` | The Mộc Giác test arena drawn with the plate, the v0.9 Hero and Diệp, and the v0.9 boss as a placeholder |
| the same, plus `&chars=b` | The retained Batch B Hero and Diệp poses on their provisional keys |
| the same, plus `&arenares=1`…`4` | A chosen plate resolution (default: the render zoom, but 3× at zoom 3 and 4) |
| the same, plus `&arena=wide` | The arena-wide plate, world-aligned (see Review follow-ups) |
| the same, plus `&boss=d` | The Batch D Mộc Giác, once delivered (`docs/06-art/review/batch-d/`); until then, v0.9 |
| `?quick=1&stage=ch1-boss-mocGiac&kit=kiem` | The same arena as on `main`, for comparison |
| `?arttrial=reset-c` | Review pages: the plate alone, the plate with each cast, and the Batch B poses beside the v0.9 frames, with hurtboxes and hitboxes |

Local build: `cd game && npm run build && npx vite preview`.

The evidence in this folder:

- `stills/`: in-game screenshots: `before` (v0.9), `after` (`art=reset-c`) and `after-chars` (`chars=b`), each at 1×, 3× and 4×. Each shows one moment: the arena locking (`idle`), the boss's telegraph (`tell`) or its attack (`active`).
- `video/`: the fight recorded at 3× for each variant.
- `res/`: plate detail crops at each resolution, and the aspect comparison.
- `review/`: the review pages.
- `reference/approved-direction.png`: the approved concept from the pack, to compare against.

## What was integrated

- **The plate, in one arena only.** It appears only in the Mộc Giác test arena (`ch1-boss-mocGiac`). The story's grove (I-5) is a night scene with different geometry, so it is left alone.
  - The plate is a single screen-space image: origin (0, 0), 480×270 view pixels, behind everything.
  - It is not tiled, mirrored or cut into layers, and there is no parallax.
- **Resolution.** The game picks the plate whose scale matches the render zoom (1×–4×). Plate pixels map to whole device pixels where the zoom allows; otherwise the plate is filtered smoothly.
  - The plate keeps its original RGB colours. It is not quantized.
- **What it hides, in that arena only:** the five backdrop layers, the ground and dirt tiles, and the grass tufts. These are visuals only.
  - Colliders, camera, physics, combat timing, the boss, the shrine, herbs, leaves and light motes are unchanged. `trial-checks.cjs` compares them with and without the flag.
- **Fallback.** If the plate fails to load, the arena is drawn as v0.9. This is tested by blocking the file.
- **Characters.** By default the v0.9 Hero and Diệp stay. With `&chars=b`, the retained Batch B poses go on their provisional keys: one pose per key, from the Batch B README's mapping. No pose is repeated to fill a clip, and every other frame stays v0.9.
- **Boss.** The v0.9 Mộc Giác stays as a placeholder.
  - The boss reference board and the extracted thumbnail are not shipped.
  - The procedural Batch B rig is not integrated.
- **Rejected Batch B assets.** The environment layers, terrain tiles and the Mộc Giác rig are not integrated, as instructed.

## Proposed Art Bible exception (owner decision)

The plate breaks four current rules. I've kept it as delivered so you can judge it, but none of these exceptions is approved yet.

1. **Resolution.** The background is drawn at device resolution (3× or 4× detail), not at 480×270. The world, the characters and the UI stay at 480×270.
2. **Palette.** The 1× plate has 87,510 distinct colours; the 3× plate has 394,601. The current limit is 32 per realm.
3. **Pixel density.** Characters are drawn at 1 art pixel = 3×3 device pixels at zoom 3, while the plate has single-device-pixel detail. Side by side, the characters look chunkier than the world around them (see `review/page3.day.png`). This is the main visual question for the art direction:
   - authoring characters at a higher density would change the 48 px hero rule;
   - drawing the backdrop at 1× gives up the detail (see `res/zoom3.plate1x.crop.png` against `res/zoom3.plate3x.crop.png`).
4. **Reserved red.** The plate has no #C8323C pixels. But its banners and red foliage read as red, and 370 pixels in the 3× plate sit within 24 RGB steps of it. Does the reserved-red rule cover the hue, or only the exact value?

## Findings, per asset

| Asset | Result | Notes |
|---|---|---|
| Arena plate: integration | **Pass** | Renders in game at 1×, 2×, 3× and 4×. No console errors. Fallback works. Only visuals change (tested). |
| Arena plate: ground contact | **Pass** | Feet land on the plate's moss line at view y 214 at every zoom (stills `*.idle.png`). |
| Arena plate: locked camera | **Fail (decision needed)** | The test arena is 660 view px wide (x 300–960), and the camera follows the hero inside it (scrollX 300–480; up to 386 was measured in the recorded fights). The plate is static, so the ground and the shrine-side roots don't move with the actors when the camera pans (`video/mocGiac-fight.after.mp4`). The camera is unchanged, as required. Options: a plate authored 660 px wide for the arena (or a narrower arena), or an approved camera lock for this fight. |
| Arena plate: aspect ratio | **Defect** | The pack resamples a 1672×864 crop to 16:9: width ×0.861, height ×0.938. The art is 8.9% taller than drawn. `res/aspect-compare-left.png` shows the delivered plate beside a uniform-scale crop of the master (1536×864, 68 px trimmed each side). Not changed: it's a composition call. |
| Arena plate: 4× | **Note** | The 4× plate is upsampled from the master (×1.15 wide, ×1.25 tall), so it has no more detail than the master. 3× is the closest to the master's own resolution. |
| Arena plate: fidelity to the approved concept | **Owner review** | The roots as architecture, the light well, lanterns and stilt houses, natural vegetation and a readable lane are all there (`review/page1.day.png`). The plate is busier than v0.9 behind the fight; judge readability in the recordings. |
| v0.9 shrine, herbs, HUD and key hints | **Mismatch** | Flat greybox shapes and a large hint bar on top of a painted plate (`stills/after.3x.idle.png`). These are gameplay objects, kept as they are. |
| Hero (Batch B, retained) | **Partial** | Only 12 poses, each on one key. Idle, run and attack clips mix Batch B and v0.9 frames, so the costume flickers inside a clip. The light-attack blade still ends 11 px short of the hitbox (the Batch B README says the same; `review/page4.day.png`). Brown on a brown-green plate: weak contrast against the trunks (`stills/after-chars.3x.tell.png`). |
| Diệp (Batch B, retained) | **Partial** | 11 poses on their keys. The second idle frame, walk, sweep strike and down stay v0.9. The canon issues (top-knot, spear length) are still open. |
| Mộc Giác | **Placeholder** | The v0.9 boss is kept for gameplay. It looks clearly out of place on the painted plate. The new art is pending. |
| Batch B environment, terrain, boss rig | **Rejected** | Not integrated. |

## Performance and memory

Measured on 2026-12-03 with `game/art/trial/reset-c/bench.cjs` on code commit `acabd4a`. Each configuration runs in a fresh headless Chromium on an Apple M5 Pro GPU (Metal). It loads the Mộc Giác test arena, walks in, and runs the same scripted 15-second fight (`seed=7`). Raw results: `bench.gpu.json`, `bench.gpu-uncapped.json`, `bench.swiftshader.json`.

| Render zoom | Plate | 60 Hz: frames over 20 ms | Uncapped frame time p50 / p95 / p99 (ms) | Decoded textures (MB) | Plate (MB) | Browser memory, all processes (MB) | Load to stage (ms) |
|---|---|---|---|---|---|---|---|
| 1 | none (v0.9) | 0 of 900 | 0.8 / 1.1 / 1.3 | 27.7 | – | 409.5 | 774 |
| 1 | 1x | 0 of 897 | 0.4 / 0.7 / 1 | 28.2 | 0.5 | 403.3 | 717 |
| 1 | 4x | 0 of 925 | 0.4 / 0.8 / 1.2 | 35.6 | 7.9 | 388.4 | 755 |
| 2 | none (v0.9) | 0 of 921 | 0.8 / 3.1 / 3.8 | 28.1 | – | 403.2 | 739 |
| 2 | 2x | 0 of 919 | 0.4 / 0.7 / 1.1 | 30 | 2 | 387 | 794 |
| 3 | none (v0.9) | 0 of 913 | 0.9 / 1.9 / 3.2 | 28.7 | – | 377.4 | 711 |
| 3 | 3x | 0 of 898 | 0.4 / 1.5 / 4 | 33.1 | 4.4 | 404.6 | 749 |
| 3 | 4x | 0 of 915 | 0.6 / 1.5 / 4 | 36.6 | 7.9 | 396.1 | 775 |
| 4 | none (v0.9) | 0 of 926 | 1.1 / 2.3 / 2.9 | 29.5 | – | 402.9 | 742 |
| 4 | 3x | 0 of 899 | 0.2 / 1.7 / 3.6 | 33.6 | 4.4 | 404.3 | 709 |
| 4 | 4x | 0 of 920 | 0.6 / 1.6 / 3.5 | 37.4 | 7.9 | 403.3 | 872 |

Software rendering (SwiftShader, as in CI), 60 Hz:

| Render zoom | Plate | Frames over 20 ms | p95 (ms) |
|---|---|---|---|
| 1 | none (v0.9) | 3 of 901 | 16.8 |
| 1 | 1x | 4 of 918 | 16.8 |
| 3 | none (v0.9) | 142 of 754 | 33.4 |
| 3 | 3x | 14 of 908 | 16.8 |

- **Frame rate.** At 60 Hz every configuration holds 16.7 ms frames on the GPU, with no frame over 20 ms, plate or not.
- **Cost.** Uncapped, the plate is cheaper to draw than the v0.9 arena (p50 about 0.4 ms against 0.8–1.1 ms). It is one quad instead of five scrolling layers, the ground tiles and the tufts. Under software rendering at zoom 3 the v0.9 arena drops 142 of 754 frames, and the plate 14 of 908.
- **Memory.** The plate adds its decoded size to texture memory: 0.5 MB at 1×, 2 MB at 2×, 4.4 MB at 3× and 7.9 MB at 4×. Whole-browser memory varies by ±30 MB between runs, so no plate is measurably above that noise.
- **Download.** Only the chosen plate is fetched: 0.27 MB (1×), 1.0 MB (2×), 2.2 MB (3×) or 3.5 MB (4×). Load time to the stage stays within about 160 ms of v0.9.
- **Spikes.** Uncapped runs show 2–8 spikes of 0.5–1.2 s each, with or without the plate (`max` in the JSON). They don't appear at 60 Hz, so I put them down to the uncapped mode. They are not caused by the plate.
- **Recommendation.** At render zoom 3 and 4, use the 3× plate. At zoom 4 it is filtered up 1.33×, and it looks almost the same as the 4× plate (`res/zoom4.plate3x.crop.png` against `res/zoom4.plate4x.crop.png`). That's because the 4× plate is itself upsampled from the master. The 4× plate costs 3.5 MB more texture memory and 1.3 MB more download. Below zoom 3, use the plate that matches the zoom. The game now does this by default (review follow-up); `&arenares=4` still forces the 4× plate.

## Tests

All results are for code commit `f24aa8b`. Later commits change only `docs/` and `game/art/README.md`. Production build (`npm run build`, then `vite preview`), headless Chromium. Logs are in `ci/`.

**CI suites.** The suites from `.github/workflows/ci.yml` (SwiftShader, as in CI), run as the default game and with `art=reset-c` on every URL:

| Suite | Default | `art=reset-c` |
|---|---|---|
| Smoke, Prologue kit (WebGL) | PASS | PASS |
| Smoke, Kiếm Khách (visits the Mộc Giác arena) | PASS | PASS |
| Smoke, Ảnh Vệ | PASS | PASS |
| Smoke, Canvas renderer | PASS | PASS |
| Smoke, Canvas renderer + Kiếm Khách | n/a | PASS |
| Chapter I, all four classes | PASS ×4 | PASS ×4 |
| Class rules | PASS | PASS on rerun (see below) |
| Shell: title, name entry, pause, options, Continue | PASS | PASS, including the new check that the player's save and legacy flags are byte-identical |

- **Class rules, flaky under load.** The two modes ran in parallel, and in that run two Cơ Sư timing steps failed in the `art=reset-c` pass ("J fires a bolt that strikes the boar from 170 px", "a full-charge K is Nỏ Ba"; `ci/reset-c-classes-parallel.log`). Neither involves anything this trial changes: a boar stage, and with no `chars=b` no texture differs. Run on its own, the suite passed 3 of 3 times in each mode.
- **Console errors:** none in any suite.

**Trial checks.** `art/trial/trial-checks.cjs`: 36 of 36 pass (`ci/trial-checks.log`).
- **Storage** stays byte-identical for `?arttrial=1`, `?arttrial=reset-c`, `?art=reset-c` and `?art=trial`.
- **Fallbacks:** a missing Batch A layer falls back to the official one; a missing Reset C plate leaves the v0.9 arena.
- **The plate at zoom 1 and 3:** colliders, camera bounds, world bounds, the player's body and the ground are unchanged.
- **No plate outside its arena.**
- **Page normalisation** works.
- **Whitelist:** six unknown or empty flag values are no trial.
- **Plate resolution:** the 3× plate by default at zoom 4, and `&arenares=4` still forces the 4× plate.
- **Arena-wide plate,** at zoom 1 and 3:
  - it is in world space and covers the locked camera's whole range;
  - only the tufts over it and the foreground leaves are hidden;
  - colliders, world bounds, body and ground are unchanged.
- **Batch D boss:**
  - no art yet: v0.9;
  - a complete 16-frame test atlas: all 16 frames from it, nothing else changed, same hurtbox;
  - 15 of 16 frames: none used.

**Texture regression.** `art/trial/texture-diff.cjs`, 5 classes each (`regression-*.json`):
- `main` (`b4f0d9b`) against this branch, default mode: 0 of 739 textures changed, added or removed, for every class.
- `art=reset-c`, `&arena=wide` and `&boss=d` (no art): no texture changed; one added, the plate. Exactly as the manifest says.
- `art=reset-c&chars=b`: 22 changed (46 for Kiếm Khách), 3 added. Exactly as the manifest says.
- `art=trial` and `art=trial&artbg=1` (Batch A): exactly as the manifest says.

**Pack integrity.** All 13 copied files match the pack's checksums. **Type-check and build:** pass.

Not covered by automation: whether the art reads well. Judge that from the stills, the recordings and the review pages.

## Review follow-ups (issue #12, 2026-12-03 06:28)

| Finding | Fix |
|---|---|
| P1: unknown or empty `art` / `arttrial` values could turn on trial mode | Flags are whitelisted in one place (`src/core/mode.ts`). `?art=foo`, `?art=`, `?arttrial=`, `?arttrial=foo`, `?art=TRIAL` and `?arttrial=RESET-C` are no trial: no trial art, no review scene, the player's own save key (tested). |
| P1: the shell test's failing step was waived | The test seeds saves through the key the game reports (`window.__cuuVucSaveKey`). In an art-trial run it plants the player's save and legacy flags first, and asserts they come out byte-identical. No step is waived. |
| P2: default to the 3× plate at zoom 3 and 4 | Done. `&arenares=N` still overrides (tested at zoom 4). |
| P2: an arena-wide plate, world-aligned, no stretch | `&arena=wide`, below. |

**Arena-wide plate.** At `&arena=wide` the plate is 660×270 view px (1980×810 at 3×). It sits in world space over the whole arena (x 300–960), with its top on the camera's top line, so the ground, roots and houses move with the actors as the camera follows.
- **What changed:** it sits above the floor tiles and below every actor, and hides only the foreground leaf layer and the tufts over it.
- **What didn't:** the camera, its limits, collision and physics (tested).
- **Framing:** it covers the view at both ends of the locked camera (`wide/left-end.*.png`, `wide/right-end.*.png`; the right end was reached by moving the hero there directly, for framing only).

This plate was cut from the existing master at a uniform scale (rows 142–826, full width). It is a framing candidate, not the authored art the review asks for:
- **It loses the top of the light well.** The master has no image above its ground line beyond what the 16:9 plate used, so a 660-wide frame at the same scale must start lower.
- **The 3× plate is upsampled 1.18× from the master** (1672 px wide against 1980).
- **There is a visible seam at the arena entrance.** During the approach, before the arena locks, the v0.9 backdrop shows left of x 300 (`wide/approach.*.png`).

A proper arena-wide plate needs a master at least 1980×810 for this framing, composed for 660×270, with the light well inside it.

## PR #13 review findings

| Finding | Fix |
|---|---|
| P1: the review scene reached `loadSave(); migrateLegacy()` | The review scene now opens before the save is read. Trial runs use their own save key (`cuu-vuc-save-trial`) and never migrate legacy flags. `trial-checks.cjs` seeds a save, legacy flags and settings, opens all four trial URLs, and checks storage is byte-identical. |
| P1: no fallback for a missing trial backdrop | A Batch A layer that fails to load is reloaded from the official file. The test blocks the trial layers and compares the resulting textures with the official ones. |
| P2: `page` clamped at the lower bound only | Pages are normalised after they are built: 1.5 → 1, 100 → last, Infinity → 1, −3 → 1 (tested). |
| P2: `texture-diff` didn't enforce exact changes | `EXPECT=manifest` derives the exact set of changed, added and removed keys per kit from the trial manifest and fails on any difference. `EXPECT=report` only prints. |
| P2: tests.md named `07d9fdb`, PR head was `421d75f` | Attested: `game/` is identical between the two (only `docs/` changed). Reset C's results name the tested code commit. |

## Remaining defects and decisions

1. **Decision: the Art Bible exception** (resolution, palette, pixel density, red hue), above.
2. **Missing: an authored arena-wide plate.** The review chose the wide, world-aligned plate over a camera lock. The `&arena=wide` crop proves the framing and camera behaviour, but it loses the top of the light well, and its 3× is upsampled. It needs a new master composed for 660×270 (at least 1980×810).
3. **Defect: the aspect stretch** (8.9%) in the delivered 16:9 plate. The `&arena=wide` crop is at a uniform scale; the default screen-space plate is still the pack's stretched one.
4. **Missing: a coherent Mộc Giác set** at the plate's level of detail, every `mg_*` key together. The Batch D review path is ready for it (`docs/06-art/review/batch-d/`).
5. **Missing: complete Hero and Diệp animation sets.** With `chars=b`, clips mix two costumes.
6. **Missing: matching shrine, herbs and props** for the plate's style. The v0.9 ones stand out.
7. **HUD:** the key-hint bar covers the plate's lower edge, the root arch under the lane. This is an existing UI issue, not new.
8. **Not covered here:** authored parallax for scrolling stages, a tile kit outside this arena, and a night or deep-forest version of the plate. The night and deep washes on the review page are only approximations.
