# W1-1 D3 Mộc Giác: independent critic review, round 1

- **Reviewer:** `cuuvuc-art-critic` (independent; did not produce, select or post-process any of these frames).
- **Date:** 2026-12-04.
- **Candidate:** the 16 `mg_*` frames in `game/art/trial/batch-d3/frames/` and the atlas in `game/public/art/trial/batch-d3/`. They are **uncommitted** on `art/claude-production-pipeline` @ `065074d`, which registers `boss=d3`.
  - All 16 frame SHA-256 values match `game/art/trial/batch-d3/checksums.sha256`.
  - Every atlas cell equals its frame file pixel for pixel.
  - Atlas `mocgiac-batch-d3.png` SHA-256 is `cb6ecfd3…20613e99`.
- **Judged against:**
  - the brief `packets/d3-mocgiac.md` (D3-MG r1) and the style card SC-1;
  - the runtime contract `contracts/mocgiac.json`;
  - the owner-approved master M-MG (`batch-d/pack/source/mocgiac-master.png`);
  - the D2 frames, which are the pose and registration reference;
  - E1 in the real build.

## Verdict

**Set: REPAINT. Not promotable.** Two keys are rejected and P0/P1 defects remain open.

The 12 keep-frames read as one creature drawn by one hand: D2's body with a new antler layer. The four whole-frame repaints (`mg_rear`, `mg_stomp`, `mg_charge`, `mg_bleed`) read as four other animals. Each is leaner or differently built, carries dark baked linework, and draws its crown differently. In motion the boss changes species for the length of every special move.

The brief also asked for a bigger charred antler. That correction was not delivered: the charred antler is still a thin twig in every keep-frame.

What is good and should be kept:
- the charred antler's new **material**: charcoal-black, ash top edges and amber cracks, replacing D2's red-brown wood;
- the rigid antler layer across idle and walk, which ends the antler shimmer;
- the `mg_rear` pose and its charred antler drawing;
- the strength of the `mg_bleed` cue.

## How I reviewed (evidence in `critic-round1/`)

- **Frames.** I viewed the original frames at 1×, 2×, 3× and 5×, D2 against D3 key by key, and against M-MG.
- **Measurements.** I re-measured independently with my own script, not the producer's:
  - top row, height and opaque area;
  - body centroid (rows 170–269, right-facing) and front;
  - the share of silhouette-edge pixels with luma < 45, a proxy for a baked dark outline;
  - colours near reserved red, ember and dark counts;
  - the keep-frame diff against D2.
- **Real build, `localhost:4181`.** I captured from the build myself, not from the producer's composites:
  - an adapted copy of `capture-boss.cjs` with `boss=d3` and `boss=d2`, `arena=e1`, `kit=kiem`. Its fight, move showcases, camera right end, phase 2 and 3, the down state, and the F1 overlay are debug-assisted exactly as that script documents;
  - forced-state stills of all 16 keys, both facings, at 1× (480×270) and 3×. To make these I paused the Stage scene and set the boss texture. This is **synthetic**: no AI or timing runs;
  - review page 8 (`?arttrial=reset-c&page=8&boss=d3&state=<key>`) for the contract boxes.
- **Install status.** `installed: true`: all 16 states come from the candidate. No console errors.
- **Motion clips.** I watched idle, walk, sweep, charge, roots, bleed, stun, bow and down at 3× by sampling the recorded clips. The tiles are in `critic-round1/clip-*.png`.
- **Not real play.** None of this is a real, unassisted Chapter I traversal. That remains QA's.

## Category scores (set level; gate = every category ≥ 4, no P0/P1)

