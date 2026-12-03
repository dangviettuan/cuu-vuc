# Packet D3-MG: Mộc Giác D3 repaint (W1-1)

- **Version:** D3-MG r1, under [SC-1](style-card.md), 2026-12-03. The art-director's contract for the producer. Not art approval.
- **Asset:** `mocgiac`, 16 keys `mg_*`.
- **Realm:** Thanh Mộc, Lõi Mộc Giác (Ch. I, I-5).
- **Narrative function:** the guardian of Thanh Mộc's Mạch. It is in agony from Linh Suy, sees a thief in the hero, recognises the fragment (phase 3), and dies of its wounds, not of a killing blow (Ch. I §8; prose Ch. 5).
- **Inputs:**
  - **Identity:** M-MG, the owner-approved master. Antler topology, materials, plates, rune, fungi, ribbons, eyes.
  - **Pose and registration:** D2-F, the 16 D2 frames (left-facing, 400×270).
  - **Rules:** SC-1.
  - **Runtime contract:** `../contracts/mocgiac.json` (W0-2).
  - **Review baseline:** `docs/06-art/review/batch-d2/README.md`.
- **Delivery and install:**
  - Atomic install: all 16 keys or none (`requireAll`). Deliver a full 16-key set.
  - The 12 keep-frames change only inside their antler masks (§3).

## 1. Fixed contract (from code; do not change)

| Item | Value |
|---|---|
| Cell | 400×270, untrimmed, RGBA, binary alpha |
| Feet row | **269**; the cell's bottom edge is the ground (`sprite.y = groundY`, origin (0.5, 1)) |
| **Pack facing** | **Faces LEFT**, as D and D2 did. The trial loader mirrors each frame once at load to the right-facing texture; in game, `flipX` turns it toward the hero |
| Hurtbox (code) | 150×100 @ (107,170) in the right-facing texture: x 107–256, y 170–269, centre x 182. **Not mirrored by `flipX`** (W0-2, measured) |
| Sweep / fury box (active `mg_sweep`) | right-facing texture x 197–346, y 226–269 |
| Charge box (active `mg_charge`, vx 260 for 900 ms) | right-facing texture x 237–296, y 200–269 |
| Roots / roots2 / furyRoots | no box: the spikes rise under the hero. `mg_rear` is the tell (650/600/380 ms × phase speed), `mg_stomp` the active frame (200 ms), `mg_idle0` the recovery |
| Bleed (phase 2) | `mg_bleed` is the **tell and the active frame** (900 + 200 ms); runtime burst; `mg_idle0` recovery |
| Held drawings | Each move frame is held for its whole phase: `mg_low` is the sweep and fury tell **and** recovery and the charge tell; `mg_idle1` is the charge recovery; `mg_idle0` recovers roots, roots2, bleed and furyRoots; `mg_bow` holds for 3.2 s (phase 3 beat) |
| Walk | 4 frames at ≈130 ms, played 0→1→2→3 |
| View | Cell rows 56–269 are on screen (view y = row − 56). The default HUD counters end at view y 44 = **row 100**. The compact HUD (trial, preferred, not approved) ends at view y 22 = **row 78**. HUD x ≤ ≈392 |

### Coordinates for the producer

You draw in the **pack** frame, facing left. Pack x = 399 − texture x.

| Box | Right-facing fight (texture) | Same box in pack x | **Left-facing fight (the usual one), displayed = pack x** |
|---|---|---|---|
| Hurtbox | 107–256 | **143–292** | **107–256** |
| Sweep | 197–346 | 53–202 | **17–166** |
| Charge | 237–296 | 103–162 | **67–126** |
| Both-facing hurtbox intersection | 143–256 | **143–256** | 143–256 |

- **The hurtbox does not flip** (W0-2). The art therefore cannot be centred for both facings at once.
- The targets below meet the brief's right-facing numbers, as the D2 report measured them. They also keep the torso inside the **both-facing intersection, pack x 143–256**, so hits register either way.
- The residual mismatch in left-facing fights (art about 35 px short of the sweep and charge boxes) is a gameplay-code issue for the lead (README, G-1). It is not to be fixed in art.

### Measurement definitions (reproducible; used by the D2 report or calibrated to it)

- **Body centroid x:** mean x of opaque pixels in rows 170–269, right-facing texture. This reproduces the D2 report exactly: idle0 187, rear 168, stomp 190, charge 157, bleed 186, sweep 206.
- **Top row:** the first row with an opaque pixel. **Front:** the right-most opaque column, right-facing.
- **Antler stability:** IoU of the opaque masks of the top 70 rows of two frames, each window starting at that frame's own top row. Reproduces D2: idle0/1 0.85; walk 0.58, 0.58, 0.63, 0.60.
- **Contact:** a hoof whose lowest opaque pixel is on row 269.
  - Near-side hooves plant on 269.
  - Far-side hooves may sit 1–3 px higher (3/4 perspective, as in D2).
  - A hoof ≥6 px above its plant row reads as lifted.
