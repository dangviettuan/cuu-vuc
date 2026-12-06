# Packet E1-APP: approach transition, world x 0–300 (W1-4)

- **Version:** E1-APP r1, under [SC-1](style-card.md), 2026-12-03. Not art approval.
- **Asset:** `thanh-moc-approach`, an environment plate for the boss test arena `ch1-boss-mocGiac`.
- **Realm:** Thanh Mộc.
- **Narrative function:** the threshold into **Lõi Mộc Giác**, the grove built around an ancient Mạch node (Ch. I §2). The path leaves the darker, root-choked Rừng Sâu and opens into E1's light well.
- **The problem it fixes:** before the arena locks, the v0.9 backdrop shows left of world x 300, with a hard vertical seam (E1-APP still, camera 32).
- **Authority:**
  - E1-RT (the join) and E1-M (materials, colour, detail): trial candidates, used as the reference;
  - RC-DIR (roots as architecture, light well);
  - stage data `game/src/data/stages/ch1-bosses.ts`;
  - SC-1.

## 1. Fixed geometry (from code and the E1 report)

| Item | Value |
|---|---|
| Stage | width 980, groundY 304; the arena locks at x 300–960 with the camera scrolling 300–480 |
| Approach span | **world x 0–300**. E1-RT covers x 300–980, y 0–270 view, scroll factor 1 |
| Camera before lock | follows the hero from start x 60; scrollX 0 → 300. At scrollX 0 the view shows the approach x 0–300 **beside** E1 x 300–480, so the two are always judged together |
| Vertical | view y 0–270 = world y 90–360. **Ground (lane top) at view y 214** = 3× row **642** (E1's painted lane begins at rows 210–215 across the fight area) |
| Gameplay objects drawn over the plate (not to be baked) | **v0.9 Mạch shrine** at x 220 (64×62 px sprite; its footprint is about x 188–252 if centre-anchored; the runtime engineer confirms the anchor) · **antidote herbs** at x 120 and 140 on the ground · hero start x 60 · Diệp following · falling yellow leaves and motes |
| Screen furniture | HUD at the top left (up to view y 22 compact or 44 default); the control-hint strip covers about the bottom 35 view px. Nothing important goes there |
| Deliverable resolution | **3×, as E1:** the plate is **900×810** for 300×270 logical. Full RGB (exception E-1). No 1× or 2× unless the lead asks; the runtime filters E1 the same way |

## 2. The seam at world x 300 (E1-RT column 0)

- **E1 pixels are never edited, stretched, mirrored, sliced or re-used as approach art.** The approach is new art whose **rightmost column (899)** continues E1-RT's **column 0**.
- **What E1's left edge contains** (E1-RT, 3×; the producer's own crop `e1-left1080.png`, SC-1 §1):

  | Rows | Content | Mean colour, columns 0–2 |
  |---|---|---|
  | 0–120 | dark canopy foliage and hanging vines | `#14231a` (r0), `#162b1e` (r100) |
  | 120–430 | the **great tree's trunk and buttress roots**, cut by the frame edge (mossy bark, shelf fungi further in) | `#244b38` (r200), `#2a3e31` (r300), `#293231` (r400) |
  | 430–600 | dark root bases and undergrowth; a cluster of **red spider lilies** cut at the edge (rows 510–600) | `#1c2d25` (r500), `#4e5d38` (r600) |
  | 625–690 | bright moss and grass lane; lane top on row 642 | `#5f8953` (r642), `#456632` (r700) |
  | 690–810 | dark foreground ferns and stones | `#0c1a1a` (r800) |

- **Nearby E1 landmarks** belong to E1 and must not be duplicated:
  - the stone lantern at world x about 307–352;
  - the carved round stone disc (about 65 px across) at x about 355–420;
  - red banners from x about 328 onward.
- **Seam acceptance:**
  1. Composite approach and E1-RT side by side; check at 1× and 3×, camera 0, 100, 200 and 300.
  2. Structural continuity across the join: trunk and root edges, vine lines, lane top row (642 ±1), fern and stone masses.
  3. Colour: per 8-row band, mean absolute RGB difference between approach column 899 and E1 column 0 ≤ **16**; no band over 32.
  4. No visible vertical line at 1× in motion (camera pan clip).
  5. Do not cross-fade onto E1. Any blending happens inside the approach only.

## 3. Content brief (left to right; all at E1's scale and materials)

- **x 0–110: Rừng Sâu edge.**
  - A darker, denser canopy; less light reaches the floor.
  - Old trunks and roots knotted together.
  - Some **yellowing leaves with dark veins** (Linh Suy) on low branches, which matches the stage's yellow falling leaves.
  - Not a dead zone: the dying is at the edges, not here.
- **x 110–250: roots as architecture.**
  - The **great tree's outer buttress roots** rise and arch over the path to form a natural gate into the grove.
  - Under it is a slightly opened, stone-edged clearing where the **gameplay shrine stands at about x 188–252**.
  - Paint a calm, mid-dark backdrop behind the shrine's footprint (rows 456–642 at 3×) so the v0.9 shrine sprite reads. **No baked shrine, steps or offerings.**
- **x 250–300: the join.**
  - The trunk and buttress mass widens into E1's trunk at column 0.
  - Vines, moss and the dark root bases continue E1's.
  - The lane stays continuous.