| Category | Score | Reason |
|---|---|---|
| Composition / craft | 3 | Keep-frames: D2's craft is intact and the antler edits are clean, except in `mg_bow`. Repaints: `rear` is attractive; `stomp` and `charge` are weak; `bleed` is busy and cartoon-lined |
| Reference / style consistency | **1** | Four repaints break the set: body mass, tail, mane value, face, plate shapes and baked linework all change. The silhouette-edge share with luma < 45 is 2–4 % in D2 against 31.5 % in `rear`, 17.7 % in `stomp`, 34.1 % in `charge` and 43.7 % in `bleed`. The keep-frames sit at 10–20 %, almost all of it the charcoal antler. The charred antler is still far below M-MG's mass |
| Anatomy / material / world logic | 2 | `charge`: the antler sides are swapped and the living antler is demoted. `bleed`: a black cavity in the flank, a haunch plate lying as a loose slab on the moss, and a third tine mass in the crown. `bow`: a mask-cut plate, and charred tines sprouting from the spine |
| Silhouette / value / readability (1×) | 3 | The keep-frames read. The thin charred antler dissolves against E1's dark trunks at the left camera end, and the rust ribbons merge with E1's red banners there. `bleed` reads strongly |
| Motion / weight / contact | **1** | rear → stomp → idle0 and low → charge → idle1 each pop to a different creature. `stomp` has no impact. `charge` is a prowl, not a gathered gallop |
| Gameplay registration / telegraphs | 2 | Good: the `rear` tell, the `sweep` band and the `bleed` cue. Bad: `stomp` does not communicate the strike, and `charge` reads as a stalk. Box fit: see the runtime notes |

## Per-key verdicts

Severity: P0 blocks, P1 blocks, P2 is polish.

**"Key dependency"** applies to the eleven keep-frames other than `mg_idle0`. It means the frame must be re-derived once the antler key `mg_idle0` is repainted. For `idle1` and `walk0`–`3`, re-apply the same rigid translation; the method itself is accepted.

| Key | Verdict | Severity | Finding and what the repaint must achieve |
|---|---|---|---|
| `mg_idle0` (antler key) | **REPAINT** | P1 | See the antler-key note below the table. Evidence: `antler-master-vs-d3-idle0.3x.png` |
| `mg_idle1` | REPAINT (key dependency) | P1 via key | Rigid antler accepted (IoU 0.976). Top row 78 against ≥ 79 is a trivial P2 |
| `mg_walk0`–`3` | REPAINT (key dependency) | P1 via key | **Accepted:** one rigid antler drawing moving with the head bob, so the shimmer is gone (`walk0-3-antler-rigid.2x.png`). The producer's IoU "fail" of 0.59 is caused by the x-translation and is not a visual defect. **Change:** only the new key |
| `mg_low` | REPAINT (key dependency) | P1 via key | The tell still reads as head-down and gathering. The antlers are lowered forward correctly; keep that |
| `mg_sweep` | REPAINT | P2 + key | The sweep band is correct and the art sits in the orange box on page 8 and in the fight (F1). **Defect:** the living antler became a bare brown arc with a few flowers and lost D2's green leaf mass (`sweep-living-antler.d2-left.d3-right.3x.png`). **Repaint:** restore the green leaf clusters on the front tines, ≥ 5 legible flowers. The charred antler pointing up from the lowered head is geometrically right; keep it |
| `mg_bow` | **REPAINT** | **P1** | See the `mg_bow` note below the table. Evidence: `bow-mask-cut.d2.5x.png` against `bow-mask-cut.d3.5x.png`, and `bow-hurt-antlers.3x.png` |
| `mg_hurt` | REPAINT | P2 + key | The living antler is a bare curved brown horn with sparse leaves, so it reads as wood, not as a flowering antler. **Repaint:** green leaf clusters as in the key |
| `mg_stun` | REPAINT (key dependency) | P1 via key | Otherwise fine |
| `mg_down` | REPAINT | P2 + key | The packet asks for both antlers on the ground; the charred tines stand up over the back. **Repaint:** lay the charred beam along the ground or on the far side, tines low. The living antler keeps its leaves (correct now) |
| `mg_rear` | **REPAINT** | **P1** | See the `mg_rear` note below the table. Evidence: `rear.3x.png`, `seq-roots-…png` |
| `mg_stomp` | **REJECT** | **P1** | See the `mg_stomp` note below the table. Evidence: `stomp.3x.png`, `seq-roots-…png`, `ingame-3x-stomp-active-left-end.png` |
| `mg_charge` | **REJECT** | **P0 (identity)** + P1 | See the `mg_charge` note below the table. Evidence: `charge-crown-sides.5x.png`, `seq-charge-…png`, `clip-charge.3fps.png` |
| `mg_bleed` | **REPAINT** | **P1** | See the `mg_bleed` note below the table. Evidence: `bleed.3x.png`, `seq-bleed-…png`, `clip-bleed.4fps.png` |

