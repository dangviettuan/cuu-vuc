# Packet HERO: protagonist complete sets (W1-2)

- **Version:** HERO r1, under [SC-1](style-card.md), 2026-12-03. Not art approval.
- **Asset:** `hero`, keys `p_*`: **69 keys**, all weapon-varying.
- **Narrative function:** the player character. An ordinary, lean forest-raised young man, not a chosen one (PB L1–L2). Class is a path layered on one identity.
- **Kits:**

  | Kit | Weapon | Mentor | Keys used |
  |---|---|---|---|
  | `prologue` | brush-knife | none | 65 |
  | `kiem` | sword | Lão Trụ | 65 |
  | `anh` | twin blades | Én | 65 |
  | `linh` | staff | Bà Rêu | 66 |
  | `co` | crossbow | Toản | 47 |

  That is 308 drawings in all (W0-2).
- **Authority:**
  - **Contract:** `../contracts/hero.json` (exact clips, ms, tags, hit rects, per-kit key lists).
  - **Canon:** R-PB L1–L2, picks B.
  - **Rules:** this packet and SC-1.
- **Order** (ledger W1-2):
  1. **sword (`kiem`) set first**;
  2. then `prologue`;
  3. then `anh`, `linh`, `co`.
- **One master first:** `p_idle0` for `kiem`, approved before any other key.

## 1. Identity lock (every key, every kit)

- **Build:** lean, wiry, average height. **48 px** standing, rows 25–72, hair tail included.
- **Head:**
  - dark hair `#1f1a19`, loosely tied back into a **short tail** that trails motion;
  - stray strands at the front;
  - open face with slightly tired eyes; skin `#d9a27c`.
- **Costume:**
  - **knee-length grey-green field coat `#4b5f45`**, open over a tan tunic `#8a6a45`, with belt `#4a3424`;
  - **dark trousers `#3f3a33`**;
  - pale leg wraps `#a99a78`;
  - boots `#3a2a20`.
  - The coat's hem is the main secondary-motion mass.
- **Satchel:** a **diagonal strap** `#5e3f27` from the near shoulder to the far hip, carrying the Father's tool **satchel** `#7a5534` at the back hip. It is a silhouette anchor in every frame.
- **Red thread `#C8323C`:**
  - a loop on his **LEFT wrist**, ≥2 px, visible in every frame where that wrist shows;
  - the only reserved red on him. **No head ribbon, no red sash**, no other red.
- **Avoid:** glowing marks, heroic armour, white or gold "chosen one" colours. The chest scar is never shown in gameplay frames.
- **Facing and hands:**
  - Drawn **facing right**; the runtime mirrors him with `flipX`.
  - Facing right, his **left arm is the near (front) arm**. It **holds the weapon in every kit** and carries the thread, as the contract frames do.
  - The far (right) arm is free, except with twin blades (§3).
  - The mirrored left-facing frames show the thread on the near wrist. That is the accepted sprite convention, not a canon change.
- **Light:** top-lit only (SC-1 §2). A 1 px warm-pale rim on hair, shoulders and upper coat. Coat shadows on undersides and the hem's inner face.
- **Outline:**
  - The frame's own 1 px **coloured** edge: darkened local hue, never black.
  - The runtime adds the external dark `_ol` ring, so keep 1 px transparent margin on all cell edges: opaque only in x 1–70, y 1–74.

## 2. Cell, anchor and gameplay geometry (from code)

| Item | Value |
|---|---|
| Cell | 72×76, untrimmed; ADR-0011 frame names = keys |
| Sole row / centre | 72 / x 36; origin (0.5, 1); world row groundY |
| Hurtbox | 10×44 @ (31,28): x 31–40, y 28–71; symmetric, so flipping keeps it aligned |
| Ground hit band (active-tagged frames only) | rows **36–69**, from x 41 to the kit's front |
| Air slash band | rows 36–83, i.e. 11 px below the sole |
| Slash FX spawn | cell (40,44) on `swing` events (runtime FX, not baked) |
| Ảnh Kích blink cut | x 1–70, rows 36–69 |
| Phong Linh gust | rows 24–71, x 41–150 (runtime gust FX; the staff pose only aims it) |

