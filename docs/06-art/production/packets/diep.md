# Packet DIEP: Diệp complete set (W1-3)

- **Version:** DIEP r1, under [SC-1](style-card.md), 2026-12-03. Not art approval.
- **Asset:** `diep`, keys `d_*`: **18 keys**, kit-invariant.
- **Narrative function:**
  - A Hộ Lâm warden and the hero's companion in Ch. I–IV.
  - Composed, upright and practical. She fights beside him without taking the fight from him.
  - Her thrust and her wide, controlled sweep are the moves her Ch. VIII duel will echo (DB N6), so they must be memorable shapes.
  - In I-2 the same frames are used by the **sparring foe** (`SPAR_DIEP`).
- **Authority:**
  - **Contract:** `../contracts/diep.json` (exact clips, ms, ally and spar hit rects).
  - **Canon:** R-DB N7, picks A.
  - **Rules:** this packet and SC-1.
- **One master first:** `d_idle0`, approved before the other 17.

## 1. Identity lock (every key)

- **Build:** athletic, a little taller than him. **51 px** standing, rows 26–76.
- **Posture:** upright and composed, shoulders level; never hunched in neutral poses.
- **Hair:** **short, practical black hair** `#171312`, cut at about jaw or nape length.
  - **No bun, no top-knot, no long tail.** The Batch B candidate and the RC-DIR concept both show a bun; neither is canon (README, C-1 and C-2).
- **Face and skin:** `#c99372`; a straight, level look forward.
- **Costume:**
  - **green-grey layered warden coat `#56685a` to mid-thigh**: an outer panel over an inner one, with a back panel that lifts in motion;
  - shirt `#7d8a74`, belt darker coat tone;
  - trousers `#3d4640`;
  - **wrapped forearms** `#b6ab8f`, plus a wrap band on the shins;
  - boots `#2e2620`.
- **Charm (silhouette anchor):**
  - **small wooden charm `#a57a46`** on a dark cord at the throat or upper chest;
  - ≥2×2 px at 1×, visible in **every** key, including `d_down`;
  - never removed or hidden behind the spear.
- **Spear:**
  - **≈56 px** in total: shaft `#6e5233`; leaf-shaped head `#b9c2c4` with a `#e3eaec` highlight; a pale wrap binding under the head;
  - longer than she is tall;
  - the same length in every key. Foreshortening is allowed only where the angle demands it, never shortening to fit.
- **Spear carry:**
  - In this ally and sparring set she holds the spear: upright at rest, levelled in combat. That is the contract's poses.
  - N7's "spear across her back" is the travel and cutscene carry. It is not part of these keys (a routine resolution, not a canon change).
- **Not now:** no bonding mark (that comes after Ch. V); no Hội attire.
- **Light and outline:**
  - Top-lit (SC-1 §2).
  - A 1 px coloured edge on her own silhouette. **Her runtime `_ol` ring is built but never drawn** (W0-2 note 6), so her own edge is her only outline: make it firm.
  - Keep 1 px transparent margin on every cell edge.

## 2. Cell, anchor and gameplay geometry (from code)

| Item | Value |
|---|---|
| Cell | 96×80, untrimmed; drawn facing right; `flipX` mirrors her |
| Sole row / centre | 76 / x 48; origin (0.5, 1); ally sprite y = groundY + 4 |
| Hurtbox | 10×46 @ (43,30): x 43–52, y 30–75 |
| Upright spear (idle, walk) | reaches about row 7 (the generated frames). Keep the tip at row ≥ 1 |
| **Ally thrust** (`d_thrustA`, 120 ms active) | hit x 53–98, rows 42–73 |
| **Ally sweep** (`d_sweepA`, 160 ms active) | hit x 53–90, rows 42–73 |
| **Spar thrust** (I-2 foe; parryable) | x 51–96, rows 38–67 |
| **Spar sweep** (I-2 foe; not parryable, dodge it) | x 51–88, rows 40–79 (the cell bottom; spar boxes sit 4 px low, W0-2 note 5) |

**Registration:**
- **`d_thrustA`:** the spearhead tip at **x 92–94** (the drawable limit is 94; the ally box runs to 98), centred in rows 44–64, so it sits inside both the ally and spar bands. The thrust smear trails behind the head along the shaft line.
- **`d_sweepA`:** the spearhead at the **end** of a low forward-and-down arc, tip at **x 86–89**, rows 56–74. The arc smear passes through rows 42–73.
- **Wind-ups** (`d_thrustW` spear drawn back; `d_sweepW` spear raised high behind): the spearhead stays **behind x 60**, so the tell never reads as contact. These are the readable tells the player learns to parry (thrust) and dodge (sweep) in I-2, so make them **unmistakably different** at 1×.

## 3. Clip families (ally clips; spar clips reuse the same keys)

