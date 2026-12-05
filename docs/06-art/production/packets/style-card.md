# Shared style card SC-1 (Thanh Mộc, Chapter I slice)

- **Version:** SC-1, 2026-12-03. Written by the art-director agent for W0-1. This is not art approval; the owner approves new visual rules and merges.
- **Written against:** `art/claude-production-pipeline` @ `5461191`. Game source is identical to `e061704`; only the ledger changed.
- **Scope:** D3 Mộc Giác, the Hero and Diệp complete sets, and the E1 approach transition. Every producer brief in this folder cites `SC-1`. If this card changes, bump to SC-2 and re-cite.
- **Precedence when sources disagree:**
  1. locked canon: Art Bible v0.1, concept picks v0.1, the character bibles, the Ch. I spec, and the prose;
  2. owner-approved masters: the Batch D boss master and the E1 / Reset C direction for environments;
  3. the runtime contracts in `../contracts/` (W0-2), which are derived from code;
  4. this card;
  5. earlier candidates. D2, Batch B and v0.1 are pose and registration references only.

  Code is never changed to fit art.

## 1. References (SHA-256, `shasum -a 256`)

### Canon and contracts

| Ref | Path | SHA-256 |
|---|---|---|
| R-AB | `docs/06-art/art-bible-v0.1.md` | `1181165e5cd32b136619c494c4c09682b9ecad22c49f0fae3f1fd30e188ee580` |
| R-PK | `docs/06-art/concept-v0.1/picks.md` | `4f35f0ab5922cf79a235c466ffb21e3de905776f1adab38e1c348e7f3b63e123` |
| R-ADR | `docs/decisions/ADR-0011-authored-art-pipeline.md` | `d06738f4148c37a31d5d9883451246261c71a27b59ec719baecf99f2782ec685` |
| R-PB | `docs/03-characters/protagonist-v0.1.md` (L1, L2) | `12aabeec333cc73905f3fcedaa2b5506e5cdbf291d5c8e7f3d318e79886b0b51` |
| R-DB | `docs/03-characters/nguoi-dong-hanh-v0.1.md` (N6, N7) | `5f3f2f2aa431cfa142c34ebfe8d63aa3c3a176398ca06e29cfb76635c1d607f9` |
| R-CH1 | `docs/04-chapters/chapter-01-thanh-moc-v0.1.md` (§8) | `4502621e4e77a622673b39d593891fcf50f1920fbae057d12ff4c981c4d5e04b` |
| R-PROSE | `story/drafts/chapter-05-moc-giac.md` (lines 217–225, 283–285, 481) | `1924f6a44efa8540fcfd874bac27d6c0ae5a7849a523f00f039876e22227dc66` |
| R-CON | `docs/06-art/production/contracts/{hero,diep,mocgiac}.json` (W0-2) | see that folder |

### Images

