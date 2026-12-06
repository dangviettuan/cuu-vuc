# Authored-art contracts: hero, Diệp, Mộc Giác (W0-2)

These are the contracts authored frames must meet to replace generated ones under ADR-0011, where a frame replaces the generated one with the same key. They are derived from the code and the running build. Nothing here is invented.

- Source: `art/claude-production-pipeline` @ `5461191`. Game source is identical to `e061704`; `5461191` changed only `docs/06-art/review/production-ledger.md`.
- Runtime: Phaser 4.2.1, WebGL (SwiftShader), headless shell 1243, 2026-12-03.

| File | Contents |
|---|---|
| `hero.json` | `p_*`: cell, anchor, placement, facing, outline textures, weapon mechanism, the 5 kits (clips, keys, attacks with hit rects, ranged spawn points), every clip (ordered keys, ms, tags, events, loop, priority, trigger, kits), every key (clip uses with index, ms, tag and event; kits; weapon-varying flag; generated SHA-256 and bounding box per kit), counts. |
| `diep.json` | `d_*`: ally clips from `diepClips(DIEP…)`, the sparring-foe (`SPAR_DIEP`) clips and move boxes, ally hit rects, outline textures, keys, counts. |
| `mocgiac.json` | `mg_*`: placement, the non-mirrored hurtbox, phases, difficulty scaling, every move (frames, tell/active/recovery ms per boss phase, boxes in both facings), held-pose semantics, keys, counts. |
| `derive/` | The scripts that produced the three JSON files (see "Derivation"). |

Conventions:
- Coordinates are cell pixels, with (0,0) at the top left and y pointing down.
- `hitRectCellFacingRight` is `[x, y, w, h]` in the cell of a right-facing sprite. x may run past the cell.
- Times are ms at `timeScale` 1. `99999` means held until something else plays.

## Derivation (reproducible)

```sh
cd game && npm run build && npx vite preview --port 4190 --strictPort &   # separate shell
cd docs/06-art/production/contracts/derive
OUT=$(mktemp -d)
../../../../../game/node_modules/.bin/esbuild entry.ts --bundle --format=esm --platform=node \
  --alias:phaser=./phaser-stub.js --outfile=$OUT/codemods.mjs      # the real clips.ts / tuning.ts / data tables
CHROME=~/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell \
  node probe.mjs $OUT/runtime.json                                 # 6 runs: no flag + kit=prologue|kiem|anh|linh|co
node gen.mjs $OUT/runtime.json .. $(git rev-parse HEAD) $OUT/codemods.mjs
lsof -ti tcp:4190 | xargs kill
```

What the scripts do:
- **Runs probed:** `probe.mjs` opens `http://localhost:4190/?quick=1&stage=ch1-boss-mocGiac&zoom=1[&kit=<kit>]` and waits for `window.__cuuVuc.scene.getScene("Stage").player`.
- **Per texture:** for every `p_*`, `d_*` and `mg_*` texture it records the size, a SHA-256 of the RGBA pixels, the opaque bounding box and the number of colours.
- **Actors:** it reads the placement of the player, Diệp, the boss and the outline image: origin, flipX and the Arcade body.
- **Clip timings:** the clip tables are evaluated from the real modules, so `phase()` rounding is exact. They are not re-typed.
- **Reproducibility:** two full runs gave byte-identical JSON.

`npm run build` (`tsc --noEmit && vite build`) passed. No game file was edited.

## Counts

| | Keys | `_ol` keys | Clips | Notes |
|---|---|---|---|---|
| Hero `p_*` | 69 | 69 | 38 (25 + 3 light strings of 3 + 4 class-only) | All 69 are in some clip; every clip key is generated |
| Diệp `d_*` | 18 | 18 (built, never drawn) | 8 ally clips + sparring-foe clips (2 moves) | Kit-invariant |
| Mộc Giác `mg_*` | 16 | 0 | idle, walk, hurt, stun, down, plus 7 moves of held poses | Kit-invariant. The trial is all or nothing (`requireAll`) |

Hero keys and clips each kit can reach (traced through `player.ts`):

| Kit | Weapon (blade px) | Clips | Keys used | Keys only this kit uses |
|---|---|---|---|---|
| prologue | knife (15) | 25 | 65 | none |
| kiem | sword (24) | 27 (+ riposte, phaThe) | 65 | none (riposte and phaThe reuse the overhead set) |
| anh | twin (13) | 26 (+ anhKich) | 65 | none |
| linh | staff (26) | 27 (+ phong, summon) | 66 | `p_plant` |
| co | crossbow (12) | 19 (no light, air, guard, parry, block or unguard; + shoot, setTrap) | 47 | `p_aim`, `p_recoil`, `p_kneel` |

