# Batch D: Mộc Giác candidate in the Reset C arena

Issue #12, branch `art/reset-c-arena` (draft PR #14). **This is a candidate, not production art, and nothing here is merged.** All 16 boss states run in the real game behind an opt-in flag. Without the flag, the game and `main` are unchanged.

**Source.** `cuuvuc-art-batch-d.zip`. Its SHA-256 matches the issue (`7c0749ea…2175`), and so do all 7 per-file checksums. The copied files are unchanged: `node game/art/trial/batch-d/verify.cjs` checks them.
- The runtime atlas is in `game/public/art/trial/batch-d/`.
- The master, pose sheet, contact sheet, validation and the pack's README are in `game/art/trial/batch-d/pack/`.

## How to look at it

| URL (on a local build) | What you see |
|---|---|
| `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d` | The fight with the Batch D Mộc Giác in the Reset C arena |
| the same, plus `&arena=wide` | The same on the arena-wide plate |
| `?arttrial=reset-c&boss=d&page=8` | One state on the plate, facing the hero, with its hurtbox (green) and, on an active frame, its hitbox (orange). S cycles the states, V shows the v0.9 frame; `&state=rear` opens a given one |
| `?arttrial=reset-c&boss=d&page=9` | All 16 states at quarter size |

## Integration

- **Install.** All 16 `mg_*` keys go in together, or none do; if any frame is missing, the whole v0.9 boss stays. Tested: the delivered atlas, a missing atlas, and a 15-of-16 test atlas.
- **Facing (registration fix, documented).** The pack draws Mộc Giác facing **left**, while the game's boss frames face **right** (the game mirrors them toward the hero). Used as delivered, it would have faced away from the hero in every fight. Each frame is mirrored once at load. That is a lossless flip: a check confirms every texture equals its atlas cell mirrored, pixel for pixel. Nothing is redrawn, shifted or scaled.
- **Registration.** Checked against the unchanged hurtbox (150×100 at cell (107, 170)); no shift was needed.
  - Every frame's feet reach the baseline (row 269).
  - Mirrored, the body mass sits within about 15 px of the hurtbox centre in the standing poses. In the low poses (low, bow, sweep, down) it sits 35–70 px forward, as the head comes down.
  - The head and antlers reach about 70 px past the body front, as with v0.9.
- **Unchanged:** physics, hitboxes, timings, camera, balance, the production manifest and default mode (Tests).

## The 16 states

Every state is the candidate's art ("generated candidate" in the pack). None is v0.9, derived or repeated. Clips, stills and crops for each are listed under Evidence.

| Key | Used by | In game | Verdict |
|---|---|---|---|
| `mg_idle0` | idle | Strong silhouette; the rune and face read. Antler crown 29 px above the view | **Repaint: fit the height** |
| `mg_idle1` | idle | Antler branches differ in shape from `idle0`, so the idle loop flickers. Crown 19 px above the view | **Repaint: match idle0's antlers, fit the height** |
| `mg_walk0`–`mg_walk3` | walk | Four distinct poses, but:<br>• the rearmost hoof stays planted in all four frames (x 111–119 at the baseline), so the cycle shuffles rather than walks;<br>• the antler branches change shape every frame;<br>• crowns 16–28 px above the view | **Repaint: a true four-beat cycle, the same antlers in every frame, fit the height** |
| `mg_low` | tell for the sweep and the charge; sweep recovery | Head down, antlers forward: a clear tell. (The sweep and the charge share this tell by design of the 16-key contract, so the two attacks look the same before they start) | Pass |
| `mg_sweep` | sweep / fury, active | Reads as a forward lunge. The antlers stay at head height, above the sweep's hitbox (44 px from the ground); the forelegs and muzzle are inside it. The antler tips end about 10 px past the hitbox front | **Repaint: antlers swung low across the hitbox** |
| `mg_charge` | charge, active | A leap with one hoof down, which is fine. But the forelegs and head reach about 35 px past the charge hitbox's front, so it looks as if it hits before it does | **Repaint: pull the reach back, or confirm hitbox design (not changed here)** |
| `mg_rear` | roots, tell | The rearing pose reads, but its head and antlers are 40 px above the view (12% of the frame), under the HUD. The tell loses its most important part (`stills/tell-mg_rear.3x.png`) | **Repaint: fit the height (top ≥ row 56)** |
| `mg_stomp` | roots, active | All four hooves planted, like a stand: no visible impact for the attack that raises roots | **Repaint: a hoof striking the ground** |
| `mg_bleed` | phase 2 bleed | Ember cracks over the body and the charred antler glowing: a strong phase cue. Crown 13 px above the view | Pass (fit the height when repainting the set) |
| `mg_bow` | phase 3 recognition beat | Head lowered, crouched: reads as the beat | Pass |
| `mg_hurt` | hit | Head up, mouth open. Crown 15 px above the view | Pass (fit the height) |
| `mg_stun` | stagger / parried | Reads; fully on screen | Pass |
| `mg_down` | defeat | Collapsed, antlers on the ground; reads at 1× | Pass |