| Ref | Path | Size | SHA-256 | Status and use |
|---|---|---|---|---|
| **M-MG** | `game/art/trial/batch-d/pack/source/mocgiac-master.png` | 1312×1199 RGBA | `64e60327045b092fbb7441d565be7936574de1d3bd9982fb54dfd5c9a7b7ecc2` | **Owner-approved boss design.** Identity, anatomy, antler topology, materials. Faces left. |
| D-SHEET | `game/art/trial/batch-d/pack/source/mocgiac-pose-sheet.png` | 1263×1246 | `61a5d4a3bf13f7b7b181547eeefc43da24ad44b06a698b9bab251a295382c726` | Candidate. Its `mg_bleed` cue (cell r3c4) is the strength reference only, not its red hue |
| D2-MASTER | `game/art/trial/batch-d2/pack/source/mocgiac-master.png` | 1526×1030 | `01d3cbf59ebdcdb4f401984e11a1ea27be9032f8a689b6ab78f9eb2cad5561d8` | **Not approved.** Compact proportions only (how the crown fits ≤205 px); do not copy its thin charred antler |
| D2-SHEET | `game/art/trial/batch-d2/pack/source/mocgiac-pose-sheet.png` | 1448×1086 | `fd7e913937c1a36f61aace933e57eac754dc29900974fb1d1f0bd85194516198` | Candidate source |
| D2-F | `game/art/trial/batch-d2/pack/frames/mg_*.png` | 400×270 RGBA each | in `batch-d2/pack/checksums.sha256` (all 16 verified 2026-12-03) | **Pose and registration reference** for D3, left-facing |
| D2-ATLAS | `game/public/art/trial/batch-d2/mocgiac-batch-d2.png` | 1600×1080 | `ffbb7d6a121eb60c17c420ef22017d7fec9f86c8370af58307f84e76add92dcc` | Runtime atlas in trial |
| D-ATLAS | `game/public/art/trial/batch-d/mocgiac-batch-d.png` | 1600×1080 | `f99d49b611619d10594961c1e4c1232a74c9c8ff5334f4064129022350115c25` | Comparison only |
| CMP | `docs/06-art/review/batch-d2/compare/d-vs-d2.1x.png` | 960×4320 | `f15f2d16181c421ed898b2632394b2934429560efd7b3f36505c5cbb9b91ca05` | Review evidence |
| **E1-M** | `game/art/trial/environment-e1/pack/source/arena-master.png` | 1881×836 RGB | `e4f89d8a786d83174dfdb33e8562f8c3a1f573125e08dcc5a3ffc7f83329753f` | **Environment reference** (colour, detail, materials, composition). Trial candidate, not production-approved |
| **E1-RT** | `game/public/art/trial/environment-e1/thanh-moc-arena-e1-3x.png` | 2040×810 RGB | `057f543504d6ac5f86f23230bdd6e15d2c6f49a6ab2b6b67f36b858c1b929c1b` | Runtime plate, world x 300–980. **The approach must join its column 0** |
| E1-APP | `docs/06-art/review/environment-e1/stills/approach.d2.3x.png` | 1440×810 | `d839c1eac18fe32b36f1dcd82a6e3f815a76dfddda1e17943a403fd6ba04e4d7` | Evidence of the seam at world x 300 (camera 32) |
| E1-LE | `docs/06-art/review/environment-e1/stills/left-end.d2.3x.png` | 1440×810 | `40f93d8f1b36e37e4d2697c087936e408570fd33b3234446e7924dfb7fb725b1` | In-game scale with E1 |
| RC-DIR | `docs/06-art/review/reset-c/reference/approved-direction.png` | 1672×941 | `ec81c0aaedc06c6c2661b19e6d979babd92fa5182fc697bdddb7b26a52e67121` | **Approved direction for rendering, light and world.** Its characters are not canon (README, C-1) |
| D2-IDLE3 | `docs/06-art/review/batch-d2/stills/mg_idle0.3x.png` | 1440×810 | `e46abfb1ced093f6ad2560290a88b5af597e27a2efdf2811229cda5976279aca` | Boss against the hero in game |
| HB | `game/public/art/trial/reset-c/hero-b.png` | 432×152 (12 cells, 72×76) | `b15928ef7da1a9ff623efd4235fd9c514581b9f6b8f6ede926a51b6337f5d899` | Batch B hero candidate. **Pose-language reference only**, with known defects (`hero.md` §6) |
| DB-B | `game/public/art/trial/reset-c/diep-b.png` | 576×160 (12 cells, 96×80) | `01d5346e28eaeda141adbbbbf602f6afdc79bb2b973ebd54cc2029f0606f52a5` | Batch B Diệp candidate. **Pose-language reference only**; her hair is non-canon |
| HV01 | `docs/06-art/review/prototypes/hero-v0.1/hero.png` | 256×192 | `ac8a80b0f11608c6c14c933dec180938f7efd90c304a31d37bd12f1ad7f9bf08` | **Do not use for identity**: red head ribbon, pale trousers, wrong cell |

