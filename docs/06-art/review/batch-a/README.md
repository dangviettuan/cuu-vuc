# Batch A art trial: audit and integration report (issue #12)

**Status: trial, not production.** The Batch A candidates run in the real game behind a URL flag, next to the art they would replace. **Nothing here is approved for the runtime manifest.** Without the flag, the game is unchanged: every texture is pixel-identical to `main`, for all five kits (see "Regression").

- **Source:** `cuuvuc-art-handoff-batch-a.zip`, 15,322,803 bytes, SHA-256 `9cea7097…20d32945`.
  - The hash matches the handoff, and all 65 per-file checksums pass.
  - The runtime candidates are copied unchanged into `game/art/trial/batch-a/` (420 KB). The reference and source boards (12 MB) are not in the repo.
- **Branch:** `art/batch-a-trial`. It includes `art/hero-prototype-v0.1` (Hero v0.1 and `HANDOFF-batch-a.md`).
- **Pack Hero vs v0.1:** the pack's Hero atlas is pixel-identical to Hero v0.1 already on that branch.

## How to look at it

| URL flags | What you see |
|---|---|
| *(none)* | The game as on `main` |
| `?art=trial&kit=kiem` | The candidates in the game: the hero (Kiếm Khách only), Diệp, Mộc Giác's idle, the impacts and the ground tiles. Every frame without a candidate stays generated |
| `?art=trial&artbg=1` | The above, plus the five experimental backdrop layers in place of the official ones |
| `?arttrial=1` | The review scene: the candidates beside the frames they replace, at native size. Hurtboxes are drawn in green, attack hitboxes in orange. ← → change the page; B cycles the light (day, night, deep forest, flat) |
| `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=trial` | Straight into the Mộc Giác fight with the trial art: the vertical slice |

Locally:

```
cd game && npm run build && npx vite preview --port 4173
open "http://localhost:4173/?arttrial=1"
```

### Rebuild the trial

From `game/`:

```
node art/trial/build.cjs      # pack → public/art/trial/batch-a/ (registration, fixes, frame map)
node art/trial/audit.cjs      # mechanical audit → this folder's audit.json
GAME_URL=http://localhost:4173/ node art/trial/capture.cjs   # before/after evidence → this folder
```

## What the trial does to the candidates

Every change is listed in `game/public/art/trial/batch-a/trial.json` → `derived`, and none of it counts as drawn art.

- **Registration.** Each candidate is placed into the generated frame's cell (ADR-0011), so its feet land on the generator's foot row and its body on the hurtbox:
  - **Hero:** 64×64 → 72×76, shifted (+4, +17);
  - **Diệp:** 96×80, shifted (0, +5);
  - **Mộc Giác:** mirrored, because the candidate faces left, then placed in the 400×270 cell at (34, 62), with its torso over the hurtbox.
  - In the review scene, every frame's feet sit on the ground line.
- **Reserved red.** Every hero frame used #C8323C as a head ribbon, with red pixels across the eyes and collar. That breaks Art Bible §3: the canon puts the thread on the **left wrist** only. The fix:
  - The streamer became the hair tail (dark hair).
  - Red inside the figure was refilled from its neighbours.
  - Two pixels of thread were redrawn on the sword wrist. The sword hand is found from the blade's hilt, so the placement is algorithmic, and an artist should check it.
- **Idle breath.** Each character has a single idle pose. A derived second frame lowers everything above the hips by 1 px, so the idle loop breathes instead of freezing.
- **Repeats (trial only, not a production mapping):**
  - one jump pose for rise, apex and fall;
  - one dodge pose for d0–d3;
  - the four run poses once per half cycle;
  - `ready` for skid, stop, takeoff and land.

### What each candidate stands in for

| Set | Mapped keys (trial) | Still generated (no candidate) |
|---|---|---|
| Hero | idle ×6 + blink, run ×8, runStart, skid, stop, takeoff, rise, apex, fall ×2, land ×2, light A (aW1–aR), dodge ×4, hurt ×2 | light B (`p_b*`), overhead / heavy / riposte (`p_o*`), air slash, charge, guard, parry, heal, death ×4, Cơ Sư and Ngự Linh poses (aim, recoil, kneel, plant) |
| Hero, other classes | none: the prologue knife, Ảnh Vệ, Ngự Linh and Cơ Sư keep their own weapons' frames | all |
| Diệp | idle ×2, run ×4, guard, thrust windup / active / recovery, sweep windup, hurt | walk ×4, sweep active, down |
| Mộc Giác | idle ×2 | walk ×4, low, sweep, rear, stomp, charge, bleed, bow, hurt, stun, down: **every combat frame** |
| VFX | impact ×3 | slash arcs (all levels), sparks, dust |
| Tiles | `ground`, `dirt` | everything else |
| Props, UI | none (review scene only, or not used) | all |
| Backdrop | five layers, only with `artbg=1` | — |