- **M-ember (diagnostic only):** count of opaque pixels with R≥150, R−B≥70, R−G≥50.
  - D2: idle0 128, bleed 558, so Δ = 430.
  - D: idle0 83, bleed 1188, so Δ = 1105.
  - The report's "658 vs 145" used an unrecorded metric and could not be reproduced (README, U-1).
- **M-dark (diagnostic only):** opaque pixels with luma < 40.
  - D2: idle0 120, bleed 104.
  - D: idle0 576, bleed 668.

## 2. Identity and topology (all 16 frames; M-MG is the authority)

1. **Body:**
   - a deer-like quadruped: long slender deer legs, each "as thick as a temple pillar";
   - a wolfish deer head with pointed ears and amber glowing eyes;
   - a pale grey-cream mane on the neck and chest;
   - bark-grain hide with an old-moss blanket on the back, small white flowers in the moss, and hanging vines and moss strands;
   - tan shelf fungi on the shoulder, flank and haunch;
   - grey stone cloven hooves;
   - a tufted tail.
2. **Plates and rune:**
   - a **grey stone shoulder plate with the cream-gold spiral rune** (the brightest body accent);
   - a smaller stone **haunch plate with a carved spiral**.
   - The count, position and size stay fixed across all frames.
3. **Linh Suy:** dark veins in the hide cracks. They are subtle in phases 1 and 3 and burst in `mg_bleed`.
4. **Antlers. Pack faces left, so the near side is the viewer's side.**
   - **Living antler.** Near side; it rises **up and forward over the face**.
     - Twisting mossy wood, green leaf clusters, white five-petal flowers with gold centres, moss streamers.
     - At 1×, at least **5 flowers** must stay legible (3–5 px each).
     - It must read **green** against the canopy. A darker leaf core and lighter top-lit leaf edges separate it from the canopy (D report finding 5).
   - **Charred antler.** Far side; its main beam runs **back toward the tail**, then forks **up into its tines**, as in M-MG.
     - Bare, charcoal-black wood (prose: "trụi lá, cành khô, đen như than").
     - Ash-grey highlights on its top-lit edges, so it separates from dark trunks.
     - Thin **amber** ember cracks.
     - **Two** narrow, faded, muted-rust cloth strips hang from its lower beam: ≤3 px wide and ≤30 px long at 1×, with ΔRGB > 24 from `#C8323C`.
   - **Topology lock.** Count the branch tips of each antler on the M-MG crop (SC-1 §1) and record them in the antler key (§3). Every frame must show the same counts and the same branching order.
     - Foreshortening, rotation with the head and occlusion are allowed.
     - Adding, removing, swapping or mirroring tines is not.
   - **Asymmetry at 1×:**
     - The charred antler's visible silhouette (hand mask) is **at least 0.6× the living antler's** in every frame where the head is up (idle, walk, rear, stomp, bleed, hurt).
     - The charred antler is not hidden behind its ribbons (the D2 fault).
     - Its tines must break the silhouette above the back.
5. **Crown size.** The approved master's crown is taller than the ≤205 px standing cap allows at the D2 body scale. As in D2 (accepted by the handoff), the crown may be **lower and wider** than M-MG, but topology, sides and materials follow M-MG.
   - This is a known reconciliation, not a design change.
   - The body scale stays D2's: idle body length about pack 77–315, height 191.
6. **Unchanged across all 16:**
   - body scale;
   - plate, rune, fungi and flower placement on the body (rotated with the pose);
   - eye colour;
   - ribbon count;
   - hoof material;
   - palette families;
   - no outline edge (E-2, SC-1 §8).

## 3. Work order

1. **Antler key (lock first).**
   - Repaint `mg_idle0`'s antlers only, to the topology above: base canvas = D2 `mg_idle0`; slot 2 = the M-MG crop.
   - Composite the result back into D2 `mg_idle0` through a hand-drawn **antler mask**. The mask covers everything above the brow and ear line, plus the antlers' overlap with the mane. Every pixel outside it stays byte-identical to D2.
   - Submit it to the lead and critic. **Nothing else is produced until the antler key is approved.**
2. **Twelve keep-frames: antler-only edits.**
   - Frames: `mg_idle0`, `mg_idle1`, `mg_walk0`–`3`, `mg_low`, `mg_sweep`, `mg_bow`, `mg_hurt`, `mg_stun`, `mg_down`.
   - Same method. Slot 3 = the approved antler key.
   - Pixels outside each frame's mask stay byte-identical to D2. Prove it with a diff image.