**Derived reference crops.** Producers make these in their own scratch with the exact command below, record the output SHA, and never commit them unless the lead asks. Repository growth is an open concern (D2 report, defect 4).
- M-MG antler crop (left-facing, 900×560): `ffmpeg -i mocgiac-master.png -vf crop=900:560:0:0 mg-antlers.png`
- E1 seam strip (world 300–660 at 3×): `ffmpeg -i thanh-moc-arena-e1-3x.png -vf crop=1080:810:0:0 e1-left1080.png`

## 2. Light

- **One key light, from far above.** Thanh Mộc is "the bottom of a well" (Art Bible §5; E1, RC-DIR).
- **On sprites the key is straight overhead, with no left or right bias.** Every actor is mirrored at runtime: the hero and Diệp by `flipX`, Mộc Giác once at load and again by `flipX`. A side-biased key would flip with the sprite and contradict the scene.
  - Light the top planes: head, shoulders, back, antler tops, upper coat.
  - Shadow the undersides: belly, under the jaw, inner legs, coat hem.
  - Rim: 1 px, warm-pale, on the top-facing silhouette edges only. Use the shaft colour `#cfe6a3` mixed 50% into the local hue. Never a full halo.
- **Accents, at most two per scene** (Art Bible §2). For this slice:
  - accent 1: **Mạch green** `#7ee08a` (the Mạch Ấn, shrine, absorption);
  - accent 2, depending on the moment: the boss's **cream-gold rune** (M-MG shoulder plate), or **ember-amber** in `mg_bleed` and the charred antler's cracks.
  - The stone lantern's warm glow is part of E1's environment lighting; do not add new light sources to sprites.
- **Environment value bands** (measured on E1-RT, area means):

  | Band | Region on E1-RT (3×) | Mean colour |
  |---|---|---|
  | Far | haze/mist, rows 460–520 | `#428284` |
  | Far | canopy top | `#7a9a8d` |
  | Far | light shafts | `#87a789` |
  | Mid | trunk at the left edge | `#54755c` |
  | Lane (bright) | back edge, rows 630–660 | `#7e9941` |
  | Lane (bright) | front, rows 680–700 | `#96a446` |
  | Foreground (dark) | under the lane, rows 740–800 | `#263a27` |

  - The lane is the brightest horizontal band. The foreground below it is the darkest.
  - Actors stand on the bright lane with their bodies against the mid-value teal and green. Their readability comes from warm/cool contrast, value accents and the outline, not from changing their palette (§5).

## 3. Outlines

- **Pixel actors: a 1 px coloured outline**, the darkened local hue (generated frames use neighbour shade × 0.42), **never pure black**. Paint it on the silhouette's own boundary pixels.
- **The runtime adds a second, external 1 px ring** on hero frames only: `_ol`, RGBA 8,10,14,235, drawn by `Stage.syncOutline` (W0-2 note 7).
  - Diệp's `_ol` textures are built but never drawn (W0-2 note 6).
  - Keep 1 px of transparent margin on every hero and Diệp cell edge for that ring.
  - Do not bake a black ring yourself.
- **Mộc Giác** has no runtime outline. D2 frames carry no baked outline, and D3 keeps D2's edge treatment so all 16 frames match. See §8, item E-2.
- **Backgrounds: no outlines.** Interactables get a light rim on approach at runtime; never bake one.

## 4. Reserved red `#C8323C`

- **Allowed only on:**
  - the hero's red thread, a loop on his **left** wrist;
  - the Father's spool;
  - the Bến Sét flames (Ch. IV).
- **Never on** environments, enemies or UI. No head ribbon, no red sash, no red eyes.
- **Hard check:** no opaque pixel within 24 RGB steps (Euclidean) of `#C8323C` in any non-hero asset. In the hero, only the thread pixels may be.
- **Hue (pending owner decision, Reset C exception 4).** Until the owner rules, new paint uses no saturated red: hue 345°–15° with saturation ≥ 0.55.
  - **Mộc Giác's two ribbons** stay muted rust, as in M-MG.
  - **Embers** are orange-amber, hue about 18°–45°.
- **E1 already contains red banners and red spider lilies.** New environment art must not add more red. See `e1-approach.md` §4.
- **Hero thread readability:** at least 2 px of `#C8323C`, as a visible loop at the wrist of the near arm, in every frame where that wrist is visible. Batch B had 1 px, which is unreadable.