### Notes for the larger repaints

**`mg_idle0` (antler key), P1.**
- **Defect.** The charred antler is a thin horizontal twig. Its colour-class area is 0.38× the living antler's; the packet's hard floor is 0.6×. M-MG's charred antler has a thick main beam running back and forking into tall tines, close to the living antler's mass. D2's thin antler is exactly what SC-1 says not to copy.
- **Defect.** The ribbons are 6–7 px wide at 1× (sampled at rows 110–128); the spec is ≤ 3 px (P2).
- **What the repaint must achieve:**
  - a charred antler with a thick beam back over the withers and 3–4 tall tines breaking the silhouette above the back;
  - an area ≥ 0.6× the living antler's;
  - ash top edges and amber cracks, as now;
  - two strips ≤ 3 px wide;
  - the living antler kept as is: green, 7 legible flowers.
- **Starting point:** the `mg_rear` charred antler is the closest drawing in this batch.

**`mg_bow`, P1.**
- **Defect.** A visible straight mask cut. The shoulder plate's two upward stone points (D2) are sliced flat at about row 148, and the moss line of the back is a straight horizontal edge.
- **Defect.** The x 204–239 extension leaves a rectangular green notch with the strips sitting in it.
- **Defect.** The charred antler shows as three disconnected black stubs that appear to grow out of the spine.
- **Keep:** the living antler's forward arch (the "canopy over his shoulders" read is good).
- **Repaint:**
  - restore D2's plate points and back line (the mask must follow the silhouette, not a polyline across the body);
  - make the charred antler one continuous beam from the skull, its tines rising behind the shoulder plate.

**`mg_rear`, P1.**
- **Good.**
  - The pose reads as a rearing tell at 1× and 3×.
  - Top row 74 (target ≥ 72), centroid 177.9 and front 276 all meet the brief.
  - Its charred antler is the best in the set.
