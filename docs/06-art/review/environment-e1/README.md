# Environment E1, the tell-frame fix and a HUD prototype

Issue #12, branch `art/reset-c-arena` (draft PR #14). This round follows the D2 review on PR #14 (2026-12-03 11:06). It covers environment E1, the fix for the pre-existing tell-frame lag, and a trial-only HUD prototype. **Nothing here is production-approved or merged.** D2, D, the Reset C plates and the earlier arena-wide crop are all kept unchanged. No D3 art was supplied, so no boss frames changed.

## Environment E1 (`&arena=e1`)

**Source.** `cuuvuc-environment-e1.zip`. Its SHA-256 (`622befe27db862ee9f1a526f0f32b7ac9a3bd688f52f775e6837a2dc0d2594e6`) matches the review, and all 5 per-file checksums pass. The files are copied unchanged, and `node game/art/trial/environment-e1/verify.cjs` checks them:
- the runtime plate is in `game/public/art/trial/environment-e1/`;
- the master, the 1× preview, the manifest and the README are in `game/art/trial/environment-e1/pack/`.

**How to look at it:** `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d2&arena=e1`. Drop `&boss=d2` for the v0.9 boss. For the review page with the y 214 line over the plate: `?arttrial=reset-c&arena=e1&page=2&ground=1` (add `&pan=right` for the right end).

**Integration**
- **Placement.** World space, x 300–980 and y 90–360 (view 0–270), at scroll factor 1, above the floor tiles and below every actor.
  - Hidden over the plate: the tufts and the foreground leaf layer, as for the earlier wide plate.
  - Unchanged (tested): camera, collision, physics, stage bounds and default art.
- **Resolution.** The plate is 2040×810, the only export (3×). At render zoom 3 it maps pixel for pixel; at zoom 1 and 2 it's filtered down.
- **Flag.** `arena` is whitelisted (`wide`, `e1`) and works only with `art=reset-c`. These do nothing: `arena=E1`, `arena=e2`, and `arena=e1` without `art=reset-c` (tested).
- **Fallback.** If E1 is missing, or downloads but doesn't decode, the screen-space Reset C plate takes its place, with a warning (tested both ways).
  - A file that doesn't decode is dropped by Phaser without an error event, so Boot now also checks after the load. This was found by the corrupt-file test.

**Checks against the art**

| Check | Result | Evidence |
|---|---|---|
| **Floor alignment** | **Pass.** The game's ground line (view y 214) falls on the painted lane's back edge. Across the fight area (world x 560–960) the lane begins at y 210–215, within 4 px. Further left (x 320–560), foreground stones, the stone lantern and plants come down to y 192–205: composition, not a floor offset. Feet and hooves are planted on the grass band. No change needed | `floor/ground-line.*.3x.png`, `feet/*.png` |
| **No double floor** | **Pass.** The plate is opaque over the floor tiles; the tufts over it are hidden | `stills/left-end.*` |
| **Both camera ends** (locked, scrollX 300 and 480) | **Pass** | `stills/left-end.*`, `stills/right-end.*` |
| **Defeat** (camera at scrollX 500) | **Pass.** The view ends at x 980, the plate's edge; the D2 report's 20-px v0.9 strip is gone | `stills/defeat.*` |
| **Approach seam at x 300** | **Expected, still there.** Before the arena locks, the v0.9 backdrop and floor show left of x 300 with a hard vertical edge. The ground heights match; the styles don't. Not covered by E1, as its README says | `stills/approach.*` |
| **HUD contrast** | **Pass, with a note.** The counters (white with a dark shadow) stay readable over the bright canopy; the crown overlap is the HUD prototype's subject below | `stills/*.3x.png`, `hud/` |

**Remaining (art side):** coverage before x 300, or an authored transition there. E1 is still a flat plate: no parallax, and the 3× is not native detail (as the pack says). Full RGB remains a provisional exception.

## Tell-frame lag: fixed (presentation only)

**Cause.** `Fighter.tick()` set the frame for the current state *before* the state could change in the same tick. So the old frame stayed up until the next tick that ran:
- the tell pose into a strike's active window: one frame, or a whole hit-stop or scene freeze (10–90 ms logged in the Mộc Giác fight);
- the idle or walk frame into a tell;
- the active pose into recovery;
- the previous frame into a parry stun.

**Fix** (commit `39eceea`, on its own). `enter()` now sets the new state's frame at once. It is the frame `tick()` would set on its next run, set now. Phase durations, damage, hitboxes, invulnerability, AI, input and physics are not touched. It applies to every Fighter enemy, so it is the one intentional change to default mode in this PR.

**Test** (`game/playtest/ci-foe-frames.cjs`, added to CI). The test pauses the stage and drives Mộc Giác's `tick()` by hand, for the sweep, the charge and the roots (stomp), and a parry stun. It checks the frame after:
- `begin()`;
- every 1 ms tick through the tell;
- the tick that ends the tell;
- every tick of the active window and the tick that ends it;
- a tick repeated at the same instant;
- one large skipped-frames jump past both windows.

It also records when each phase ends and the first active hit rectangle, and compares them with another build.

| Build | Frame checks | Timings and first active hit vs `main` |
|---|---|---|
| `main` (before the fix) | **16 fail**: the lag, reproduced | (reference) |
| This branch: v0.9 frames, WebGL and Canvas | Pass | Identical |
| This branch: Batch D frames, WebGL and Canvas | Pass | Identical |
| This branch: Batch D2 frames, WebGL and Canvas | Pass | Identical |

The timings are the tell ending after 721 / 851 / 651 ms (sweep / charge / roots) and the active window after 241 / 901 / 201 ms. The first active hits are the sweep `[-183, -44, 150, 44]`, 20 damage, parryable; the charge `[-133, -70, 60, 70]`, 22 damage; and none for the roots, which strike through their spikes.