## Per-asset acceptance

Verdicts:
- **Trial OK:** usable for review in the game.
- **Needs work:** usable in the trial, but blocked for production by the defects listed.
- **Rejected for runtime:** shown in the review scene only, or behind `artbg`.

| Asset | Measured (audit.json) | Verdict |
|---|---|---|
| **Hero, 12 poses** | 48 px idle ✓; binary alpha ✓; 24 colours, 5 off the picks; no pure black ✓; edge dark-share 0.51–0.66. Reserved red on the head in all 12 frames ✗ (fixed in the trial). Light A: the body sits ~7 px behind the hurtbox, and the blade tip reaches x 64 against a hitbox reaching x 77 ✗ | **Needs work** |
| **Diệp, 12 poses** | Feet registered ✓; no red ✓; 23 colours, 4 off the picks; spear 60 px tip to ground in idle (canon ~56). Hair is a top-knot, not the canon short hair ✗; the wooden charm is not readable at 1× | **Needs work** |
| **Mộc Giác, idle** | 192 px = 4.0× hero (bottom of band L) ✓; body over the hurtbox after mirroring ✓; edge dark-share 0.25, a weak outline ✗. One frame only: in combat every move is generated, so the style flips at every action ✗ | **Concept / blocking only** |
| **Terrain, 4 tiles** | Each tile is a bordered brick, so a hard grid shows when tiled ✗. `stone` as the fill below the lane is brighter than the characters and dominates the deep forest ✗ | **Rejected for runtime** (trial only) |
| **Props, 10** | Palette fine; no outlines, so they read as background ✓. Scale ✗: the house is 35 px tall, under one hero; the gate and shrine are about one hero tall | **Rejected for runtime** (review scene) |
| **VFX slashes, 5** | 30×15 px crescents in 32 px cells. The generated arcs (54–70 px) match the hitboxes; these are half that ✗. One direction only, no rising or overhead variant ✗. Green competes with the Mạch accent (§4) | **Rejected for runtime** (review scene) |
| **VFX impacts, 6** | ≤ 16 px ✓; centred | **Trial OK** |
| **Backdrop, 5 layers** | Every layer 100% mirror-symmetric ✗. Below the ground line, 100% of the far layer's columns are one smeared colour ✗. Hard rectangular block edges ✗. The shafts layer is a single colour. The realm palette has 32 colours ✓ | **Rejected for runtime** (`artbg=1` only) |
| **UI reference** | Concept only. It shows portraits, a second health bar and other HUD the game does not have | **Not integrated** (by the handoff) |
| **Shared character palette** | Hero + Diệp use 44 unique colours; the limit is 24 ✗ | **Fails** |

## Remaining art defects

These are the backlog the trial leaves. None is done by this branch.

**P0: blocks the art vertical slice**
1. **Mộc Giác has no combat animation.** It needs:
   - walk ×4, low (antler tell), sweep, rear, stomp, charge, bleed (phase 2), bow (phase 3 beat), hurt, stun, down;
   - tells drawn as distinct anticipation shapes, separate from the active frames.

   In the trial, the boss shows the candidate only while idle (see `boss/`).
2. **Mộc Giác departs from its spec** (Ch. I §8; artFoes notes):
   - The spec calls for a moss coat over hide cracked with dark veins. The candidate's body is pale bone-white.
   - The antlers should be two living trees, one green and one bare and charred. The candidate's carry the same yellow leaves.
   - The outline is weak, and the pale body has little contrast against the day forest.