- **Light:**
  - one key light **from far above**;
  - dappled spots on the lane and roots in x 0–200;
  - brightening toward x 300, where E1's shafts begin;
  - no new light sources: no lanterns, no glowing windows (E1's lantern is the only one here);
  - Mạch green only if a root seam shows the node's glow, as accent 1, small.
- **Depth layers:**
  - far: haze and far trunks, values near E1's `#428284` and `#7a9a8d`;
  - mid: trunks, roots and the arch, near `#54755c`, with darker undersides;
  - lane: `#7e9941` to `#96a446`, the brightest band;
  - under-lane foreground: `#263a27` and darker, ferns and stones.
- **Lane:** a clear walkable band, top on row 642 across all 900 columns. Nothing on it that looks solid (there are no colliders): only moss, grass, small stones and roots flat in the ground.
- **Scale:** hero 48 logical = 144 px at 3×. Doors, steps or stones read against him as in E1. Stone lantern about 45 logical px; the carved disc about 65.
- **Excluded:**
  - characters, animals or the boss;
  - UI, text, signs with letters, watermarks, borders or frames;
  - new banners or red cloth.

## 4. Red

- E1 already has red banners and lilies (exception E-3, pending owner).
- The approach adds **no** red, except where finishing the lily blooms **cut at the seam** needs it: at most the clipped flower heads, within 20 px of column 899. Count them in the provenance.
- Everything else stays out of the reserved-red family (SC-1 §4).

## 5. Master (≥ 1980×810) and generation recipe

**What the master must contain.**
- 1980×810 minimum at 3×, i.e. **world x 0–660** at view y 0–270:
  - columns **0–899** are the new approach;
  - columns **900–1979** reproduce E1-RT columns 0–1079 (world 300–660). They are conditioning context only.
- The full view height: canopy top to foreground bottom, with the light well and canopy intact. (The earlier wide crop lost the top of the light well.)
- One composition, not a presentation board: no panels, labels, characters or UI.
- The lane top on row 642 for the full width.
- Only master columns 0–899 are delivered as the approach. The E1 portion of the output is discarded; true E1-RT stays in the game.
- **Layered sources:** far, mid, lane and foreground, each 900×810 RGBA, composited exactly to the delivered flat plate.
  - Separate the layers by hand-masking the generated master. Record the masks.
  - For this trial the plate is used **flat at scroll factor 1**, so the join with E1, itself a flat plate at factor 1, holds at every camera position.
  - Real parallax would need E1 split into layers too. That is a separate, later asset.

**Qwen-Image-Edit recipe** (SC-1 §9):

| Field | Value |
|---|---|
| Canvas (slot 1) | 1984×816, built deterministically. Columns 904–1983, rows 3–812 = E1-RT columns 0–1079 (pixel copy). Columns 4–903 = flat neutral `#2a3a30`, optionally a rough hand-painted **value-block** sketch of §3 (input only, logged, never shipped). Pad columns 0–3 and rows 0–2 and 813–815 = edge-replicated |
| Slot 2 | E1-M (materials, colour, rendering) |
| Slot 3 (optional) | RC-DIR crop x 0–1000, y 0–540 (root arches, light), with the instruction "no banners, no cloth, no people" |
| Size | `--width 1984 --height 816`. If memory fails, try `--vae-tiling`, then `--low-ram`. **If it still fails, report it. Never generate smaller and upscale to claim 3×** |
| Instruction | "Extend the forest scene of the first image to the LEFT. Paint the empty left part as a continuous continuation of the right part, which must stay exactly as it is. Same painted pixel-art style, palette and light as the second image: one soft light from far above, misty teal background, giant mossy roots forming a natural arch over the path, a darker denser forest at the far left with some yellowing leaves with dark veins. A continuous flat grassy walking lane at exactly the same height as on the right, dark ferns and stones below it. No people, no animals, no buildings, no lanterns, no banners, no cloth, no text, no border." |
| Negative | `people, character, animal, creature, deer, text, letters, sign, banner, flag, cloth, ribbon, red, lantern, house, shrine, frame, border, panel, presentation board, mirrored, symmetrical repeat, seam, blur` |
| Seeds | 4 per pass; keep all raw output |
| Post | Crop the output `1980:810:4:3` (master, archived). Cut master columns 0–899 to the approach. Run the seam check (§2) against **true E1-RT**, not the regenerated copy. Hand-repair inside the approach only. **No stretching, mirroring, tiling or nonuniform scaling at any step** |

**Iteration:**
- If one pass can't produce a coherent 900-px extension, extend in overlapping passes from the seam leftward, each anchored on the previous approved strip.
- Record every pass.
- Do not stitch unrelated generations.

## 6. Acceptance

- [ ] 900×810 flat plate plus 4 layer PNGs plus the ≥1980×810 master; provenance JSON with every input SHA.
- [ ] Seam checks (§2) pass. The lane top is on row 642. Scale matches E1.
- [ ] No characters, UI, text, frames, or baked gameplay objects. No new red beyond §4.
- [ ] Evidence:
  - stills at camera 0, 100, 200 and 300, at 1× and 3×, with the v0.9 shrine, herbs, hero and Diệp in place (runtime engineer's trial flag);
  - one approach pan clip;
  - side by side with the old approach still.
- [ ] Independent review (`cuuvuc-art-review`) before any promotion.
