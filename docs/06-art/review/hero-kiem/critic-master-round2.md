# Critic review: Hero `kiem` `p_idle0` master, round 2

- **Reviewer:** the same independent `cuuvuc-art-critic` as round 1. I did not produce or edit this asset.
- **Repo state:** branch `art/claude-production-pipeline` @ `065074d`; candidate is uncommitted.
- **Candidate:** `game/art/trial/hero-kiem/frames/p_idle0.png`, SHA-256 `27d3a787…3768cb`, round 6 seed 63.
  - Generation chain: r1_s13 → r4_s41 → r5_s53 → r6_s63, each the previous raw used as slot 1, with slot 2 = the RC-DIR crop.
  - Post-processing: D-3 block-mode ÷12, then the k-means palette map in `maps/r6_s63_mode.*`.
- **Rules applied:** `packets/hero.md`, SC-1, and ledger decisions D-2, D-3, D-3a and D-4. The D-4 test was done at 1×, with the `_ol` ring, at:
  - E1 x 40, x 120 and the right end;
  - Reset C, camera 0 and camera 180;
  - both facings.
- **Evidence:** `critic-master-round2/`. Composite scripts are in the scratch folder: `/private/tmp/claude-503/-Users-tuandang-Workspace-personal-cuu-vuc/4761c2e2-76ce-4521-a06b-11fb93865c72/scratchpad/critic-hero/c2.py` and `owner.py`, run with `~/cuuvuc-imagegen/.venv/bin/python -I`.

## Verdict on the 1× round-6 frame: **REJECT, as a master and as a route.**

- The frame fails D-4: of the three anchors, the hilt and the strap do not read at 1×.
- It loses the face, and it fails the 48 ±1 height.
- More rounds on this route will not fix it under current rules (see question 3).
- The 12× and 3× generation underneath it is a different matter. It is the first rendering that realises the approved design. Keep it as the identity reference whichever route the owner picks.

### The producer's claims, checked

| Claim | Check | Result |
|---|---|---|
| The model draws the hilt and guard, diagonal strap, belt with buckle, sleeve and cuff, thread at the wrist, and both boots at 12× | `raw/r6/r6_s63.png` and `source/p_idle0.cut3x.png`; see `source3x-head.8x.png` and `source3x-hand.8x.png` | **true** |
| The 12× → 48 px reduction loses them | 1× map: the guard is 2 px of steel at (60,78–79) with no grip or pommel. The strap is ~5 single pixels from (66,64) to (63,69), broken, and stops short of the satchel. The belt appears only as 3 px on the front edge. The sleeve can't be told from the torso | **true** |
| 0 red off the thread, 0 black, 30 colours | recounted | **true**. The thread is 2 px, set diagonally at (63,76) and (62,77) |
| Height 50 | rows 51–100 | **true; fails the contract's 48 ±1** |
| Darker and busier than the in-game frame | mean luma 65.9 against 73.0; colour changes between neighbouring pixels 0.53 against 0.40 | **true** |
| (not claimed) Not a trace | outline overlap with the in-game frame 0.71 as placed, 0.90 at best shift; interiors genuinely new | the silhouette still inherits the procedural blocking through r1_s13; acceptable now that the interior is new |

### D-4 (binding): fails

Evidence: `d4-anchors.1x-shown-4x.png` (top row in-game, bottom row r6) and `e1-x120.1x-shown-6x…png`.

- **Silhouette:** reads in all 10 spot-and-facing cases, thanks to `_ol`.
- **Thread:** reads as a red speck at the hand. That passes, though barely: it is 2 px on a diagonal, not a loop.
- **Hilt:** does not read as a sword hilt. It is a pale 2 px speck beside the thread. Together they look like a red and white glint on the hand, and the scabbard still reads as a stick.
- **Strap:** does not read in any case. 1 px of `#5e3f27` on `#4b5f45` is about 16 luma steps. The in-game procedural frame's strap reads better.
- **Face (beyond D-4, but identity):** gone. The eye was mapped to the hair dark and sits in the hairline row. The face is 16 px of mostly dark-step skin under an 8-row hair mass, so at 1× the head reads as a dark hat over a smudge.
- **Coat:** the light-step cluster lands as scattered blotches in rows 60–70. At 1× it reads as camouflage noise.

### Scores (gate ≥4 in each)