## HUD prototype (`&hud=`, trial only)

**The overlap.** The herb and antidote counters float without a panel at view y 30–44. A boss standing at the view's left puts its crown there: D2's idle crown reaches up to view y 23. The default HUD is unchanged; both options are opt-in with `art=reset-c` (tested, along with unknown `hud` values).

| Option | What it does | Read | Evidence |
|---|---|---|---|
| default | As shipped | The counters sit over the crown | `hud/default.3x.png` |
| **`hud=compact`** | The counters move to the top row, right of the class pips and the Mạch Ấn icon (x 196, on a small panel). The bar panel is 6 px shorter, and the stamina, poison and Rễ Giữ marks fit inside it. The whole HUD ends at view y 22 | The crown is fully clear. All five kits checked at 1× (Kiếm Khách pips, Ảnh Vệ pips, Ngự Linh debt bar, Cơ Sư parts, the Mạch Ấn icon): nothing collides, and the counters end at x ≈ 392 of 480. **Recommended** | `hud/compact.3x.png`, `hud/compact.*.1x.png` |
| `hud=fade` | Same layout; the bars and counters fade to 35% while the boss's drawn silhouette (its opaque bounds) reaches into them. The boss bar is drawn apart and never fades | The crown shows through, but the counters are hard to read exactly when the boss is closest. A fallback if the layout can't change | `hud/fade.3x.png` |

**Not prototyped:**
- counters as icons and digits only (shorter, but they need new icon art);
- moving them above the controls strip at the bottom (that's where the boss name and bar sit).

The controls strip itself covers the plate's lower edge, as noted in the Reset C report.

## Evidence

Stills only; no new video, as the review asked.

- `stills/`: `approach`, `left-end`, `right-end`, `defeat`, with the D2 boss at 1× and 3× and with the v0.9 boss at 1×. `capture.json` has each still's camera, plate span, and hero and boss positions.
- `feet/`: the hero's feet (left end) and the boss's hooves (right end), magnified, at 3×.
- `floor/`: the review page with the y 214 line over E1, at both ends.
- `hud/`: the default and both prototypes at 3×, and compact for all five kits at 1×.

Written by `node game/art/trial/environment-e1/capture-env.cjs` and `capture-hud.cjs`. Some steps are DEBUG-ASSISTED, for framing only:
- the hero is moved to the right end;
- a finishing hit brings the defeat;
- for the HUD shots, the boss is placed at the view's left.

## Tests

All results are for code commit `ed28099`. Later commits change only `docs/` and the capture scripts. Production build, headless Chromium. Logs are in `ci/`.

**CI suites.** The suites from `.github/workflows/ci.yml` (SwiftShader, as in CI), now with the boss-frame test, run as the default game and with `art=reset-c&boss=d2&arena=e1` on every URL.

| Suite | Default | `art=reset-c&boss=d2&arena=e1` |
|---|---|---|
| Smoke, Prologue kit (WebGL) | PASS | PASS |
| Smoke, Kiếm Khách (fights Mộc Giác to phase 3 and down) | PASS on rerun (see below) | PASS |
| Smoke, Ảnh Vệ | PASS | PASS |
| Smoke, Canvas renderer | PASS | PASS |
| Smoke, Canvas renderer + Kiếm Khách | n/a | PASS |
| Chapter I, all four classes | PASS ×4 | PASS ×4 |
| **Boss frames on state change (new)** | PASS | PASS |
| Class rules | PASS | PASS on rerun (see below) |
| Shell, including the art-trial storage check | PASS | PASS |

**Two flaky steps under load.** The two modes ran in parallel, and alongside them I ran the HUD capture on the GPU.
- In default mode, Kiếm Khách smoke failed its poison-sandbox steps: an antidote pickup during a 300 ms teleport wait read 1 instead of 2 (`ci/default-smoke-kiem-parallel.log`).
- In E1 mode, class rules failed the two Cơ Sư crossbow timing steps seen flaking under load before (`ci/e1-classes-parallel.log`).

Neither step involves a boss state change or anything this trial draws. Run alone, each suite passed 3 of 3 times (`ci/*-rerun*.log`). Every suite reports no console errors.

**Boss-frame test**, also run by hand, as described above: `main` fails 16 frame checks (the lag). This branch passes everything with v0.9, D and D2 frames, in WebGL and Canvas, with timings and first active hits identical to `main`.

**Trial checks.** `art/trial/trial-checks.cjs`: 57 of 57 pass (`ci/trial-checks.log`). New this round:
- E1 geometry and coverage (x 300–980 at scroll factor 1, covering the locked camera and the camera after the defeat);
- only visuals change with E1;
- missing and corrupt E1 fall back to the Reset C plate;
- three unknown or misplaced `arena` values;
- the HUD modes, with the default HUD unchanged for unknown or misplaced `hud` values.

**Texture regression.** `art/trial/texture-diff.cjs`, 5 classes each, `EXPECT=manifest` (`regression/`).

| Comparison | Result |
|---|---|
| `main` (`b4f0d9b`) against this branch, no flag | **PASS**: 0 of 739 changed, added or removed, every class |
| `art=reset-c&arena=e1` | **PASS**: 0 changed, 1 added (the plate) |
| `art=reset-c&boss=d2&arena=e1`, also with `hud=compact` and `hud=fade` | **PASS**: the 16 `mg_*` frames, 2 added |
| `boss=d2`, `boss=d`, `arena=wide`, `art=trial` | **PASS**: as their manifests say |

**Pack integrity:** E1 5 of 5, D2 26 of 26, D 7 of 7, Reset C 13 of 13. **Type-check and build:** pass.