| Family | Keys | Timing (ms) | Pose intent |
|---|---|---|---|
| **Idle** | `d_idle0`, `d_idle1` | 420 loop (spar 320) | Upright, spear upright in the front hand, butt on the ground beside the front foot. **Breathing only** (1 px bob). The charm stays in view |
| **Walk** | `d_walk0`–`3` | 150 each; `step` on 0 and 2 (spar 130) | Composed walk, spear carried upright; contact, passing, contact, passing with alternating feet; ±3 px stride; no foot sliding |
| **Run** | `d_run0`–`3` | 95 each; `step` on 0 and 2 | Spear **carried low and level** (about −12°), one hand, grip slid back; lean 1; coat back panel lifts on alternate frames; feet alternate; lift on 1 and 3 |
| **Guard** | `d_guard` | held; also the last recovery frame of thrust and sweep | Two-handed, spear angled about −18° forward-up, feet apart; the base combat stance |
| **Thrust** | `d_thrustW` → `d_thrustA` → `d_thrustR` → `d_guard` | 300 → 120 → 228 + 152 | W: weight back, spear drawn back level, two hands. A: full extension, front foot forward (dx +7), lean 3, smear. R: drawing back to guard |
| **Sweep** | `d_sweepW` → `d_sweepA` → `d_thrustR` → `d_guard` | 380 → 160 → 210 + 210 | W: spear raised high (about −70°), body coiled back. A: a wide, controlled sweep down and forward (about +18°), deep stance (bob 3), smear arc. `d_thrustR` must also read as a sweep recovery |
| **Hurt** | `d_hurt` | 260 (spar 140; spar stun holds it) | Rocked back, spear tilted (about −50°), not dropped |
| **Down** | `d_hurt` → `d_down` | 160 → held (`thud` in spar) | **Down on one knee, leaning on the upright spear.** She never dies (DB N6): she is knocked down, gets up after 6 s, and is never lying flat |

**Animation principles:**
- active frames show the centre of mass committing forward;
- the coat's back panel lags;
- the spear's length and grip spacing stay consistent: the two hands about 12 px apart on the shaft.

## 4. Contrast against E1 and Reset C

- Her coat `#56685a` (luma about 98) is even closer to E1's mid-band than his.
- Separate her by:
  - value: black hair, dark trousers and boots as anchors;
  - the pale forearm and shin wraps and the spear head as bright notes;
  - the warm charm and skin against the cool teal;
  - the top rim and her firm coloured edge (no runtime ring).
- She must stay **distinct from the hero side by side**: taller and upright, short hair against his tail, the spear against his sword. Coat hues stay as picked (`#56685a` against `#4b5f45`). Do not recolour to separate them.
- **Acceptance:**
  - mean luma contrast ≥30 against the local background in E1-LE and the Reset C wide still;
  - charm and spearhead readable at 1×.

## 5. Known defects to avoid

| Source | Defect |
|---|---|
| Batch B `diep-b` (Reset C report) | **Top-knot or bun** (non-canon); spear length left open; only 11 poses (idle1, walk, sweep strike and down stayed v0.9, so clips mixed costumes); its thrust tip reaches x 80, about 18 px short of the box |
| RC-DIR concept | Bun and a different costume (bare shoulders, pale skirt panels): **not canon**. Use it for rendering only |
| v0.9 generated | Fallback, not aesthetic reference. `d_thrustA` and `d_down` clip at the cell edge (W0-2) |

## 6. Recipe specifics (fill SC-1 §9)

- **Canvas:** 768×640, k = 8. Sole row 76 = canvas rows 608–615. Centre x 48 = canvas x 384–391.
- **Master (`d_idle0`):**
  - slot 1: an 8× pose-blocking canvas from the contract's generated `d_idle0` silhouette (input only, never shipped);
  - slot 2: RC-DIR cropped to Diệp, with the instruction: "short black hair cut at the jaw, no bun; green-grey layered warden coat to mid-thigh over trousers; wooden charm on a cord at the throat";
  - hex colours from SC-1 §5 in the prompt.
  - Approval first.
- **Later keys:** slot 1 = the contract silhouette of the key or the previous approved key; slot 2 = **the approved master**; slot 3 = the previous key in the clip.
- **Costume lock text:** "Same woman as the second image: tall, upright, short black hair, green-grey layered warden coat to mid-thigh, darker trousers, pale cloth wraps on the forearms, small wooden charm on a cord at the throat, a 56-pixel-long warden spear with a pale steel leaf-shaped head. No bun, no ponytail, no red."
- **Acceptance (atomic set):**
  - all 18 keys, one costume;
  - §2 registration;
  - standing heights 51 ±1;
  - the charm in every key;
  - spear length constant (measure the tip-to-butt line on every key where the whole spear shows);
  - contact sheet, 1× and 3× composites beside the hero on E1-RT, ally and spar clip strips;
  - provenance.