## 5. Palette and value

**Character colours (picks v0.1; the 24-colour shared character palette).**

| Hero (pick B) | Diệp (pick A) |
|---|---|
| coat `#4b5f45` | coat `#56685a` |
| tunic `#8a6a45` | shirt `#7d8a74` |
| trousers `#3f3a33` | trousers `#3d4640` |
| leg wraps `#a99a78` | forearm wraps `#b6ab8f` |
| boots `#3a2a20` | boots `#2e2620` |
| hair `#1f1a19` | hair `#171312` |
| skin `#d9a27c` | skin `#c99372` |
| satchel `#7a5534`, strap `#5e3f27` | charm `#a57a46` |
| thread `#c8323c` | spear shaft `#6e5233`, head `#b9c2c4` |

- Shading ramps are allowed: one darker and one lighter step per base, plus the shared outline darks. Hues must not drift. Batch B's coat read olive-brown; it must read grey-green.

**Mộc Giác** (from M-MG, approved, not in picks):
- bark-grain wood hide in grey-browns;
- old-moss green blanket (prose: "lông màu rêu già");
- pale grey-cream mane;
- grey stone shoulder and haunch plates; the shoulder plate carries the cream-gold spiral rune;
- tan shelf fungi;
- white five-petal flowers with gold centres;
- amber eyes (prose "hổ phách"; never red);
- grey stone cloven hooves;
- charred antler in charcoal and dark grey-brown, with amber ember cracks;
- two muted rust ribbons;
- **dark Linh Suy veins** in the cracks of the hide (prose: "trong mỗi kẽ nứt là một đường gân đen").

**Thanh Mộc realm (pick A):**
- sky bands `#a9c98a` `#5f8f55` `#2f5537`;
- far trunks `#2c4630`, canopy `#21402a`, light shafts `#cfe6a3`;
- ground `#2a2a1c`, trunks `#4a3524`;
- Mạch `#7ee08a`;
- yellowing leaf `#d4b04a`, with dark veins.

E1 extends these into a teal-green full-RGB range (§2).

**Palette compliance** depends on the open density decision (§8). Until then:
- keep generated full-RGB output;
- record the colour count;
- add no hue outside the families above.

## 6. Scale chart (logical px, 1× = one 480×270 view pixel)