3. **Hero, missing poses:**
   - light B (rising) and the overhead (light 3, heavy, riposte);
   - air slash, charge, guard and parry (Kiếm Khách's signature defence);
   - blink, heal, death ×4;
   - a real eight-frame run (both legs), takeoff and landing.

   In the trial, combos 2 and 3 switch to generated frames mid-string.
4. **Hero light A doesn't match its hitbox.** The candidate strike reaches 13 px short of the hitbox and its body is 7 px behind the hurtbox. Either redraw the pose to the hitbox, or open a design review of the hitbox. Timing and boxes stay in `tuning.ts` until then (ADR-0011).
5. **Hero reserved red, redrawn by an artist:** the thread placement in the trial is algorithmic (two pixels at the sword wrist). Confirm it is the **left** wrist in every pose, including poses where the sword hand changes.
6. **Hero costume departures from pick B:**
   - The trousers are light beige; the pick is `#3f3a33`, dark.
   - The coat and satchel don't read at 1×.
   - The face is about 3×3 skin pixels under the hair, with no readable eye. A blink frame can't be derived; it has to be drawn (`p_blink` stands in with the idle).
7. **Shared character palette:** reduce Hero + Diệp from 44 colours to the 24-colour shared palette.

**P1**

8. **Diệp, missing poses:** walk ×4 (she walks in every story scene: the trial falls back to generated), sweep active, down. Her thrust windup is stood in by `crouch` and her guard by `ready`; both need real poses.
9. **Diệp canon:**
   - short black hair, not a top-knot;
   - the wooden charm readable at 1×;
   - the spear at ~56 px (now 60).
10. **Value separation:** the hero's dark coat and hair merge with the dark trunks in day scenes (the 1 px outline carries the silhouette). Check every pose in day, night and deep-forest light (`review/`).
11. **Slash VFX:** redraw at the hitbox arcs' size (54–70 px) with down, rising and overhead variants. Use the blade's light colour, not the Mạch green.
12. **Terrain:**
    - seamless 16 px tiles with edge and corner variants: top lip, fill, left and right ends, ledge underside;
    - a dark, low-contrast fill below the lane;
    - collision stays in the map.
13. **Backdrop:**
    - independently authored layers, not mirrored or inpainted;
    - no smeared columns below the ground line, no block edges;
    - a calmer near layer, so characters separate.

    Until then the official v0.9 layers stay.
14. **Props:**
    - redraw at game scale against the 48 px hero (buildings 2–4× his height);
    - vary them, and integrate them with the roots and platforms the issue #12 review asks for.

**P2**

15. **Class variants:** Ảnh Vệ (twin blades), Ngự Linh (staff), Cơ Sư (crossbow) and the prologue brush-knife have no candidates. The trial keeps their generated frames.
16. **Hero outline (pre-existing):** `outline.ts` draws a near-black ring (`#080a0e`) behind the hero and Diệp. Art Bible §2 asks for a coloured outline. This was already true before this branch.
17. **UI:** the HUD and dialogue reference is concept only. No new HUD element is adopted (the handoff's rule).

## Tests

These were run on this branch's production build (`npm run build`, `vite preview`), headless Chromium with SwiftShader, as in CI.

The full CI suite ran twice: once as the default game, once with `art=trial` on every URL. In the trial run, smoke-kiem and Chapter I with Kiếm Khách exercise the candidate hero; every Chapter I run exercises Diệp and Mộc Giác.

See [`tests.md`](tests.md) for both results tables.

### Regression

`art/trial/texture-diff.cjs` hashes **every texture** after boot, per kit, after the stage has built the hero for that kit's weapon.
- **Default mode:** `main` and this branch are pixel-identical for all 739 textures × 5 kits.
- **Trial mode:** it changes exactly the 31 mapped non-hero textures (Diệp, Mộc Giác's idle, impacts, ground) for every kit, plus the 37 hero frames and their outlines for Kiếm Khách only (105 in total).
- Outputs: `regression-main-vs-branch.json`, `regression-default-vs-trial.json`.

Combat timing, hitboxes, collision and balance are unchanged. `tuning.ts`, `clips.ts` and the data files are not touched, and frames change only how a key looks (ADR-0011).

## Evidence in this folder

| Folder | What |
|---|---|
| `scenes/` | The issue #12 scenes plus Diệp's training and the trail, at 1440×810 (render ×3): `*.before.png` and `*.after.png`, plus `*.after-bg.png` for three of them |
| `native/` | The same scenes at native 480×270 (×1) |
| `boss/` | Mộc Giác in combat, before and after. Stills are named `<run>.<state>.<frame>.png`: `idle.mg_idle` shows the candidate in the arena; the `tell` / `active` stills show the generated combat frames it falls back to. Also the two fight recordings, `mocGiac-fight.*.mp4` |
| `review/` | The review scene's pages in day, night and deep-forest light |
| `audit.json` | Per-frame bounds, foot rows, body centres, colours, red placement and edges; layer seams, mirror symmetry and stretch |