Coverage of the 69 keys:
- **Used by every kit (44 keys):** idle 0–5, blink, run 0–7, runStart, skid, stop, takeoff, rise, apex, fall 0–1, land 0–1, charge 0–1, `p_oW3`, `p_oS`, `p_oH`, `p_oF`, `p_oR` (heavy), d 0–3, heal 0–1, hurt 0–1, death 0–3.
- **Not used by co:** the light A, light B and air sets, `p_oW1` and `p_oW2`, and guard (`p_g0`, `p_g1`, `p_parry`).
- **Drawing total:** authoring every kit separately is 308 drawings (sum of keys used per kit).

## Shared vs weapon-specific keys (runtime evidence)

**All 69 `p_*` keys are weapon-varying.** I hashed the pixels of every hero frame in all five kits:
- 68 keys have 5 different drawings.
- `p_death3` has 4: the sword and staff blades both run off the 72 px cell and clip to identical pixels.

Every generated pose shows the weapon, either in hand or stowed: knife in the belt, sword at the hip, twin sheaths crossed, staff across the back, crossbow on its sling. No hero key is shared pixel-for-pixel across kits today. The no-flag run is pixel-identical to `kit=prologue`, because a fresh quick save has no `CH1_CLASS`.

The `p_*_ol` outlines also vary (69 of 69). `d_*` (18 + 18 `_ol`) and `mg_*` (16) are identical in all five kits.

## Runtime texture totals per kit

| Run | All keys | Named keys | Anonymous (UUID) keys | `p_` frames + `_ol` | `d_` + `_ol` | `mg_` |
|---|---|---|---|---|---|---|
| no flag | 748 | **739** | 9 | 69 + 69 | 18 + 18 | 16 |
| prologue | 748 | 739 | 9 | 69 + 69 | 18 + 18 | 16 |
| kiem | 748 | 739 | 9 | 69 + 69 | 18 + 18 | 16 |
| anh | 748 | 739 | 9 | 69 + 69 | 18 + 18 | 16 |
| linh | 748 | 739 | 9 | 69 + 69 | 18 + 18 | 16 |
| co | 748 | 739 | 9 | 69 + 69 | 18 + 18 | 16 |

- **Named keys:** the earlier no-flag total of 739 is the named-key count. It is the same on the title screen, the default quick stage and the boss arena. Changing kit redraws the same 69 keys, so the count does not change.
- **Anonymous keys:** these are Phaser's per-scene dynamic and text textures. There were 9 in this arena (the same at zoom 1 and with no zoom), 12 on the title screen and 16 on the default quick stage.

## Anchors and placement (measured)

| | Cell | Origin | Sprite y | Body `[w,h]` @ offset | Sole row | Centre x | Flip |
|---|---|---|---|---|---|---|---|
| Hero | 72×76 | (0.5, 1) | groundY + 4 (308) | 10×44 @ (31,28) | 72 (+ outline 73) | 36 | `flipX = facing < 0`; skid flips by velocity |
| Diệp (ally) | 96×80 | (0.5, 1) | groundY + 4 (308) | 10×46 @ (43,30) | 76 (+ outline 77) | 48 | `flipX = facing < 0` |
| Mộc Giác | 400×270 | (0.5, 1) | groundY (304) | 150×100 @ (107,170) | hooves 268, outline 269 | body centre 182 | `flipX = facing < 0`; the body is **not** mirrored |

- **Hero and Diệp** sole rows land on world row `groundY`. The hero stands 47 px from hair to sole (49 with outline rows). Diệp stands 49 px (51 with outline). Her upright spear reaches y = 7.
- **Mộc Giác** fills the cell to its bottom edge.
- All three are drawn facing right.

## Ambiguities and surprises for the lead

1. **The production path has no weapon filter.** ADR-0011 manifest atlases are split into textures before the generators run, and `rebuildHero` only redraws keys in `generatedHero`. An authored `p_*` frame therefore replaces that key for all five kits. Because every hero key is weapon-varying, an authored hero frame drawn with one weapon would show that weapon for the other four classes. Only the trial path (`trial.json` `frames[key].weapons` plus `trialFrame`) is weapon-aware. Per-kit hero art needs a runtime decision; this inventory does not choose one. Options include weapon-suffixed keys, a `weapons` field in the production manifest, or a body plus weapon overlay.
2. **The 72×76 hero cell is already too small for the generated sword and staff.** These frames touch x = 71 and clip:
   - kiem: `p_aS`, `p_bS`, `p_oS`, `p_airS`, `p_aim`, `p_death3`, and `p_death2` (bottom edge);
   - linh: the same set without `p_death2`.

   Authored frames must fit inside the cell, and the 1 px `_ol` ring needs a 1 px margin, or the cell size changes, which is a code change according to the ADR.