| Subject | Standing height | Cell, feet row, centre | Notes |
|---|---|---|---|
| Hero | **48** (rows 25–72, hair tail included, the frame's own outline included; the runtime `_ol` ring adds rows 24/73) | 72×76, sole row 72, x 36; body 10×44 @ (31,28) | Ordinary human scale beside bosses (PB L1) |
| Diệp | **51** (rows 26–76) | 96×80, sole row 76, x 48; body 10×46 @ (43,30) | Upright, a little taller than him |
| Diệp's spear | **56** total | | Longer than she is tall |
| Sword | blade 22–24, grip 3, crossguard 5 wide | | Kiếm Khách (Art Bible ≈22; generated frames 24) |
| Brush-knife | blade 15, broad and hooked, long wooden grip 4–5 | | Prologue |
| Twin blades | 12–13 each | | Ảnh Vệ; back hand reverse grip |
| Staff | ≈40 total, held about a third along | | Ngự Linh; head bound with a green spirit charm |
| Crossbow | ≈20 stock, limbs ≈10 | | Cơ Sư |
| **Mộc Giác** | **≤205 standing, antlers included** (D2 idle 191, top row 79). The rear tell is the exception, see `d3-mocgiac.md` | 400×270, feet row 269; hurtbox 150×100 @ (107,170), centre x 182 | Band L (4–8× the player); 191/48 ≈ 4× |
| Hit sparks and VFX | ≤16 hit sparks; Mạch Ấn ≤2 tiles | | VFX must never hide a tell |
| E1 props (logical) | stone lantern ≈45; carved disc ≈65 across; lane top at view y 214 | | Match these in the approach |

- **Weapon lengths are fixed per kit in every pose.** Never shorten a weapon to make a pose fit; report the key instead (`hero.md` §3).

## 7. Prohibited changes (all producers)

1. **No identity drift.** Hero: coat length and colour, hair tail, satchel and strap, left-wrist thread, dark trousers. Diệp: short black hair, charm, spear length. Boss: anatomy, antler sides and topology, plates, rune, fungi, ribbons, eye colour.
2. **No procedural, vector, primitive or recoloured stand-ins** for art. No copied pose filling a missing key. No mixed costumes inside a clip. No per-frame nonuniform scaling. No stretching, mirroring, tiling or slicing of E1, Reset C or any plate.
3. **No characters, UI, text, watermarks, frames or presentation boards** baked into environments. No baked VFX that are not attached to the body.
4. **No code, timing, hitbox, camera or physics changes to fit art.**
5. **No new reserved red.** No red eyes on enemies. No head ribbon or sash on the hero.
6. **No "native 3×" claim for art that was upscaled.** Record the true scale chain.
7. **Batch B, v0.1 and v0.9 are not aesthetic references.** The rejected Batch B procedural environments and rig must never be used.

## 8. Open decision: full RGB and 3× density (owner; not decided here)

**Facts:**
- E1 and Reset C plates are full RGB at 3× detail. E1 has a single 3× export, filtered down at zoom 1 and 2.
- D and D2 boss frames are full RGB at 1× logical density, about 19,000 colours per frame. Displayed at 3× they are an upscale.
- The Art Bible requires 32 realm colours, 24 shared character colours, and 1 px = 1 logical pixel.

| | A. Keep the Art Bible | B. Approve the exception for plates and actors | C. Status quo hybrid (de facto now) |
|---|---|---|---|
| Plates | Rebake E1 and approach to 1× and a ≤32-colour palette: loses the detail the owner liked (`reset-c/res/zoom3.plate1x.crop.png`) | Keep 3× full RGB | Keep 3× full RGB |
| Actors | Quantize every frame to ~56 colours, with manual pixel cleanup; Qwen output becomes a source, not the final | Author actors at 3× density (hero 144 device px tall; still 48 logical); needs a runtime change to load 3× textures at 1/3 scale (not approved; hitboxes unchanged) | 1× full RGB (as D2) |
| Cohesion | Uniform density | Uniform density | **Mixed density**: actors look chunkier than the world (Reset C finding 3) |
| Memory (decoded RGBA) | as today | Boss: 16 × 1200×810 ≈ 62 MB, versus 7 MB at 1×. Hero: 69 keys × 5 kits × 216×228 ≈ 68 MB | Plates +4.4 MB each (measured) |
| Outline rule | Kept | 1 logical px becomes a 3-device-px edge or a 1-device-px line: a new rule needed | Kept for hero and Diệp; boss edge open (E-2) |

**Production rule until decided (keeps every option open, at no extra cost):**
- generate at the k× canvas (§9);
- **keep the k× cleaned cutout** as source, next to the 1× runtime cell;
- deliver 1× cells to the existing contracts;
- record the colour counts.

**Exceptions this packet set relies on, all unapproved, for the owner:**
- **E-1:** full-RGB actors and plates;
- **E-2:** no baked coloured outline on Mộc Giác (D2 parity);
- **E-3:** E1's red banners and lilies.

## 9. Recipe template: Qwen-Image-Edit-2511 (mflux 0.24.0)

> **Lead note (2026-12-04): this backend is superseded.** Qwen-Image-Edit-2511 doesn't fit this Mac (ledger, probe 1). Production runs on **FLUX.2 [klein] 4B** (rev `e7b7dc27`): `mflux-generate-flux2-edit --model flux2-klein-4b --quantize 8 --steps 4 --guidance 1.0 --image-paths … --seed …`, one job at a time inside the `~/cuuvuc-imagegen/gpu.lock` mutex. The canvas, reference-slot and cutout steps below still apply. Use 4 steps, not 30; post-processing as ledger D-3.

The backend was installed by the lead (ledger, B-1). This card does not run it. The flags below come from `mflux-generate-qwen-edit --help` (read 2026-12-03), and nothing beyond them is assumed.
- **RGBA output is not offered by this CLI:** no flag for it. Use a key background and a deterministic cutout. If the lead's probe shows RGBA output, record it and drop the key step.

### Command shape (record verbatim per run)

```sh
~/cuuvuc-imagegen/.venv/bin/mflux-generate-qwen-edit \
  --model qwen-image-edit-2511 --quantize 4 \
  --image-paths <IMG1_base_canvas.png> <IMG2_identity.png> [<IMG3_continuity.png>] \
  --prompt-file <recipe>.prompt.txt \
  --negative-prompt "<from the recipe>" \
  --width <W> --height <H> --steps <S> --guidance <G> \
  --seed <N1> <N2> <N3> <N4> \
  --make-conf --output <raw>/<asset>-<key>-r<rev>.png
# memory fallbacks if needed, and recorded: --vae-tiling | --mlx-cache-limit-gb 16 | --low-ram
```

- **Steps and guidance are not fixed by this card.** The lead's probe sets them.
  - Start at **40 steps** and **guidance 4.0**, which are the values the Qwen model card's example uses (to confirm).
  - Compare 30 against 40 steps and 3.0 against 4.0 guidance on the same 4 seeds.
  - Lock the winners per asset family, and record them in the packet revision.
- Use the same steps, guidance, quantize and model for every frame of one set.
- Seeds may differ per key. Record them all; keep rejected seeds' raw output too.

### Reference images: order and role (at most 3; more dilutes identity)

| Slot | Role | Typical content |
|---|---|---|
| **1. Base canvas** (sets output size, registration and framing) | What is being edited | The nearest approved pose (D2 frame for the boss; previous approved pose for characters), NN-upscaled ×k onto the k× canvas over a flat key background. For a new pose, a clean pose sketch on the same grid. Inputs only, never shipped |
| **2. Identity** | Locks design | The approved master crop: M-MG for the boss. The locked set master (the approved idle0 of that set) for the hero and Diệp, once it exists. E1-M for environments |
| **3. Continuity** (optional) | Locks the preceding or following pose, limb lengths, antler topology | The previous key in the clip (e.g. `mg_rear` for `mg_stomp`), or the antler-key frame (`d3-mocgiac.md` §3) |

- In the instruction, refer to them as "the first image", "the second image" and "the third image".

### Canvas sizes

Use multiples of 16. Pad rows go at the **top**, so the feet row keeps its distance from the bottom edge.

| Asset | k | Canvas W×H | Cell inside the canvas |
|---|---|---|---|
| Mộc Giác cell 400×270 | 3 (4 if memory allows: 1600×1088, pad 8) | 1200×816 | rows 6–815 = cell rows 0–269 ×3; feet row 269 = canvas rows 813–815 |
| Hero cell 72×76 | 8 | 576×608 | exact (no pad); sole row 72 = canvas rows 576–583 |
| Diệp cell 96×80 | 8 | 768×640 | exact; sole row 76 = canvas rows 608–615 |
| E1 approach master | 3 | 1984×816 | crop `1980:810:4:3` = world x 0–660 × view y 0–270 (`e1-approach.md`) |

- **Key background:** flat `#FF00FF`. It appears in no approved palette. Ask for "no ground, no cast shadow, no floor line".

### Instruction phrasing (assemble from these blocks, in this order)

1. **Task:** "Edit the first image. Redraw the creature/character in the first image in the pose described below, keeping its size, its position on the canvas and its feet on the same ground row."
2. **Identity lock:** "It must be exactly the same design as the second image: same anatomy, proportions, materials, colours and every accessory. Do not add, remove, resize or restyle any part."
3. **Topology lock** (boss): "Exactly two antlers. The NEAR antler, closest to the viewer and rising forward over the face, is alive: twisting mossy wood with green leaves and small white five-petal flowers. The FAR antler, rising up and back toward the tail, is dead: bare, charcoal-black wood with the same branch tips as in the second image, thin glowing amber cracks, and two narrow faded rust-coloured cloth strips hanging from its lower beam. Do not swap the sides. Do not add or remove tines, flowers or strips."
   - Hero and Diệp use the costume lock from their packets instead.
4. **Pose:** the per-key brief text (key, beat, limb by limb, centre of mass, which hooves or feet are planted).
5. **Style:** "Detailed hand-painted pixel art in the style of the second image, side view, lit only from directly above, soft top highlights, no side light, no cast shadow."
6. **Background:** "Plain flat solid magenta background (#FF00FF) everywhere outside the figure. No ground, no grass, no text, no border."

**Negative prompt** (boss; adapt per family):

```
extra antlers, symmetrical antlers, both antlers leafy, both antlers bare, swapped antler sides, red eyes, glowing red, crimson, extra legs, missing legs, five legs, extra tail, second creature, rider, human, text, letters, watermark, signature, frame, border, panel, presentation board, character sheet, multiple views, ground, grass, floor, shadow, background scenery, blur
```

### Post-processing (deterministic; log each command and output SHA)

1. **Preserve the raw output bytes** plus the `--make-conf` JSON sidecar. Never edit them.
2. **Cutout:** key out `#FF00FF` by RGB distance (threshold recorded). Despill magenta fringes by replacing them with the neighbouring inner colour, then clean by hand. Keep the k× cleaned RGBA cutout as `source`.
3. **Crop** the canvas to the cell region (remove the top pad).
4. **Downscale** by exactly k with nearest neighbour: `ffmpeg -i in.png -vf "scale=iw/k:ih/k:flags=neighbor" out.png`. Integer k only, never a fractional scale.
   - If NN breaks 1-px landmarks (thread, charm, eye, rune), repair them by hand at 1× and log the repair.
5. **Binary alpha:** alpha ≥128 becomes 255, otherwise 0. Zero the RGB of transparent pixels.
   - Remove detached islands under 4 px unless intentional (log them).
6. **Baseline:** a whole-frame integer translation only, so that:
   - the lowest planted contact pixel lands on the feet row (boss 269, hero 72, Diệp 76);
   - the body centre stays on the pivot (boss: torso band per `d3-mocgiac.md`; hero 36; Diệp 48).
   - No per-frame scaling. Log any shift.
7. **Margins:** hero and Diệp keep 1 px transparent margin on all four cell edges.
8. **Checks before submission:**
   - the frame's key and size are exact;
   - height and top row;
   - registration numbers from the packet;
   - #C8323C distance;
   - colour count;
   - 1× and 3× composite over E1-RT (both camera ends for the boss);
   - contact sheet of the whole clip.

### Provenance record (one JSON per delivered frame; commit beside the asset)

```json
{
  "asset": "mocgiac", "key": "mg_stomp", "packet": "d3-mocgiac.md@SC-1", "recipe": "D3-stomp", "revision": 1,
  "model": "Qwen/Qwen-Image-Edit-2511 (Apache-2.0)", "runner": "mflux 0.24.0", "quantize": 4,
  "command": "<verbatim>", "conf_sidecar": "<path> <sha256>",
  "inputs": [{"slot": 1, "path": "...", "sha256": "...", "derived_by": "<command>"}],
  "prompt_file_sha256": "...", "negative_prompt": "...", "seed": 0, "seeds_tried": [], "steps": 0, "guidance": 0,
  "width": 0, "height": 0, "lora": "none",
  "raw_output_sha256": "...", "cutout_kx_sha256": "...",
  "post": [{"step": "cutout", "cmd": "...", "out_sha256": "..."}],
  "manual_edits": [{"tool": "...", "what": "...", "where": "x,y,w,h"}],
  "final": {"path": "...", "sha256": "...", "size": [400, 270], "colours": 0, "bbox": [0, 0, 0, 0]},
  "measurements": {}, "date": "YYYY-MM-DD", "operator": "<agent id>",
  "rights": "generated locally from project-owned references; model Apache-2.0", "review": "pending"
}
```

- Credentials, tokens and model caches never go into git.