**The whole set:**
1. **Too tall for the view.** The view has 214 px above the ground line. The standing poses are up to 254 px tall, antlers included (`mg_rear` 254, `mg_idle0` 243, the walk frames 230–242), so the crowns are cut by the screen edge and covered by the HUD. The camera stays as it is. Fitting would need the art: about 205 px standing height including the antlers, or about 0.85 of the current size.
2. **Antler geometry varies between frames.** The branch shapes differ from pose to pose (the pack's README warns of this), which is visible in motion in idle and walk.
3. **Pixel density.** The atlas is a 0.85 nearest-neighbour reduction of a generated sheet, so at 3× each art pixel is 3×3 device pixels: chunkier than the plate, finer than the hero. The pack's README confirms 3× is an upscale.
4. **Colour.** About 19,000 colours per frame: full RGB, the proposed exception. No #C8323C pixels; the ribbons are a darker crimson (1 pixel in the whole atlas is within 24 RGB steps of the reserved red). The red cracks in `mg_bleed` are the art-direction exception the pack asks about.
5. **Against this plate.** The pale bark-and-stone body reads very well against the darker plate. The charred antler is dark brown over the plate's dark trunks and the treehouse roof, so it reads mostly through its ribbons. The flowering antler merges with the canopy at 1× (`stills/*.1x.png`, `crops/*.antlers.png`).

## Acceptance (Batch D handoff)

The owner decides; this is my read of the evidence.

| Criterion | Read |
|---|---|
| Matches the approved Thanh Mộc concept | **Largely.** The asymmetric antlers (flowering and charred, with ribbons), runes, moss, bark and stone are all there. Proportions and antler shapes vary between poses. |
| Strong silhouette in gameplay | **Yes in 12 of 16 states.** Not in `mg_rear` (head off screen) or `mg_stomp` (no impact); weakened in idle and walk by the clipped crowns. |
| Antler asymmetry reads at gameplay zoom | **Partly.** Clear at 3×. At 1× it is carried by the ribbons, and both antlers lose contrast against this plate. |
| No longer clashes with the painted arena | **Yes.** It sits in the scene (`stills/mg_idle0.3x.png`); the v0.9 boss did not. |
| Opt-in and non-destructive to `main` | **Pass** (Tests). |

**Return to the art owner for repaint:**
- `mg_rear`, `mg_stomp`, `mg_sweep`, `mg_charge`;
- `mg_walk0`–`3` (as a set);
- `mg_idle1`;
- the standing height of the whole set.

Nothing was redrawn here.

## Evidence

Written by `node game/art/trial/batch-d/capture-boss.cjs`, from the real build, GPU, Kiếm Khách.

- `status.md` / `status.json`: per-state source and moves, the clips' time spans, and the boss's frame-by-frame state log.
- `stills/`: in-game, at 1× (480×270) for every state reached, and 3× (1440×810) for the key ones. Names: `tell-mg_low`, `active-mg_sweep`, `mg_bow`…
- `crops/`: from each 3× still, the antlers, head, torso and rune, and legs, cut from the boss's on-screen bounds.
- `boxes/`: each of the 16 states on the plate with its hurtbox and hitbox (1×), and the 16-state sheet at 3×.
- `video/`: 3× clips of idle, walk, sweep, charge, roots (rear and stomp), bleed, stun, the phase-3 bow and down.

The session plays the fight with the keyboard. Some steps are DEBUG-ASSISTED, as in `playtest/ci-smoke.cjs`; each move then runs with its own timings and hitboxes:
- each move is started once, after a free fight;
- the boss's HP is set to reach phases 2 and 3;
- a finishing hit brings the defeat;
- the hero's HP is held at 60 so the arena stays locked.

Transitional single frames, where a started move still shows the previous walk or idle frame for one frame, are left out of the stills.

## Tests

All results are for code commit `eebe2dd`. Later commits change only `docs/` and `game/art/trial/texture-diff.cjs` (the boss expectation, below). Production build, headless Chromium. Logs are in `ci/`.

**CI suites.** The suites from `.github/workflows/ci.yml` (SwiftShader, as in CI), run as the default game and with `art=reset-c&boss=d` on every URL.

| Suite | Default | `art=reset-c&boss=d` |
|---|---|---|
| Smoke, Prologue kit (WebGL) | PASS | PASS |
| Smoke, Kiếm Khách (fights Mộc Giác to phase 3 and down) | PASS | PASS |
| Smoke, Ảnh Vệ | PASS | PASS |
| Smoke, Canvas renderer | PASS | PASS |
| Smoke, Canvas renderer + Kiếm Khách | n/a | PASS |
| Chapter I, all four classes | PASS ×4 | PASS ×4 |
| Class rules | PASS | PASS |
| Shell, including the art-trial storage check | PASS | PASS |

Every suite reports no console errors.

**Trial checks.** `art/trial/trial-checks.cjs`: 36 of 36 pass (`ci/trial-checks.log`).
- **Delivered boss art:** all 16 `mg_*` textures are the atlas's pixels, mirrored, exactly. Nothing else changes, and the hurtbox is the same.
- **Atlas missing:** the whole v0.9 boss. **15 of 16 frames:** none used.
- **Earlier checks, still passing:**
  - storage stays byte-identical in every trial mode;
  - both plate fallbacks work;
  - only visuals change, in the screen-space and arena-wide plates alike;
  - unknown or empty flag values are no trial;
  - the 3× plate by default at zoom 4;
  - page normalisation.

**Texture regression.** `art/trial/texture-diff.cjs`, 5 classes each (`regression/`). With `EXPECT=manifest` it fails on any difference from what the manifests map; with `boss=d` it now expects the 16 `mg_*` frames.

| Comparison | Result |
|---|---|
| `main` (`b4f0d9b`) against this branch, no flag | **PASS**: 0 of 739 changed, added or removed, every class |
| `art=reset-c` | **PASS**: 0 changed, 1 added (the plate) |
| `art=reset-c&boss=d` | **PASS**: exactly the 16 `mg_*` frames changed, 2 added (plate, boss atlas) |
| `art=reset-c&boss=d&chars=b` | **PASS**: 38 changed (62 for Kiếm Khách), 4 added |
| `art=reset-c&boss=d&arena=wide` | **PASS**: 16 changed, 2 added |
| `art=trial` (Batch A) | **PASS**: as its manifest says |

**Pack integrity.** Batch D: all 7 files match the pack's checksums. Reset C: all 13. **Type-check and build:** pass.

Not covered by automation: whether the art reads well. That is the per-state table above, and the stills, crops and clips.