3. **Four repaints: whole frame.**
   - Order: `mg_rear`, then `mg_stomp` (rear is its continuity reference), `mg_charge`, `mg_bleed`.
   - Slot 1 = the nearest D2 frame (named per key); slot 2 = M-MG; slot 3 = the approved antler key, or the preceding approved pose.
4. **Set review:**
   - the 16-frame contact sheet, left-facing and mirrored;
   - 1× and 3× composites on E1-RT at both camera ends;
   - the D2 versus D3 comparison;
   - every measurement in §5.

## 4. Per-key briefs

### Keep-frames (D2 pose and registration unchanged; antler mask only)

| Key | Why it stays | Constraint on the antler edit |
|---|---|---|
| `mg_idle0`, `mg_idle1` | Pass: on screen, stable | Antler-window IoU idle0/idle1 ≥ **0.85** (D2 0.85). Top row ≥ 79 (no higher than D2) |
| `mg_walk0`–`3` | Pass: real alternating contacts, readable four-beat cycle | Same antler drawing moving rigidly with the head bob. Consecutive antler-window IoU ≥ **0.75** (D2 0.57–0.64), so the shimmer goes. Top rows ≥ D2's (81, 85, 87, 89) |
| `mg_low` | Pass: a clear tell (sweep, fury, charge) | Antlers lowered forward as in D2. Do not raise the top row above 99 |
| `mg_sweep` | Pass: lowered antlers in the sweep band | Antlers stay inside rows 226–269 at their leading edge. Front ≤ texture 346 (pack ≥ 53) |
| `mg_bow` | Pass: phase 3 recognition, head lowered to his chest | Antlers arch forward as a canopy (prose: "sượt qua hai bên vai anh") |
| `mg_hurt` | Pass | Top row ≥ 76 |
| `mg_stun` | Pass | |
| `mg_down` | Pass: collapsed | Both antlers on the ground. The living antler keeps its leaves (it dies only after the fight, prose l. 481) |

### `mg_rear`: roots tell (base: D2 `mg_rear`; continuity: antler key)

**Read:** the guardian rises to bring its weight down. It must look dangerous before the roots strike.

**Pose:**
- forequarters raised;
- both forelegs folded and lifted;
- spine steep;
- weight over planted hind legs;
- neck arched back, **head and crown tilted back toward the tail**, so the crown does not climb as high as the forehooves.

| Target | Value | D2 |
|---|---|---|
| Top row | **≥ 65 (hard)**; **≥ 72 target** | 58 |
| HUD | With the compact HUD (ends row 78) a crown at rows 65–78 still overlaps when the boss stands at the view's left. With the default HUD (row 100) no rearing pose can clear it. Residual overlap is a HUD-layout decision (README, G-2), not an art target | |
| Forehooves | Both lowest pixels ≤ row 229 (lifted ≥ 40 px) | |
| Hind hooves | Both planted, near on 269, far ≤3 px higher | texture 129–151, 176–196 |
| Body centroid | texture **170–195** (pack 204–229) | 168 |
| Front | texture ≤ 300 (pack ≥ 99) | 278 |
| Silhouette vs idle0 IoU | ≤ 0.45 | 0.37 |

### `mg_stomp`: roots active, 200 ms (base: D2 `mg_stomp`; continuity: **the approved D3 `mg_rear`**)

**Read:** the impact. The raised weight lands through a planted forehoof and the ground answers.

**Why D2 failed:** all four hooves were planted like a stand (contacts texture 87–107, 153–174, 229–252, 279–301), which read as a step.

**Pose:**
- the **near forehoof driven down and planted well ahead**, pastern compressed;
- the far forehoof landing just behind it, or ≤6 px off the ground;
- **shoulders and withers dropped** (compression);
- neck and head driven down and forward;
- hind legs extended and pushing from the same spots they held in `mg_rear` (no sliding between tell and strike);
- haunch higher than the shoulders, so the weight visibly moves forward.

Optional: a few earth clods or cracked turf attached to the near forehoof's contact, ≤12 px tall, connected to the silhouette. No floating particles; the runtime roots and dust carry the rest.

| Target | Value | D2 |
|---|---|---|
| Near forehoof contact | planted on 269; span centre texture **270–300** (pack 99–129) | 279–301, no impact pose |
| Hind hooves | same columns as D3 `mg_rear` ±4 px, planted | |
| Withers | ≥ **10 px lower** than `mg_idle0`'s withers (measure the top of the back above the shoulder plate) | |
| Top row | ≥ 95 (head down) | 89 |
| Body centroid | texture **195–210** (pack 189–204): forward of idle's 187 | 190 |
| Front | texture ≤ 335 (pack ≥ 64) | 329 |
| Silhouette vs idle0 and walk0–3 IoU | ≤ 0.55 each (D2: 0.61 vs idle0, 0.65 vs walk0) | |