| Category | 1× r6 frame | 3× source, if the owner adopts the 3× route (provisional) |
|---|---|---|
| Composition and craft | 2: murky head, mottled coat, 1–2 px landmarks | 4: clean, deliberate, RC-DIR-level rendering |
| Reference and style | 3: canon palette now; mottling and darkening | 4 after a canon coat map (shown graded for evidence) |
| Anatomy, material, world logic | 3: the structure is right but unreadable at 1×; no face | 4: sleeve, cuff, belt, strap to satchel, hand on hilt, staggered boots |
| Silhouette, value, readability (D-4) | **2**: hilt and strap fail | 4 at zoom 3 and 4, in all spots and both facings (`spots-zoom3…png`) |
| Motion | N/A (single still) | N/A, but see the "boiling" risk below |
| Registration | 3: height 50, outside 48 ±1 | 3: the same 50-row height |

## Question 2: the palette-map judgement calls

- **Brass guard → steel `#b9c2c4`.** Legitimate under D-3: a colour change on existing pixels, with no geometry change.
  - I support steel over brass:
    - it is already in the shared palette (Diệp's spear head);
    - a plain iron fitting suits "ordinary, not chosen one" (PB L2 avoids gold coding);
    - and cool against the warm hand separates better at 1× than brass, which sits close to the skin hue.
  - **The lead should lock it in `hero.md` §3** (guard and pommel `#b9c2c4`, shading `#7e8485`), or all 65 keys will drift.
  - It does not rescue the 1× hilt. 2 px reads as a glint whatever its colour.
- **Eye → hair dark.** The colour is fine (an eye is near-black), but the call made things worse. The eye pixel at (66,56) touches the fringe, so a hair-coloured eye merges into the hair and the face loses its only feature.
  - Mapping the eye to the skin outline `#624938` would not fix it either: the pixel is in the wrong place, and D-3 forbids moving it.
  - **Not acceptable as delivered.** The fix is generation-side; the map cannot fix it.
- **Coat light step only in rows ≤70.** The intent is right (top light on the upper coat, SC-1 §2), but the execution is wrong.
  - Cluster 9 is a tonal cluster, not a lit plane, so the light step lands as about 22 scattered blotches, interleaved with outline-step "contour" pixels inside the coat.
  - **Rule:** inside the coat, map cluster 9 to the coat base. Keep the light step only on pixels that sit on the top-facing silhouette edge of the shoulders and upper back: a rim, per SC-1 §2.
  - Also stop sending interior contour-line pixels to the outline step. Use the coat dark step inside the silhouette, and keep the outline step for the silhouette edge.

## Question 3: the structural question

### Can the 48 px 1× route reach my gate with this generator? **No, not under D-3.**

Six rounds and 24 generations bracket the problem from both sides:
- **Asked for chunky, flat art (r2–r3),** the 4-step edit model falls back onto its slot-1 pixels and reproduces the procedural blocking (round 1, overlap 0.94).
- **Asked for detailed art (r1, r4–r6),** it draws the design correctly at 12×. A 12:1 automatic reduction then gives the strap, guard, thread and eye 1–2 px, often in the wrong place.

Readable pixel art at 48 px needs deliberately placed, exaggerated clusters: a 2-px strap, a 3–5 px guard and grip, an eye with a forehead row. That is exactly what D-3 forbids code to place, and what a block or mode reduction cannot invent.

The 1× route becomes viable only with one of:
- (a) a hand pixel pass by an authoring human (or an owner-approved exception to D-3 for logged, critic-reviewed 1× cluster edits);
- (b) a generator that natively emits clean 48 px pixel art, which no approved backend does.

Without one of those, more rounds spend GPU time on rerolls.

### Does 3× density read better and sit more coherently? **Yes, with caveats.** See `density-comparison.owner.png`, the image for the owner.

- **Readability at zoom 3, and at zoom 4 (a 1080p screen, the common case):**
  - B shows face, eye, tail, strap to the satchel, belt, hilt and guard, thread loop and both boots, in every spot and both facings (`spots-zoom3.A1x-vs-B3x.png`).
  - A, at the same zoom, is a murky block. It is a clear difference, not a subtle one.
- **Coherence:**
  - B shares the density and painterly finish of the E1 and Reset C plates.
  - Against the D2 boss (1× full RGB, 3-device-px pixels at zoom 3), B is *finer* than the boss, where A is the same density. Even so, A looks like the odd one out: the boss's reduction works because it has about four times the pixels per feature.
  - Mixed density does not go away under B. It moves: hero and plates fine; boss, Diệp, enemies and props chunky.
  - **Diệp is the real problem.** She stands beside him all chapter at 1×, so B for the hero practically commits Diệp to 3× as well, and later the boss (SC-1 §8 option B).

### What 3× density costs

1. **Zoom 1 and 2.**
   - At zoom 1, a 3× texture shown at 1/3 with LINEAR filtering samples only the centre texel of each 3×3 block (`arenaPlate.ts` sets LINEAR when the zoom is not a multiple). That is the nearest-neighbour speckle D-3 was written to avoid, and the 1-device-px ring breaks up (zoom-1 B tile).
   - Zoom 2 bilinear is soft but readable.
   - **So B needs a per-zoom texture set**, like the Reset C plates (`plateScale`): the 3× texture for zoom ≥3, and the block-mode 1× frame (route A's art) for zoom 1. Zoom 1 then looks like route A, which is acceptable, since zoom 1 is the CI and harness setting.
   - At zoom 4, 5 and 8 the hero is bilinear-scaled (4/3 at zoom 4): slightly soft. The E1 plate already behaves this way. The boss, HUD and other 1× actors stay nearest-neighbour crisp.
2. **Outline rule.** `_ol` built from a 3× texture is 1 device px at zoom 3, against 3 px today. It looks right next to the plate (B), but it is a new rule. SC-1 §8 already flags this.
3. **Memory.** With the D-2 cell, one 3× frame is 384×348×4 ≈ 0.53 MB:
   - about 35 MB per kit (65 keys);
   - about 165 MB for all five kits (308 drawings) if all are resident;
   - against 3.9 MB per kit at 1×.

   Load only the active kit's set, and trim. E-5 says the trial path needs untrimmed atlases today, so trimming support is part of the runtime change.
4. **Animation consistency.** At 3×, independently generated keys show every drift in the buckle, strap, hem and face. A 6-frame idle loop risks "boiling", which 1× reduction used to hide. Every clip will need a frame-to-frame stability check, and probably a tighter slot-3 continuity input.
5. **Canon.** The Art Bible's "1 px = 1 logical px" and the 24-colour character palette become an approved exception for actors (an extension of E-1). The 3× source has 3,526 colours; a 3× canon ramp map (D-3) must be shown not to posterize it.
6. **Runtime.** A presentation-only change: scale 1/3, per-zoom textures and filter, ring source. Hitboxes, anchor and timing stay unchanged. It needs the same regression proof as D-2: texture-diff, foe frames, both renderers, both facings.

### My recommendation to the lead and owner

- **Adopt 3× density for the hero and Diệp together,** with derived per-zoom textures, if the owner accepts the canon exception and the ~35 MB-per-kit budget.
- **Otherwise, approve a human or critic-reviewed 1× pixel pass;** without one, the 1× route stays blocked.
- **Either way, the r6_s63 rendering is the identity reference.**

If 3× is adopted, the master still needs a repaint for:
- height 48 ±1 (the head top sits 2 rows high);
- the canon coat map at 3× (the evidence grade here is not production);
- the warm rim kept to 1 device px of rim, not a gold contour round the hair;
- the guard colour lock.

## Evidence (`critic-master-round2/`, 1.1 MB)

| File | Shows |
|---|---|
| **`density-comparison.owner.png`** | **For the owner.** A (1× master) against B (3× density) at render zoom 3, on E1 with the D2 boss; the hero at zoom 1, 2 and 4 under each route. B's coat graded to canon for evidence only; B filtered as the plates are |
| `spots-zoom3.A1x-vs-B3x.png` | E1 x 40, x 120, the right end; Reset C camera 0 x 240 and camera 180 x 120; R and L facings; both routes at zoom 3 |
| `d4-anchors.1x-shown-4x.png` | the D-4 test at 1× (in-game top, r6 bottom), the same spots and facings |
| `e1-x120.1x-shown-6x.ingame-RL_r6-RL.png` | close-up at 1×: face, strap and hilt |
| `ingame-premap-final.10x.png` | in-game, the r6 pre-map frame, and the r6 final, side by side: what the palette map changed |
| `source3x-head.8x.png`, `source3x-hand.8x.png` | the 3× source: face, rim, thread loop, guard |
