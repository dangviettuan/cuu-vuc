# Batch D2: Mộc Giác candidate in the Reset C arena

Issue #12, branch `art/reset-c-arena` (draft PR #14). **This is a candidate, not production art, and nothing here is merged.** All 16 boss states run in the real game behind `&boss=d2`. Batch D stays available behind `&boss=d` for comparison, and without a flag the game is unchanged.

**Source.** `cuuvuc-art-batch-d2.zip`, SHA-256 `eb07d150cc646df4f2910ee3df01132b48077dd10112003cbd1ee27df46f5736`. The handoff comment gave no zip hash to compare against; all 26 per-file checksums in the pack pass. The files are copied unchanged, and `node game/art/trial/batch-d2/verify.cjs` checks all 26:
- the runtime atlas and the pack's own `trial.json` are in `game/public/art/trial/batch-d2/`;
- the source, the 16 frames, the review files and the README are in `game/art/trial/batch-d2/pack/`.

## How to look at it

| URL (on a local build) | What you see |
|---|---|
| `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d2&arena=wide` | The fight with D2, on the arena-wide plate (the handoff's URL) |
| the same with `boss=d` | Batch D, for comparison |
| `?arttrial=reset-c&boss=d2&page=8` | One state on the plate, with the contract's hurtbox and hitbox (S cycles states, V shows v0.9, `&state=`) |
| `?arttrial=reset-c&boss=d2&page=9` | All 16 states at quarter size |
| any fight URL, then F1 | The game's own debug overlay: the boss's hurtbox (grey) and its live attack rectangles (amber: parryable, red: not) |

## Integration

- **Install:** the same path as D. All 16 `mg_*` frames install, or the whole v0.9 boss stays. Each frame is mirrored once at load: the pack faces left, as its README says. Tested:
  - all 16 textures equal the atlas cells mirrored, pixel for pixel;
  - a missing atlas, or 15 of 16 frames, falls back to v0.9;
  - D and D2 are different art.
- **`boss` is whitelisted:** only `d` or `d2`, and only with `art=reset-c`. These are no boss trial (tested): `boss=d3`, `boss=` (empty), `boss=D2`, `boss=d2` without `art=reset-c`, and `art=trial&boss=d2`.
- **The pack's manifest is used unchanged.** Its schema already matches the loader.
- **Unchanged:** physics, the hurtbox, attack hitboxes, timings, camera, balance, stage geometry and default mode (Tests).

## Measurements

Mirrored to face right, as in the game. Cell coordinates: the hurtbox is x 107–257, y 170–270 (centre x 182); the sweep box x 197–347, y 226–270; the charge box x 237–297, y 200–270. The view shows cell rows 56–269; the HUD target is top row 65 or lower.

| Key | Height D → D2 | Above view, D → D2 | D2 top row | D2 body centroid x | D2 front x |
|---|---|---|---|---|---|
| `mg_idle0` | 243 → 191 | 29 → 0 | 79 | 187 | 322 |
| `mg_idle1` | 233 → 191 | 19 → 0 | 79 | 187 | 322 |
| `mg_walk0`–`3` | 230–242 → 181–189 | 16–28 → 0 | 81–89 | 182–191 | 321–327 |
| `mg_low` | 155 → 171 | 0 → 0 | 99 | 190 | 337 |
| `mg_sweep` | 173 → 148 | 0 → 0 | 122 | 206 | 347 (low band: 346) |
| `mg_rear` | 254 → 212 | 40 → 0 | **58** | 168 | 278 |
| `mg_stomp` | 201 → 181 | 0 → 0 | 89 | 190 | 329 |
| `mg_charge` | 185 → 141 | 0 → 0 | 129 | **157** | 296 |
| `mg_bleed` | 227 → 184 | 13 → 0 | 86 | 186 | 324 |
| `mg_bow` | 172 → 151 | 0 → 0 | 119 | 204 | 341 |
| `mg_hurt` | 229 → 194 | 15 → 0 | 76 | 198 | 308 |
| `mg_stun` | 210 → 146 | 0 → 0 | 124 | 201 | 340 |
| `mg_down` | 106 → 87 | 0 → 0 | 183 | 212 | 350 |

- **Antler stability between consecutive frames.** Overlap of the top 70 rows of the silhouette (1 = identical):
  - D: idle 0.47, walk 0.43–0.59;
  - D2: idle **0.85**, walk 0.57–0.64.
- **Walk cadence in game:** frames play in order 0→1→2→3 at about 130 ms each.
- **Hoof contacts on the baseline.** The rearmost hoof moves: x 96, 130, 95, 110 across walk0–3. In D, one rear hoof stayed planted throughout.
- **Phase-2 cue.** Bright ember-red pixels in `mg_bleed`: D 658, D2 **145**.
- **Colour:** about 19,000 colours per frame. There are no #C8323C pixels and none within 24 RGB steps.

## The 16 states

| Key | Verdict | Evidence |
|---|---|---|
| `mg_idle0`, `mg_idle1` | **Pass.** On screen (191 px), antlers stable between the two frames. When the boss stands at the left of the view, the flower crown sits under the HUD's herb counter (an overlap, not a crop) | `stills/mg_idle0.3x.png` |
| `mg_walk0`–`3` | **Pass, minor.** Real alternating hoof contacts and a readable four-beat cycle at both camera ends. Some flower and crown shimmer remains between frames (overlap 0.57–0.64) | `video/mocGiac.walk.left-end.mp4`, `.right-end.mp4` |
| `mg_low` | **Pass.** A clear tell for the sweep and the charge | `stills/tell-mg_low.3x.png` |
| `mg_sweep` | **Pass.** The lowered antlers enter the engine's sweep rectangle; the front ends at x 346 against the box's 347 | `overlay/active-mg_sweep.1x.png`, `video/mocGiac.sweep.*` |
| `mg_rear` | **Partial.** Fully on screen now (D lost 40 px). The top row is 58, 7 px short of the 65 HUD target, and under the herb counter when the boss is at the left | `stills/tell-mg_rear.3x.png` |
| `mg_stomp` | **Fail.** Still reads as a standing step: no planted forehoof impact or weight transfer, so the roots attack has no visible strike. Compare with `mg_walk0` | `overlay/active-mg_stomp.right-end.1x.png`, `compare/d-vs-d2.1x.png` |
| `mg_charge` | **Partial.** The reach is right (front x 296, inside the box's 297). But the long, low body trails behind the hurtbox: its mass is 25 px behind the hurtbox centre (157 vs 182). The 150-px hurtbox covers the front half, so hits on the hindquarters pass through. That's an art registration issue; the hurtbox is not changed | `overlay/active-mg_charge*.1x.png` |
| `mg_bleed` | **Fail, regressed from D.** The phase-2 cue is a few faint warm streaks (145 ember pixels against D's 658). It no longer reads as the veins bursting | `stills/tell-mg_bleed.3x.png`, `compare/` |
| `mg_bow` | **Pass** | `stills/mg_bow.3x.png`, `video/mocGiac.bow.mp4` |
| `mg_hurt` | **Pass** | `stills/mg_hurt.right-end.3x.png` |
| `mg_stun` | **Pass** | `stills/mg_stun.3x.png`, `video/mocGiac.stun.mp4` |
| `mg_down` | **Pass.** Collapsed, rune and flowers readable | `video/mocGiac.down.mp4`, `boxes/mg_down.png` |

**The whole set:**
1. **Antler asymmetry is weaker than D.** The flowering crown now sits forward over the head and reads well. But the charred antler is small, set behind and largely hidden by its ribbons, and its ember cracks don't show at gameplay zoom. The handoff asks for an asymmetry that "reads clearly even at gameplay zoom": D2 does this less well than D (`compare/d-vs-d2.1x.png`).
2. **HUD overlap.** When the boss stands near the view's left edge, its crown sits under the herb counter. This is a HUD layout issue as much as an art one.
3. **Pixel density.** The atlas is a 0.84 nearest-neighbour reduction of a generated sheet, so 3× is an upscale (as the pack says).
4. **Silhouette against the plate.** The pale mane and stone plates read very well. It sits naturally in the arena, at both camera ends (`stills/*right-end*`).

**D vs D2:** `compare/d-vs-d2.1x.png` shows every state side by side on the same review page.
- **Better in D2:** height and crop (every pose on screen), the sweep, the charge reach, idle antler stability, walk hoof contacts.
- **Worse in D2:** antler asymmetry and the bleed cue.
- **Neither fixed:** the stomp impact.

## Engineering defects found

1. **The wide plate ends at x 960.** After the boss falls, the arena unlocks and the camera scrolls to x 500 (the stage is 980 wide). The right 20 view px then show the v0.9 backdrop (`video/mocGiac.down.mp4`, last second). Likewise, during the approach the v0.9 backdrop shows left of x 300.
   - This is a framing requirement for the outstanding authored master: it must cover at least x 300–980, or all of 0–980.
   - The crop can't be extended: the existing master has no more pixels. The camera is unchanged.
2. **Animation lag when an attack goes active (pre-existing, not changed).** When a move enters its active window, the engine keeps showing the tell frame for 10–90 ms before switching. The logged durations of `active` with `mg_low` were 10–90 ms (sweep) and 10–80 ms (charge); with `mg_rear` (roots), 10–20 ms. That's up to 90 ms of the sweep's 240 ms active window in the wind-up pose (`overlay/active-mg_low.1x.png`). It is the same code for v0.9, D and D2. Fixing it touches combat presentation timing, so it's left for a decision.
3. **No `mg_down` in-game still.** The defeat starts the outcome scene before the still loop sees the frame. The defeat is in `video/mocGiac.down.mp4` and `boxes/mg_down.png`.
4. **Repository growth.** Each boss batch adds about 40–60 MB of evidence (PNG stills at 3×, clips). Consider Git LFS or release assets before more batches land.

## Evidence

Written by `GAME_URL=… BOSS=d2 node game/art/trial/batch-d/capture-boss.cjs`, from the real build, GPU, Kiếm Khách, on the arena-wide plate.

- `status.md` / `status.json`: per-state source, the clips' time spans, and the boss's frame-by-frame log with the camera position.
- `stills/`: in-game at 1× for every state reached, and 3× for the key ones. Names ending `.right-end` were taken with the camera at the arena's right end and the boss facing right.
- `crops/`: from each 3× still, the antlers, head, torso and rune, and legs.
- `overlay/`: in-game at 1× with the game's F1 debug overlay: the engine's real hurtbox and attack rectangles.
- `boxes/`: each state on the review page with the contract's boxes, and the 16-state sheet at 3×.
- `compare/d-vs-d2.1x.png`: D (left) and D2 (right) for all 16 states, on the same page.
- `video/`: 3× clips at both camera ends: `idle.left-end`, `walk.left-end`, `walk.right-end`, `sweep.left-end`, `sweep.right-end`, `charge.left-end`, `charge.right-end`; and `roots`, `bleed`, `stun`, `bow`, `down`.

The session plays the fight with the keyboard. Some steps are DEBUG-ASSISTED, as in `playtest/ci-smoke.cjs`; each move then runs with its own timings and hitboxes:
- each move is started once, after a free fight;
- the hero is moved to the arena's right end so the camera reaches it;
- the boss's HP is set to reach phases 2 and 3;
- a finishing hit brings the defeat;
- the hero's HP is held at 60 so the arena stays locked.

## Tests

All results are for code commit `09eeb64`. Later commits change only `docs/`. Production build, headless Chromium. Logs are in `ci/`.

**CI suites.** The suites from `.github/workflows/ci.yml` (SwiftShader, as in CI), run as the default game and with `art=reset-c&boss=d2&arena=wide` on every URL. They cover WebGL and the Canvas renderer.

| Suite | Default | `art=reset-c&boss=d2&arena=wide` |
|---|---|---|
| Smoke, Prologue kit (WebGL) | PASS | PASS |
| Smoke, Kiếm Khách (fights Mộc Giác to phase 3 and down) | PASS | PASS |
| Smoke, Ảnh Vệ | PASS | PASS |
| Smoke, Canvas renderer | PASS | PASS |
| Smoke, Canvas renderer + Kiếm Khách | n/a | PASS |
| Chapter I, all four classes | PASS ×4 | PASS ×4 |
| Class rules | PASS | PASS |
| Shell, including the art-trial storage check (the player's save and legacy flags byte-identical) | PASS | PASS |

All 21 runs pass, and every one reports no console errors.

**Trial checks.** `art/trial/trial-checks.cjs`: 45 of 45 pass (`ci/trial-checks.log`).
- **For D and D2:**
  - all 16 frames are the atlas's pixels mirrored exactly, nothing else changes, and the hurtbox is the same;
  - a missing atlas gives the whole v0.9 boss;
  - 15 of 16 frames gives none of them.
- **D and D2 differ.**
- **Unknown or misplaced `boss` values are no boss trial:** `d3`, empty, `D2`, `d2` without `art=reset-c`, and `art=trial&boss=d2`.
- **Earlier checks, still passing:** storage, plate fallbacks, flag whitelist, 3× default, arena-wide plate geometry, page normalisation.

**Texture regression.** `art/trial/texture-diff.cjs`, 5 classes each, `EXPECT=manifest` (`regression/`).

| Comparison | Result |
|---|---|
| `main` (`b4f0d9b`) against this branch, no flag | **PASS**: 0 of 739 changed, added or removed, every class |
| `art=reset-c&boss=d2` | **PASS**: exactly the 16 `mg_*` frames changed, 2 added (plate, D2 atlas) |
| `art=reset-c&boss=d2&arena=wide` | **PASS**: 16 changed, 2 added |
| `art=reset-c&boss=d2&chars=b` | **PASS**: 38 changed (62 for Kiếm Khách), 4 added |
| `art=reset-c&boss=d` (Batch D, kept) | **PASS**: 16 changed, 2 added |
| `art=reset-c` | **PASS**: 0 changed, 1 added |
| `art=trial` (Batch A) | **PASS**: as its manifest says |

**Pack integrity:** D2, 26 of 26 files match; D, 7 of 7; Reset C, 13 of 13. **Type-check and build:** pass.

Not covered by automation: whether the art reads well. That is the per-state table above, and the stills, overlays, clips and the D vs D2 sheet.