3. **Mộc Giác's antlers are clipped at the top of its cell.** Every upright `mg_*` pose has opaque pixels at y = 0. The boss cell is 400×270 with the ground on the last row, so an authored upright crown has no headroom inside 270 px.
4. **Mộc Giác's hurtbox is off-centre and not mirrored.** The body spans x 107–257 (centre 182; the cell centre is 200). Arcade does not mirror the body offset under `flipX`; I measured `body.x = sprite.x − 200 + 107` while flipped. In the usual fight facing (left), the hurtbox therefore covers source columns 143–292, the neck and head side, and the sweep box covers source columns 233–382. Facing right, it covers 197–346. `mocgiac.json` gives both. This is existing gameplay; art should be judged against both and the code should not change to fit the art.
5. **Fighter boxes measure "feet" from `sprite.y`, which is the cell bottom.** That is correct for Mộc Giác, whose body bottom is 270, the cell height. For the sparring Diệp the body bottom is 76 in an 80-pixel cell, so her `SPAR_DIEP` boxes sit 4 px lower relative to her feet than the numbers suggest. `diep.json` gives the cell rects that result.
6. **`d_*_ol` outlines are built at boot but never drawn.** Only the hero has an outline image (`Stage.syncOutline`). The Boot comment claims Diệp has an outline.
7. **Two outline rings on the hero.** Generated frames carry a 1 px coloured outline (`Px.outline`, neighbour shade × 0.42). `_ol` then adds a dark ring (8,10,14,235) outside it. An authored frame with its own outline gets the same dark ring.
8. **The weapon length is fixed per weapon, not per pose.** In `art.ts`, `ARMS` gives only the blade direction; `BLADE` sets the length: 15, 24, 13, 26 or 12 px. The smear arc radius is 30 + (BLADE − 24) for the down and up swings and 33 + (BLADE − 24) for the overhead. The twin kit also draws a reverse-grip back-hand blade on every frame with a blade arm.
9. **`AttackDef.height` has no effect on ground hits.** The rect height is `max(height, body.h − 10 = 34)` and every height is 28 or less, so every ground hit spans cell rows 36–69. The air slash spans rows 36–83 and reaches 11 px below the sole. Phong Linh spans rows 24–71 and is 110 px wide. Ảnh Kích starts at body.x − 30 and is 70 px wide.
10. **Trial atlases must be untrimmed.** `trialCanvas()` copies the trimmed rect to (0,0) and ignores the trim offset (`Frame.x/y`). `Boot.split()`, used for production atlases, restores the trim. All current trial atlases are untrimmed, so nothing is broken yet.
11. **Stale comments.**
    - `art.ts` says the protagonist is "48×56, feet y=54"; the actual cell is 72×76 with the sole at 72.
    - The `mocGiac` doc says "300×170 cell"; the actual cell is 400×270.
12. **Held drawings and keys used in more than one place.**
    - Mộc Giác's move frames are each one held drawing for the whole tell, active or recovery phase. `mg_low` is both the tell and the recovery of sweep and fury, and the tell of charge. `mg_idle1` is the recovery of charge. `mg_idle0` is the recovery of roots, roots2, bleed and furyRoots. `mg_bleed` is both the tell and the active frame of bleed.
    - The hero reuses `p_idle0` (last recovery frame of light A and light B), `p_g1` and `p_parry` (phong), `p_heal0` (setTrap), `p_d1`, `p_aS`, `p_aH`, `p_aF` and `p_aR` (anhKich). Authored keys must read correctly in every clip listed under each key's `clips`.
13. **Some timings change at runtime.** Run timing scales with ground speed (`timeScale` 0.45–1.25). Boss tells scale by `phaseSpeed` [1, 0.85, 0.7] and by difficulty (story ×1.15). Light-string recoveries can be cut at 35 % by a queued hit. Air recovery ends on landing. The JSON gives timeScale-1 values.

## Not covered

The ArtTrial review scene layouts, VFX keys (`slash*`, `gust*`, `bolt`, `trap_*`) and other actors are out of scope. Their spawn offsets relative to the hero are listed in `hero.json` (`attackGeometryRules.fx`, `kits.co.ranged`, `kits.linh.attacks.phong.fx`).