**Hit-rect front (x) per kit and attack** (`hitRectCellFacingRight`; the drawable limit is **x 70**):

| Kit | light 1 / 2 / 3 | air | heavy | other |
|---|---|---|---|---|
| prologue (knife) | 69 / 69 / 73 | 63 | 77 | |
| kiem (sword) | 77 / 77 / 81 | 71 | 85 | riposte 85, Phá Thế 85 |
| anh (twin) | 71 / 71 / 73 | 65 | 79 | blink 1–71 |
| linh (staff) | 85 / 85 / 89 | 79 | 93 | phong 41–151 |
| co (crossbow) | none | none | 75 (stock bash) | bolt spawn per `hero.json` `kits.co.ranged` |

**Registration rule for active frames** (`p_aS p_aH p_bS p_bH p_oS p_oH p_airS p_airH p_parry`(phong) `p_recoil`):
- the weapon tip or the leading edge of its smear lies within **3 px of min(front − 1, 70)**;
- and the arc crosses rows 36–69 (air: down to the frame's bottom margin).

**Where the front is beyond 70** (sword, staff, most heavies), the art necessarily ends short. The cell is the limit (W0-2 note 2): **reach the cell margin, don't shrink the weapon, and report it.** Widening the cell is a code decision for the lead.

**Wind-ups and recoveries:** the weapon and body stay out of the hit band's far half, so a tell never reads as contact.

## 3. Weapon variants (fixed length per kit in every pose; drawn vs stowed follows the contract)

| Kit | In hand (active and blade-arm poses) | Stowed (locomotion, dodge, hurt, death, heal) |
|---|---|---|
| prologue | **Brush-knife (dao phát):** 15 px broad, dull, widening blade with a small hook at the tip; long wooden grip 4–5 px; no guard. A tool, not a weapon | Tucked through the belt, blade down and back |
| kiem | **Straight one-hand sword:** blade 22–24 px, crossguard 5 px, grip 3 px | Sheathed at the hip: grip forward-up, scabbard trailing back-down to about knee level |
| anh | **Twin short blades:** 12–13 px each, small guards. Front hand forward grip; **back hand reverse grip along the forearm** on every frame where the front arm holds a blade | Two short sheaths **crossed at the small of the back** |
| linh | **Plain wooden staff:** ≈40 px, held about a third along; head bound with a **green spirit charm** (`#9fe0a0` / `#6fb070`). No red on it (README, E-4) | **Slung diagonally across the back**, charm up behind the far shoulder |
| co | **Crossbow:** stock ≈20 px along the forearm, limbs ≈10 px square to it, string drawn, bolt head visible | On its sling at the hip, with a **bolt case** on the belt |

- **Stowed in these keys:** `p_idle*`, `p_blink`, `p_run*`, `p_runStart`, `p_skid`, `p_stop`, `p_takeoff`, `p_rise`, `p_apex`, `p_fall*`, `p_land*`, `p_d0`–`3`, `p_kneel`, `p_hurt*`, `p_death*`, `p_heal*`.
- **In hand** in every other key.
- **The weapon appears and disappears** between in-hand and stowed keys (e.g. attack to dodge) by design. Draw both states cleanly; don't invent a draw animation.
- **Kiếm Khách's "off-hand guard"** (Combat Bible §3) is not drawn in the contract and is not briefed here. It is a design gap (README, U-5); don't invent it.

## 4. Clip families (keys, ms at timeScale 1; full tables in `hero.json`)

| Family | Keys | Kits | Timing and tags | Pose intent and constraints |
|---|---|---|---|---|
| **Idle** | `p_idle0`–`5`; `p_blink` | all | 200/160/240/240/160/200 ms loop; blink 90 ms between `p_idle0` | **Breathing only**: bob 0–1 px, coat hem and tail settle. Feet, weapon and satchel fixed. `p_blink` = `p_idle0` with closed eyes, nothing else. `p_idle0` is also the last recovery frame of light A and B, so it must read as "ready" |
| **Run** | `p_run0`–`7` | all | 8×60 ms; `step` events on 0 and 4; timeScale follows ground speed (0.45–1.25) | Two strides: contact, down, passing, up ×2, with opposite arm swing. ±9 px stride; feet must not slide; lowest bob just after contact. Lean 2 px forward; coat and tail trail |
| **Run start, skid, stop** | `p_runStart`, `p_skid`, `p_stop` | all | 70 / 110 (`skid` event) / 90 ms | runStart: push-off lean. **skid:** body leaning back against motion, front foot braced; plays facing the *old* direction (flips by velocity). stop: settling |
| **Air** | `p_takeoff`, `p_rise`, `p_apex`, `p_fall0`–`1`, `p_land0`–`1` | all | 80; rise and apex held; fall 2×90 loop; land 60/70 | takeoff: knee drive. apex: tucked. fall: legs reaching. **land0:** compressed 5 px |
| **Light A** (down-diagonal) | `p_aW1 p_aW2` → `p_aS p_aH` → `p_aF p_aR` (+`p_idle0`) | prologue, kiem, anh, linh | e.g. kiem light1 37/46 → 34/34 → 75/58/34 ms | wind back and up; **`p_aS` carries the smear** (pale two-tone arc, attached); `p_aH` hold; follow-through low. Active registration per §2 |
| **Light B** (rising) | `p_bW1 p_bW2` → `p_bS p_bH` → `p_bF p_bR` | same | same pattern | Low wind, rising cut, smear on `p_bS` |
| **Overhead** (light 3, heavy, riposte, Phá Thế) | `p_oW1 p_oW2 p_oW3` → `p_oS p_oH` → `p_oF p_oR` | all (co uses heavy only: `p_oW3`, `p_oS`–`p_oR`) | heavy windup 167 ms on `p_oW3` (charged; the `p_charge0`/`1` loop at 70 ms before release) | Weapon raised high behind the head, deep crouch (bob 2–3), **`p_oS` smear**, **`p_oH` slam** (`slam` event), heavy follow-through |
| **Heavy charge** | `p_charge0`, `p_charge1` | all | 70 ms loop while held | Overhead hold with a slight tremble: coat and hair shift only |
| **Air slash** | `p_airW` → `p_airS p_airH` → `p_airF` | prologue, kiem, anh, linh | 67 → 42/41 → 200 | Legs tucked as at the apex; overhead chop forward and down; smear on `p_airS`; reaches the frame's bottom margin |
| **Dodge** | `p_d0`–`p_d3` | all | 32/69/69/60 ms | Low forward roll-dash: lean 4, bob up to 6, weapon stowed. Afterimage ghosts reuse these frames, so keep their silhouettes clean. `p_d1` also opens Ảnh Kích |
| **Guard and parry** | `p_g0`, `p_g1`, `p_parry` | prologue, kiem, anh, linh | guard 46 + 414; parry 100 + 110; block holds `p_g1`; unguard `p_g0` 120 | Weapon held up-forward across the body. `p_parry` = guard push (a clear impact brace). **Ngự Linh's phong reuses `p_g1`/`p_parry`** as a staff ward and thrust, so the staff pose must read as both |
| **Class-only** | `p_aim`, `p_recoil`, `p_kneel` (co); `p_plant` (linh) | as listed | shoot 100 aim, 90 recoil, 233 aim; setTrap `p_heal0` 150 + `p_kneel` 150; summon `p_g1` 152 + `p_plant` 228 | aim: crossbow levelled at the shoulder. recoil: kick back 1 px. kneel: one knee down setting a clamp trap at the feet. plant: staff planted upright, still |
| **Ảnh Kích** | `p_d1`, `p_aS`, `p_aH`, `p_aF`, `p_aR` | anh | 48/56/56 → 84/56 | Reused keys: the twin `p_aS` must read as a dash-through cut |
| **Heal** | `p_heal0`, `p_heal1` | all | 168 / 252 | Crouched, herb to the mouth, eyes closed on `heal1`. `p_heal0` doubles as Cơ Sư's set-trap crouch |
| **Hurt** | `p_hurt0`, `p_hurt1` | all | 144 / 176 | Knocked back, head snapped back, eyes closed on 0 |
| **Death** | `p_death0`–`3` | all | 160 / 200 / 150 (`thud`) / held | Stagger, knee buckle, fall. `p_death3` lying on the ground, within the cell; its weapon must not clip at the cell edge (W0-2: the generated sword and staff do) |

**Animation principles:**
- impacts show compression and a shift of the centre of mass;
- secondary motion (coat hem, tail, satchel) lags one frame;
- planted feet never slide except in the skid.

## 5. Contrast against E1 and Reset C

On E1-RT, the coat (luma about 86) sits on mid-value teal and green (trunk `#54755c` ≈104, mist `#428284` ≈111). That is about 20 luma steps, which reads weakly (Batch B: "brown on a brown-green plate"). Fix it **without changing hues**:
- **value structure:**
  - hair, trousers and boots are the darkest masses;
  - a darker coat shadow ramp on the undersides;
  - lit top planes;
- **warm against cool:** the tunic, skin, satchel and strap are warm notes against the teal;
- the top rim (SC-1 §2) and the runtime `_ol` ring.

**Acceptance:**
- the binary silhouette reads at 1×;
- the figure's mean luma differs from its local background by ≥30 in the E1-LE still and the Reset C wide plate at both camera ends;
- the thread is visible at 1×.

## 6. Known defects to avoid (from earlier reports)

| Source | Defect |
|---|---|
| Batch B `hero-b` (Reset C report) | Only 12 poses on 12 keys, so clips mix costumes. Light-attack blade ends 11 px short of the hitbox. Brown read, weak against the plate. Thread 1 px (measured). Coat reads olive-brown, not `#4b5f45` |
| `hero-v0.1` prototype | **Red head ribbon** (prohibited); pale trousers (canon: dark); 64×64 cell, baseline 56 (wrong contract); several run poses near-identical |
| v0.9 generated | Fallback only. Not an aesthetic reference. Sword and staff clip at x 71 (W0-2) |
| RC-DIR concept | Shows a red head ribbon and a red sash on the hero: **not canon** (README, C-1). Use it only for rendering and light |

## 7. Recipe specifics (fill SC-1 §9)

- **Canvas:** 576×608, k = 8. Sole row 72 = canvas rows 576–583. Centre x 36 = canvas x 288–295.
- **Master pass (`kiem` `p_idle0`):**
  - slot 1: an 8× pose canvas from the contract's generated `p_idle0` silhouette as a **pose-only blocking input**, never shipped;
  - slot 2: RC-DIR cropped to the hero (rendering quality only), with the instruction: "remove the red head ribbon and red sash; red only as a thin thread loop on the left wrist";
  - slot 3: none.
  - The colour picks from SC-1 §5 go in the prompt as hex values.
  - The owner or lead approves the master before anything else.
- **Every later key:**
  - slot 1: the contract silhouette of that key (pose blocking) or the previous approved key in the clip;
  - slot 2: **the approved master**;
  - slot 3: the previous approved key of the same clip.
- **Other kits:** first redo `p_idle0` for that kit, changing only the stowed weapon (slot 2 = kiem master); approve it; then run the kit's keys.
- **Costume lock text:** "Same young man as the second image: lean build, short tied-back dark hair tail, knee-length grey-green open coat over a tan tunic, dark trousers, pale leg wraps, brown boots, diagonal brown strap to a small satchel at the back hip, a thin red thread loop on the near (left) wrist. Holds the weapon in the near hand. No head ribbon, no sash, no armour, no other red."
- **Acceptance per kit set:**
  - every key the kit uses (`hero.json`) is present: kit atomicity;
  - one costume;
  - §2 registration on active frames;
  - heights 48 ±1 on standing keys;
  - contact sheet, 1× and 3× composites on E1-RT, the clip strips at full and slow speed;
  - provenance.

**Delivery caveat:** the production manifest has no weapon filter. An authored `p_*` frame replaces that key for every kit (W0-2 note 1). Per-kit sets ship through the weapon-aware trial path (`trial.json` `weapons`) until the lead decides the runtime route.