- **Defects** (the producer's self-check passed the frame, but it does not belong to the set):
  - the creature is leaner and smaller: opaque area 12,717 against D2's 17,058, with thinner legs and barrel;
  - a long moss "fox brush" tail with a white tip replaces the tufted tail;
  - the mane is brighter white;
  - the living antler is a sparse brown twig bush, not green leaf clusters;
  - the dark baked edge is 31.5 % (E-2 / SC-1 §3: D3 keeps D2's edge treatment, no outline).
- **Repaint:**
  - keep this pose and this charred antler;
  - match the D2 keep-frames' body mass (barrel depth, leg thickness, haunch), the tufted tail, the mane value, the leaf-cluster living antler and the edge treatment;
  - check against `mg_idle0` at 1× in sequence so there is no size pop.

**`mg_stomp`, P1 (REJECT).**
- The roots active frame does not communicate an impact. It is a calm standing stride with the head up:
  - the near forehoof is about 8 px off the ground;
  - there is no shoulder drop;
  - the centroid is 188.6 against a target of 195–210.

  The producer's self-check failed it too.
- Same body and style drift as `rear`: lean body, moss cape-tail, dark edge 17.7 %, no stone haunch plate (a carved wooden disc instead).
- In the fight this frame shows for 200 ms between two bulky frames and reads as a smaller animal stepping forward.
- **New frame required:**
  - the near forehoof driven down well ahead, planted on 269 at texture 270–300;
  - withers ≥ 10 px below idle's, head and neck down and forward, haunch higher than the shoulders;
  - hind hooves within ±4 px of the new `mg_rear`'s;
  - D2 body build;
  - optional clods attached to the hoof.
- It must read rear → stomp → idle0 as one action at 1× and at 0.25× speed.

**`mg_charge`, P0 (identity) and P1 (REJECT).**
- **Identity.** The charred antler rises as two tall vertical black beams from the crown and is drawn **over** the living antler's base, so the charred antler is on the near side. The living antler is reduced to a leafy sprig at the brow. That swaps M-MG's sides and demotes the living antler in the boss's signature attack, held for 900 ms.
- **Pose and build.**
  - Not a ram: the antlers point up, not forward.
  - Not a gathered gallop: the forelegs are braced and the hind legs trail.
  - The head is a white-grey grinning wolf, the plates are re-shaped, the dark edge is 34.1 %, and only one ribbon shows.
  - Centroid 199.8 and front 333 (right-facing) miss the brief. With the unmirrored boxes (G-1) the front happens to sit at the charge box in left-facing fights; see the runtime notes.
- **New frame required:**
  - D2 build and face;
  - the living antler near and forward, the charred antler far and back, as in the key, the crown lowered forward as a ram;
  - hind legs driving under the barrel, body bunched, exactly one forehoof on 269;
  - the torso inside texture 143–256.

**`mg_bleed`, P1.**
- **Good.** The cue: black veins burst into amber-lipped cracks, black sap and an open mouth. It reads instantly at 1× in a still and in the fight, beside D2's faint version. No red: the mouth is mauve and nothing is within 24 of #C8323C.
- **Defects.** It is a different creature:
  - saturated red-brown hide in place of grey-brown bark grain;
  - heavy black contour lines on every leg and plate (dark edge 43.7 %);
  - a snarling cartoon wolf head;
  - the haunch plate drawn as a flat slab lying on top of the moss;
  - a large black hole in the flank under the moss;
  - a third, dark tine mass in front of the crown;
  - the sap hangs as vertical drips rather than jets leaving the cracks;
  - ember Δ 801 against ≥ 900, a diagnostic only. The cue is already strong.
- **Repaint:**
  - keep the crack and vein pattern, the amber crack lips and the black sap;
  - put them on the D2 body: hide palette, bark grain, mane, face and plates as in `idle0`, with no contour linework;
  - fill the flank hole;
  - set the haunch plate on the haunch;
  - crown topology as in the key;
  - sap as ≥ 6 short jets leaving the cracks.

## Ranked defects (set)

1. **P0, `mg_charge` identity.** The antler sides are swapped (charred near) and the living antler is reduced to a sprig, on a frame held 900 ms during the main attack. REJECT.
2. **P1, style and creature continuity of the four repaints.**
   - What changes: build, tail, face, plates and baked linework.
   - Where it shows: every special move pops to a different animal at game speed (rear → stomp → idle0, low → charge → idle1, idle → bleed).
   - Root cause: generating whole frames from the master without locking the D2 body. Next round, condition on the D2 frame (and its body mask) much more strongly, or paint the pose change over the D2 body.
3. **P1, `mg_stomp` has no impact pose.** The roots strike is not telegraphed as a strike. REJECT.
4. **P1, the antler-key asymmetry was not delivered.** The charred antler is at 0.38× the living antler (floor 0.6×), the D2 fault the batch was commissioned to fix. All twelve keep-frames inherit it. The brief also said nothing else should be produced before the key was approved; that gate was skipped.
5. **P1, `mg_bow` visible mask seam.** The shoulder-plate points are cut flat with a rectangular notch, and the charred tines sprout from the spine.
6. **P1, `mg_bleed` off-model.** The cue is good; the body, face, outline and flank hole are not.
7. **P2, the living antler loses its green leaf mass** in `sweep`, `hurt`, `rear` and `bow`. It reads as brown wood against the canopy.
8. **P2, ribbon width.** About 6–7 px wide at 1× against ≤ 3 px. In-game at the left camera end the rust strips coincide with E1's red banners and read as part of the set dressing.
9. **P2, `mg_down` antler placement.** The charred tines stand up rather than lying on the ground.

## Runtime and registration notes (not counted as art defects unless stated)

- **Mechanical gates I verified** (`trial-checks.cjs` I also re-ran against this build; see the end of this section):
  - 16/16 keys, each 400×270, untrimmed, `spriteSourceSize` = `sourceSize`;
  - binary alpha {0, 255}, feet on row 269 in all 16, no row-0 pixels;
  - no pixel within 24 of #C8323C;
  - keep-frame changes confined to the head and antler region (rows 76–249). The `bow` change reaching the plate is the seam above;
  - provenance recorded per frame (FLUX.2-klein-4B, Apache-2.0, seeds, inputs, SHA-256 values).
- **G-1, unmirrored hurtbox** (owner-pending; known, not an art defect). On review page 8 and in the F1 overlay, left-facing:
  - the 150×100 hurtbox covers the barrel and haunch while the head and neck sit outside it, for every key;
  - **`mg_charge` left-facing:** the muzzle sits at the red charge box, display 66 against box 67–126;
  - **`mg_charge` right-facing:** the muzzle runs about 37 px past the box (texture 333 against 296), so the art shows a hit the box does not deliver. It favours the player; noted for the lead.
  - **`mg_sweep`:** the antler tips are in the orange sweep box in both facings.
- **G-2, HUD.** At the left camera end the crowns of `idle`, `stomp`, `rear` and `hurt` sit behind the default HUD counter text ("Thảo dược 2/2 · Thuốc giải 2/2"). This is a HUD-layout decision already logged; the art top rows meet the brief.
- **Synthetic stills.** All forced-state stills are synthetic (scene paused, texture set). The fight clips are debug-assisted, as `capture-boss.cjs` documents. No unassisted playthrough was done here.
- **`trial-checks.cjs`:** re-run by me against `http://localhost:4181/`, run alone with no other browser session going: **118/118 PASS**, exit 0. This includes the `boss=d3` rows: all 16 frames exact when mirrored, the missing-atlas and 15-of-16 fallbacks, and d, d2 and d3 distinct. The runtime gate passes; the art gate does not.

## Evidence index (`docs/06-art/review/batch-d3/critic-round1/`)

| File | Shows |
|---|---|
| `antler-master-vs-d3-idle0.3x.png` | M-MG crown against the D3 antler key: the charred antler's mass shortfall |
| `seq-roots-rear-stomp-idle0.d2-top.d3-bottom.2x.png` | Roots sequence D2 against D3: build pop, stomp without impact |
| `seq-charge-low-charge-idle1.d2-top.d3-bottom.2x.png` | Charge sequence D2 against D3: a different creature in charge |
| `seq-bleed-idle0-bleed.d2-top.d3-bottom.2x.png` | Bleed cue strength (good) and body drift |
| `charge-crown-sides.5x.png` | Charred antler drawn over the living antler's base (sides swapped) |
| `bow-mask-cut.d2.5x.png`, `bow-mask-cut.d3.5x.png` | The `mg_bow` straight mask cut across the plate and back |
| `bow-hurt-antlers.3x.png`, `sweep-living-antler.d2-left.d3-right.3x.png` | Charred stubs on the spine; the living antler going brown |
| `rear.3x.png`, `stomp.3x.png`, `bleed.3x.png` | Repaints at 3× |
| `walk0-3-antler-rigid.2x.png` | The rigid walk antler (accepted method) |
| `ingame-1x-idle-rear-stomp-idle-charge-bleed.png` | Real build at 1×, facing left (forced states) |
| `ingame-1x-facing-right.d2-top.d3-bottom.idle0-rear-stomp-charge-bleed.png` | Real build at 1×, facing right, D2 against D3 |
| `ingame-1x-F1-overlay-charge-sweep-rear-bleed.png` | Engine F1 hurtbox and hitboxes in the fight, both camera ends |
| `reviewpage8-boxes-rear-stomp-charge-bleed-sweep-idle0.png` | Contract boxes on review page 8 |
| `ingame-3x-stomp-active-left-end.png` | Stomp active in the fight at 3× (HUD overlap, no impact) |
| `clip-roots.4fps.png`, `clip-charge.3fps.png`, `clip-bleed.4fps.png` | Frames sampled from the recorded 3× clips (motion) |

## Reproduce

```sh
# build served at http://localhost:4181/ (production build of 065074d plus the uncommitted batch-d3 files)
# fight:  ?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&arena=e1&boss=d3   (compare boss=d2)
# boxes:  ?arttrial=reset-c&page=8&boss=d3&state=<key>
# critic scripts (scratch, not committed): adapted capture-boss.cjs (BOSS=d3|d2, arena=e1), force.cjs (paused-scene
# texture stills, both facings, 1x/3x), measure.py / diff.py / seam.py (PIL+numpy, read-only on the frames)
```

No candidate asset, game source or producer file was edited by this review.
