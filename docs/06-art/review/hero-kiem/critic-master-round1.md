# Critic review: Hero `kiem` `p_idle0` master, round 1

- **Task:** W1-2 step 1, the set master that every later `kiem` key (and every other kit's idle) is conditioned on.
- **Reviewer:** independent `cuuvuc-art-critic`. I did not produce or edit this asset.
- **Repo state:** branch `art/claude-production-pipeline` @ `065074d`; candidate is uncommitted in `game/art/trial/hero-kiem/`. `game/src` is unchanged (no diff against HEAD).
- **Candidate:** `game/art/trial/hero-kiem/frames/p_idle0.png`, SHA-256 `d1c7ec23…b2f191`, 128×116 RGBA, round 3 seed 31 (FLUX.2 klein 4B, 4 steps, guidance 1.0). All 101 entries of `checksums.sha256` verify.
- **Judged against:**
  - `packets/hero.md` (HERO r1) and `packets/style-card.md` (SC-1);
  - `contracts/hero.json`, with ledger decisions D-1 and D-2;
  - canon picks B and PB L1–L2, plus RC-DIR (`reset-c/reference/approved-direction.png`, for rendering and light);
  - the in-game procedural baseline `baseline/p_idle0.png`;
  - the E1-RT and Reset C wide plates, and the in-game still E1-LE.

## Verdict: **REPAINT**. Not approved as master. The round-3 recipe is rejected as well.

There are six P1 defects. The core one is that this is a near-trace of the procedural in-game frame with new fill colours, not authored art. It also loses one canon silhouette anchor (the diagonal strap) and makes the sword unreadable. It drifts from the canon palette, and it breaks two SC-1 hard rules: no saturated red off the thread, and never pure black.

Another seed from the same recipe will not fix this. Round 4 must change the inputs, the prompt and the post-process (see *Round 4: required changes*).

## Answers to the four questions

### 1. Step up in craft, or a near-trace?

**It is a near-trace.**

- **Silhouette:**
  - IoU with the baseline (shifted +28,+28) is 0.87 as placed, and **0.94 when the baseline is moved up 1 px**. That is exactly the `dy −1` the producer applied.
  - Row-by-row left and right extents match the baseline within 1 px from the hair to the boots (`silhouette-overlay.8x.png`).
- **Values are unchanged:** mean luma is 74.3 against the baseline's 73.0.
- **Gains:** a nose profile, a collar, and a 1 px tunic slit.
- **Losses:** the diagonal strap, the belt, the tunic panel, and the canon palette (the baseline is exactly the picks-B colours, 37 of them).
- **What stayed procedural:** the proportions, the single-leg stance, the scabbard diagonal, the satchel block and the flat hair cap.
- **Why it happened:** the prompts.
  - r2 and r3 told the model to make the coat "the same green as the coat in the first image". The first image is the 12× nearest-neighbour procedural frame.
  - They also asked for "large flat colour areas with only two or three shades".
  - Together, these pulled the output onto the procedural blocking.
  - Round 1's "detailed, painterly" prompt produced real structure: open lapels, a diagonal strap, sleeves with bent arms, and a hilt with a guard. Those seeds were rejected only because the coat came out grey (saturation 0.07–0.08). See `lineup-baseline-r1s12-r1s13-r2s21-chosen.8x.png` and `sheets/candidates-r1.png`.
- **At 1×:** it reads as a figure, mostly because of the runtime `_ol` ring. It does not read as *this* hero. The strap and sword are lost, and the brightest mass is the shins.
- **Fitness as master:** not good enough to condition about 65 sword keys. Every flaw below would propagate.

### 2. Identity against the approved design

| Item | Canon (picks B, PB L1–L2, `hero.md` §1) | Candidate | Result |
|---|---|---|---|
| Build, height | lean, 48 ±1 | 49 rows (52–100), same proportions as the baseline | pass (metric) |
| Head and face | open face, slightly tired eyes, dark hair loosely tied, stray strands, short tail | Hair is a flat rectangular cap (rows 52–55) with no strands and no rim. The eye pixel (67,57) sits on the hairline, so there is no forehead. Dark chin pixels (68,60–61) read as stubble. The skin is blown out | **fail** |
| Coat | knee-length **grey-green** `#4b5f45` (h106 s0.27), open over the tunic | Mean `#4a6a34`, h97 **s0.50**: grass or olive green. One flat value from shoulder to hem. The "open" read is a 1 px slit | **fail** |
| Tunic and belt | `#8a6a45`, belt `#4a3424` | 1 px stripe `#bd8e57` (ΔRGB 65); **no belt** | fail |
| Strap | **diagonal**, near shoulder to far hip, a silhouette anchor (PB L1) | Vertical dark-maroon line on the coat's front edge (x 65–67, y 63–73), `#481507` s0.90. It does not reach the satchel | **fail**: a regression; the baseline shows the diagonal |
| Satchel | `#7a5534` at the back hip | Present, but `#4d2a12` (ΔRGB 71) and so dark that it merges with the `_ol` ring at 1× | weak |
| Thread | `#C8323C` loop on the left wrist, ≥2 px | 3×1 px exact `#C8323C` at row 77, *across the middle of the hand* (the hand spans rows 75–79), not at a wrist above it. A red dash is visible at 1× | pass on the metric, weak as a loop |
| Sword, stowed | grip forward and up, crossguard 5 px, scabbard back and down to the knee | **No grip, no guard.** A 2 px red-brown stick runs from the hand (62,80) to (54,90). It reads as a stick; nothing tells you it is the `kiem` kit | **fail** |
| Trousers, wraps, boots | `#3f3a33`, `#a99a78`, `#3a2a20` | Trousers `#2d2b37` (blue-violet); wraps `#d8ccac` (ΔRGB 86), which read as white socks and are the brightest value on the body; boots ok. A single 6 px leg column under a 16 px coat | **fail** (wraps) |

**Palette:** 6 of the 9 canon colours drift by ΔRGB 56 or more (`palette-drift.png`). SC-1 §5 allows one lighter and one darker step, and says hues must not drift. The producer's own note (coat saturation about 0.50 against 0.27) is confirmed. It is the same "doesn't read `#4b5f45`" failure as Batch B, overshot in the other direction.

### 3. Readability on E1 and Reset C

- **Method:**
  - sole at view y 214;
  - runtime `_ol` ring (RGBA 8,10,14,235, 4-neighbour) under the frame;
  - E1-RT box-filtered to 1×; Reset C `arena-wide-{1,3}x`;
  - figures at view x 40/120/240/360/440, both facings, camera at both ends.
- **Visual result:**
  - The silhouette reads at 1× everywhere, because of the dark ring.
  - Inside it, the candidate shows a mid-green column with a pale face and a white shin band.
  - The strap and sword do not read.
  - **Against moss and roots (E1 x 120, facing left), the green coat dissolves into the foliage** and the dark satchel merges into the roots (`e1-cam0-vx120-facingL.3x…png`).
  - On Reset C's teal, the more saturated green separates slightly better than the baseline (`resetc-cam0.1x-shown-2x…png`). That is the only place the hue drift helps, and canon does not allow it.
- **Packet §5 metric** (figure mean luma against local background, box ±6/−4 px):

  | Position | Candidate Δ | Baseline Δ |
  |---|---|---|
  | E1 cam 0, x 40 (spawn, the E1-LE spot) | 17.6 | 19.0 |
  | E1 cam 0, x 120 (roots) | 0.2 / −2.0 | 3.9 / 1.8 |
  | E1 cam 200 | 25–59 | — |
  | Reset C cam 0, x 36 | −24 | −25 |
  | Reset C cam 0, x 120 | −5 | −1 |
  | Reset C cam 180, x 36 | 5 | 8 |
  | Reset C cam 180, x 444 | −6 | −5 |

  **It fails the ≥30 rule at both E1-LE and Reset C, and is 1–4 points worse than the baseline at most spots.** See also P2-2: a single mean-luma figure cannot pass against backgrounds that range from 50 to 135.
- **Packet §5 value structure is not delivered:**
  - no lit top planes;
  - no 1 px warm rim anywhere (hair, shoulders and upper coat all lack it);
  - no coat shadow ramp or inner face of the hem;
  - the darkest masses are the outline and scabbard, not hair, trousers and boots.

### 4. Post-process quality

- **Block-mode (dominant colour) ÷12 instead of nearest-neighbour:** a sound, deterministic deviation. The producer's compare sheet shows NN centre sampling speckling the hand and face. I accept the technique.
- **Thread map:** correct. Exactly 3 px are `#C8323C`, and no other pixel is within 24 of it.
- **Outline map:** incomplete.
  - It only touched silhouette-edge pixels with max channel <24.
  - **41 interior near-black pixels remain**, including pure `#000000` at (68,78) and `#020301` at (67,84) and (68,89). That breaks SC-1 §3, "never pure black".
  - Around the hair, 0.42 × near-black still gives `#0c0c0f`, which is effectively black.
  - The edge treatment is inconsistent:
    - the face front (68–69, 57–61) and both sides of the leg wraps (60/65, 93–96) have **no coloured edge** (14 light edge pixels);
    - the back edge of the coat and hair is near-black.
- **Clusters:**
  - 421 colours on 531 pixels, 354 of them used once; 13 pixels differ from all four neighbours by more than 60 RGB (`candidate-grid.20x.png`).
  - Full RGB is allowed under E-1, so this is P2 on its own.
  - The visible problem is the opposite: a few big **unshaded slabs** (coat, skin, wraps) with soft speckle at their borders, not deliberate ramps.
- **No hand cleanup:** `manual_edits: []`. SC-1 §9 steps 2 and 4 expect a cleanup and repair pass. "No pixel drawn" is not a virtue for a master. The 1× landmarks (hilt, strap, wrist, eye) are exactly what automated reduction cannot place.

## Category scores (0–5; the gate is ≥4 in every applicable category)

| Category | Score | Evidence and reason |
|---|---|---|
| Composition and craft | **2** | Flat slabs, no light design, hair helmet, arm missing, sword unresolved, interior blacks. Not a step above the procedural frame (`baseline-vs-candidate.12x.png`, `candidate-grid.20x.png`) |
| Reference and style consistency | **2** | Palette drift on 6 of 9 canon colours, saturated coat; none of SC-1 §2 (top light, rim). Far from RC-DIR's rendering (`palette-drift.png`, `lineup…png`) |
| Anatomy, material and world logic | **2** | No sleeve, so the hand is pasted on the coat; thread across the hand; strap does not reach the satchel; sword without hilt; one 6 px leg under the coat; eye on the hairline |
| Silhouette, value, readability | **2** | Silhouette reads at 1× only through `_ol`; identity anchors (strap, sword) unreadable; coat merges with moss; shins are the brightest mass; §5 metric fails (E1-LE 17.6) |
| Motion, weight, contact | N/A | Single still. Note: the flat, unshaded hem gives the idle loop no secondary-motion mass to settle |
| Gameplay registration | **4** | 128×116 cell, anchor (64,100), sole row 100 at cols 61–66, feet centre 64.0, body box (59,56,10,44) coverage 0.91, ≥1 px margin, height 49 (48 ±1). Consistent with D-2 |

## Defects, ranked

### P1 (each blocks approval)

1. **Procedural near-trace, no authored craft.**
   - Silhouette IoU 0.94 with the baseline; same mean luma.
   - The coat (rows 62–89) is one value, about `#517439`, with only a darker back-edge column.
   - No top-lit planes and no rim pixel anywhere (hero.md §1 Light, SC-1 §2). It reads as "procedural-looking".
2. **Identity anchors lost.**
   - (a) The strap is vertical at x 65–67, y 63–73, not diagonal, and does not connect to the satchel at (55–58, 70–77). PB L1 lists the strap as one of the three anchors that never change. The baseline draws it correctly, so this is a regression.
   - (b) The sheathed sword has no grip or crossguard. The scabbard (62,80)→(54,90) reads as a stick, so the `kiem` idle cannot be told apart from the other kits' idles, which differ only in the stowed weapon.
   - (c) The belt is missing.
3. **Canon palette drift** (SC-1 §5, `hero.md` §6 Batch B lesson):
   - coat s0.50/h97 against s0.27/h106;
   - tunic `#bd8e57`;
   - wraps `#d8ccac`;
   - skin `#fdc694`;
   - satchel `#4d2a12`;
   - strap `#481507`;
   - trousers `#2d2b37`.
4. **Saturated red off the thread** (SC-1 §4 interim rule: hue 345°–15°, saturation ≥0.55, thread only). Seven pixels:
   - the ear at (61,59), (62,59), (61,60), (62,60), salmon-red `#aa5a45`/`#bc624c`, which shows as a red spot at the back of the head, the ribbon's place;
   - the strap at (65,64), (65,65), (66,70).

   The producer measured `sat_red_px: 10` but did not flag it. This is a mechanical gate.
5. **Anatomy and face:**
   - no near sleeve or upper arm: torso and arm are one slab, and the hand (62–65, 75–79) floats on the coat;
   - the thread crosses mid-hand instead of sitting at the wrist;
   - the hair is a flat-topped rectangle with no front strands;
   - the eye pixel (67,57) sits under the hair edge, so there is no forehead or brow;
   - the chin pixels (68,60) and (68,61) read as stubble;
   - legs: one 6 px column, so "both feet planted" does not read.
6. **Black and outline rule** (SC-1 §3):
   - 41 interior pixels with max channel <24, including `#000000` at (68,78);
   - no coloured edge on the face front or the wraps; near-black on the back edge.

### P2

1. Full-RGB colour noise: 421 colours, 354 singletons. Allowed under E-1, but a master should carry deliberate ramps of 3 steps per material.
2. **Packet §5 acceptance needs restating by the lead.** One fixed sprite cannot keep its mean luma ≥30 away from backgrounds of 50 to 135 luma on these plates; the baseline fails the same way. Suggest instead:
   - local value separation of the *head, shoulders and anchors*;
   - the `_ol` ring;
   - a visual check at the E1-LE spawn and the roots.
3. The thread is 3×1. Make it 2 rows at the wrist (for example 3×2 with a darker loop pixel) so it reads as a loop, not a dash.
4. Hair `#1e1e24` and trousers `#2d2b37` lean blue against the warm canon darks.
5. The provenance is complete and honest, including its scale-chain note. The SC-1 recipe text still names Qwen, while W0-0 switched the backend to FLUX.2 klein 4B, so the packet should be revised to cite the switch.

## Round 4: required changes (the recipe, not the seed)

1. **Slot 1: stop feeding the coloured procedural frame at 12× NN.** Use one of:
   - (a) the r1 seed with the best structure (`r1_s12` or `r1_s13` cut12x) as the blocking base. Inputs only; record it.
   - (b) a value-only blocking canvas: the procedural silhouette flat mid-grey, with landmark lines for the diagonal strap, the near sleeve and elbow, the hilt and guard, and two feet.
2. **Prompt:**
   - Delete "the same green as the coat in the first image" and "large flat colour areas with only two or three shades".
   - Restore round 1's "detailed, hand-painted pixel art", top light and rim text.
   - Name the anchors explicitly:
     - "sword hilt with a small crossguard just in front of the near hand, pointing forward and up";
     - "strap diagonal across the chest to the satchel";
     - "near arm in a coat sleeve, cuff at the wrist, thread at the wrist above the hand";
     - "both boots visible, slightly staggered".
3. **Deterministic canon palette map per material** (logged like the thread map). Map each material mask to a 3-step ramp built on its canon base (one lighter, base, one darker):
   - coat from `#4b5f45`: s about 0.27, h about 106. This fixes the grey-versus-saturated swing in both directions;
   - tunic, wraps, skin, satchel, strap, trousers and hair the same way;
   - no pixel left at hue 345°–15° with saturation ≥0.55 except the thread.
4. **A logged 1× hand-cleanup pass** (`manual_edits` with coordinates). It must:
   - draw the hilt and guard (grip 3 px, guard 5 px wide, `hero.md` §3);
   - draw the strap diagonal from the near shoulder to the satchel, 1–2 px;
   - separate the near sleeve from the torso with a shadow line and a cuff;
   - put the thread 2 rows at the wrist;
   - give the eye a forehead row and a brow pixel, and remove the chin stubble;
   - add 2–3 front strands and a 1 px warm rim on the hair, shoulder and upper coat (SC-1 §2 mix);
   - add a coat underside or hem shadow;
   - remove every interior black;
   - give the face front and the wraps a coloured edge.
5. **Self-check before resubmitting:**
   - an overlay IoU against the baseline (expect noticeably below 0.94 where the arm, strap, hilt and feet change);
   - the per-material ΔRGB table;
   - the saturated-red count = thread only;
   - the black count = 0;
   - 1×/3× composites at E1 x 40 and x 120 and Reset C, both facings.

A round-4 master that is still a single-value coat on the procedural silhouette will be rejected outright.

## Mechanical and runtime

| Check | Result |
|---|---|
| Checksums | pass (101/101) |
| Provenance | complete (model, revision, command, seeds, inputs, post steps, scale chain) |
| Cell and anchor | pass, consistent with D-2 |
| Alpha | binary {0, 255}, one island |
| Reserved red within 24 | thread only: pass |
| Saturated-red interim rule | **fail** (7 px) |
| Pure or near black | **fail** (41 interior) |
| Runtime, texture-diff, CI | N/A at this step: the master is not loadable (no `trial.json`) and `game/src` is unchanged. I ran none and claim none |
| Motion review | N/A (single still) |

## Evidence

All files are in `docs/06-art/review/hero-kiem/critic-master-round1/`.
- **Composites:** 3× crops are the raw plate at 3×, unquantized; 1× strips are shown at 2× nearest-neighbour.
- **Reproduction:** composites built with the scratch helper `/private/tmp/claude-503/-Users-tuandang-Workspace-personal-cuu-vuc/4761c2e2-76ce-4521-a06b-11fb93865c72/scratchpad/critic-hero/comp.py`, run with `~/cuuvuc-imagegen/.venv/bin/python -I`. The ring is as in `outline.ts`, and the sole sits at y 214.

| File | Shows |
|---|---|
| `baseline-vs-candidate.12x.png` | baseline (left) against candidate (right), the same crop |
| `silhouette-overlay.8x.png` | grey = both, red = candidate only, blue = baseline only; IoU 0.87 as placed, 0.94 shifted 1 px |
| `lineup-baseline-r1s12-r1s13-r2s21-chosen.8x.png` | the 1× reductions: round 1 had the structure, round 3 lost it |
| `candidate-grid.20x.png` | coordinate grid used for every pixel reference above |
| `palette-drift.png` | canon swatches (top) against the candidate (bottom) |
| `e1-cam0-vx40-facingR.3x.baseline-L_candidate-R.png`, `e1-cam0-vx120-facingL.3x…png` | E1 spawn spot and roots |
| `resetc-cam0-vx240-facingR.3x…png`, `resetc-cam180-vx120-facingL.3x…png` | Reset C |
| `e1-cam0.1x-shown-2x.baseline-top_candidate-bottom.png`, `resetc-cam0.1x-shown-2x…png` | five positions, alternating facings, at 1× |

## Remaining risks

- The 12×-to-1× automated chain cannot place 1 px landmarks; every key will need the cleanup pass, so budget it.
- Kit differentiation in idle depends entirely on the stowed weapon reading at 1×.
- The §5 metric needs a lead decision before any hero key can "pass" it.