The sequence rear → stomp → idle0 must read as one action at full speed and at 0.25× speed.

### `mg_charge`: charge active, held 900 ms at 260 px/s (tell `mg_low`; recovery `mg_idle1`)

Base: D2 `mg_charge`; continuity: D2 `mg_low`.

**Read:** a head-down battering rush, antlers lowered as a ram.

**Why D2 was partial:** the long, stretched body trailed behind the hurtbox: centroid texture 157, rear pixel texture 9 (pack 390).

**Pose:**
- a **gathered gallop**: hind legs driving **under** the barrel, not trailing;
- body shortened and bunched;
- head low, antler crown forward;
- one forehoof leading on the ground. A single held frame slides at 260 px/s, so never plant all four.

| Target | Value | D2 |
|---|---|---|
| Front (lead antler or muzzle) | texture **≤ 296** (pack ≥ 103), at rows 200–269 inside the charge box | 296 ✓ |
| Body centroid | texture **≈182 (176–195)** (pack 204–223) | 157 ✗ |
| Torso (withers to rump) | inside texture/pack **143–256**, the both-facing hurtbox intersection | trails to 9 |
| Rear-most pixel | texture ≥ 60 (pack ≤ 339) | 9 |
| Contacts | exactly one forehoof on 269 | one |
| Top row | ≥ 120 | 129 |

### `mg_bleed`: phase 2 tell and active (1.1 s held; recovery `mg_idle0`)

Base: D2 `mg_bleed`; continuity: the antler key.

**Read:** canon (Ch. I §8; strings `boss.mocGiac.p2`): "Những đường gân đen vỡ ra. Nhựa đen phun thành sương." The **black veins burst** and **black sap sprays out** as poison mist. Art Bible §4: Linh Suy is dark veins, "burned from inside".

**Why D2 failed:** the cue was a few faint warm streaks on the legs.

**Pose:**
- braced and convulsing: legs splayed a little wider than idle, all four planted;
- **back hunched** (withers 4–8 px higher than idle);
- head low and twisted, mouth open.

**Surface:**
- **dark veins widened into open cracks** across the neck, shoulder, flank, haunch and legs;
- **≥6 jets of black sap** leaving the cracks, each 6–20 px at 1× and attached to the body. They are dark and opaque (binary alpha), with no soft mist; the runtime burst carries the mist;
- **amber-orange heat** (hue about 18°–45°) lining the crack lips and the charred antler's cracks; the inside burns;
- the rune stays visible, so identity holds.

**Red:** none (SC-1 §4). D's cue was strong but red. Its strength is the reference, not its hue.

| Target | Value | D2 → D |
|---|---|---|
| M-ember Δ (bleed − idle0) | **≥ 900** (diagnostic) | 430 → 1105 |
| M-dark Δ (bleed − idle0) | **≥ +600** (diagnostic; the sap and open veins) | −16 → +92 |
| #C8323C within 24 | 0 | 0 |
| Silhouette vs idle0 IoU | ≤ 0.70 (hunch and jets change the outline) | 0.74 |
| Top row | ≥ 79 | 86 |
| Body centroid | texture 180–195 | 186 |

The cue must read at **1× in a still**, beside D's `mg_bleed`, judged by the critic. The metrics only flag a candidate for review.

## 5. Set acceptance (producer's self-check before review)

- [ ] 16 keys, each 400×270, left-facing; binary alpha; feet on 269; no opaque pixel on row 0 for standing poses.
- [ ] Twelve keep-frames: a diff proves change only inside the antler mask.
- [ ] Antler tip counts equal the key's in every head-visible frame; sides never swap; 2 ribbons; living antler ≥5 flowers at 1×; charred antler ≥0.6× the living antler's area (head-up frames).
- [ ] Antler-window IoU: idle ≥0.85; walk consecutive ≥0.75.
- [ ] Every row of §4's target tables met, or the key is reported as failed, never silently passed.
- [ ] Standing heights ≤205 (the rear may reach 205; rows ≥65).
- [ ] No pixel within 24 of `#C8323C`; no saturated red; eyes amber.
- [ ] Evidence:
  - contact sheet;
  - 1× and 3× composites on E1-RT, left end (camera 300) and right end (camera 480);
  - D2 versus D3 sheet;
  - rear → stomp → idle0 and low → charge → idle1 strips at full and 0.25× speed;
  - provenance JSON per frame.
- [ ] The runtime engineer integrates behind its own flag value (e.g. `boss=d3`; the whitelist change is theirs). Review with `cuuvuc-art-review` before any promotion.
