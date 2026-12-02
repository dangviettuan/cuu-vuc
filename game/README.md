# Cửu Vực — Greybox Prototype (v0.4)

The first playable slice, built to the scope of the Combat & Class Bible §11:

**Prologue S1** (forest-edge chores as the tutorial, ending at the shrine) → **S3 "Bữa trưa"** (lunch with the Father: the yellow leaf, "Khóa cửa"; a scene, no combat) → **S7** (the village square at night: a panicked boar, the shrine, **Nanh Rễ**) → **choice C2** (spare or finish her; sets `PRO_SOW_SPARED`). The stages not built yet (S2, S4–S6, S8) are carried by short narration cards.

Engine: **Phaser 4.2.1 + TypeScript + Vite** ([ADR-0008](../docs/decisions/ADR-0008-engine-phaser.md)).

**Play online:** https://dangviettuan.github.io/cuu-vuc/ (deployed by `.github/workflows/deploy-pages.yml` on every push to `main` that touches `game/`).

## Run

```bash
cd game
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```

## Controls

| Action | Keys |
|---|---|
| Run | A / D or ← / → |
| Jump (hold for higher) | Space, W or ↑ |
| Light attack (3-hit string) | J |
| Heavy attack (hold to charge, 2 levels) | K |
| Dodge (i-frames) | Shift or L |
| Parry (tap; then J to strike the staggered enemy) | I |
| **Block** (keep holding after the parry window) | hold I |
| Riposte (Kiếm Khách kit only: J right after a parry) | J |
| **Phá Thế** (Kiếm Khách kit only: from a held guard, costs 2 Thế) | hold I + K |
| Use herb (heals 35; the pouch refills at the shrine and on respawn) | Q |
| Rest at the shrine (checkpoint and save; full heal; refills the herb pouch; boars respawn) | E |
| Choice after the boss | ↑/↓ + Enter, or 1 (spare) / 2 (finish her) |
| Pause (resume, options, back to title) | Esc or P |
| Return to the title after the ending | Enter |
| Show hitboxes, seed and timing | F1 |

**Gamepad:** A jump · X light · Y heavy · B dodge · RB parry/block · LB herb · RT interact · Start pause. Every gameplay action can be rebound on keyboard and gamepad (Options → Phím điều khiển), and prompts show the device used last.

## Shell and foundations (Phase 1, ADR-0012)

| Piece | Where |
|---|---|
| Boot → **title** (Continue / New game / Options) → **name entry** (an HTML text field, so Vietnamese IME input works) → stage | `src/scenes/Boot.ts`, `Title.ts`, `NameEntry.ts` |
| **Stage** built from data: ledges, signs, herbs, brush, boars, shrines, arena, boss | `src/scenes/Stage.ts`, `src/data/stages/` |
| **UI layer** on top of every scene: HUD, toasts, boss bar, controls strip, dialogue/choice box, end card, pause and options | `src/scenes/UI.ts`, `src/ui/` |
| **Input:** actions (not keys), keyboard + gamepad, rebinding, presses that survive sub-frame taps and hit-stop | `src/core/input.ts` |
| **Save:** one slot, written at shrines, on choices and on stage completion; typed flags | `src/core/save.ts`, `src/core/flags.ts` |
| **Settings:** volume, shake, reduced flashes, difficulty, pixel-perfect scaling, controls strip, bindings | `src/core/settings.ts`, `src/ui/options.ts` |
| **Strings:** every on-screen string is keyed; `{light}`-style placeholders show the current key or button | `src/data/strings.vi.ts`, `src/core/i18n.ts` |
| **Dialogue and choices:** scripts with options that set flags (C2 runs through it) | `src/data/dialogue.ts` |
| **Enemy tuning tables** and **difficulty modes** (Story / Standard / Hard) | `src/data/enemies.ts`, `src/data/difficulty.ts` |
| **Seeded AI randomness:** `?seed=N` replays the boss's choices; the seed shows under F1 | `src/core/rng.ts` |
| **Pixel font:** VT323 (OFL), full Vietnamese coverage; drawn at full screen resolution (ADR-0009 addendum) | `public/fonts/`, `src/ui/text.ts`, `src/core/view.ts` |

URL options: `?quick=1` (straight into the stage with a throwaway save: used by the playtest tools), `?kit=kiem|anh|linh|co`, `?seed=N`, `?renderer=canvas|webgl`.

## Phase 2

| Piece | Where |
|---|---|
| **Air slash:** one overhead chop per jump, reaching below the feet | `src/player.ts`, `AIR_SLASH` in `src/tuning.ts` |
| **Heal punish:** healing within reach of an idle Nanh Rễ draws an immediate, telegraphed attack | `punishHeal` in `src/enemies.ts`, `healPunish` in `src/data/enemies.ts` |
| **Music** in ngũ cung, synthesised: a main theme that turns from Bắc (day, home) to Oán (dusk, night, after a fight); đàn tranh, đàn bầu, sáo trúc, trống, mõ, phách and cồng in a reverb room; a boss ostinato that builds by phase; its own volume setting. `node playtest/music-preview.cjs` renders every track to WAV | `src/music.ts`, `playtest/music-preview.cjs` |
| **Stages chain:** exits, narration cards, the save moving on, time of day (night darkens only the backdrop), story-bound drifting leaves | `src/data/stages/`, `src/scenes/Stage.ts` |
| **Cutscenes:** lines, walks, poses, the falling leaf, camera; skippable from the pause menu | `src/data/cutscenes.ts`, `runCutscene` in `Stage.ts` |
| **Interaction:** the interact key acts on the nearest thing in reach (talking beats looking) | `Stage.ts` |
| **The Father** (greybox frames from the concept pick: stoop, grey hair and beard, burn-white left hand, the bag with copper rods) and the house, yard and night-village props | `src/artVillage.ts`, `src/npc.ts` |
| **Villagers** by look (bà Dần, ông Dần, the headman, the four men): idle, walk, kneel, a hand at the brow, a torch, lying pinned | `LOOKS` in `src/artVillage.ts`, `villagerClips` in `src/clips.ts` |
| **Story gates in data:** marks set by things used and scenes played; `after` (needs these marks), `once`, `while` (a prop is still there); triggers by position or marks; walls that open with a prop or a mark | `src/data/stage.ts`, `updateStory` in `Stage.ts` |
| **Flag conditions:** a prop, NPC, trigger or enemy can exist only for one C1 outcome (`when`); an unset flag counts as the prose branch | `When` in `src/data/stage.ts` |
| **Choices inside cutscenes** (C1): a skip stops at the choice; its flags save at once; the chosen branch plays. Lines leading to a choice ignore confirm (J is also attack) for 550 ms; number keys always pick | `choose` step, `CHOICE_GUARD_MS` in `src/scenes/UI.ts` |
| **S6 combat:** the stampede (panicked runners, jump or dodge; one at a time, sound first) and the rooted boar (roots through the shoulder; bolts when beaten) | `Runner`, `BoarOpts` in `src/enemies.ts`; `STAMPEDE`, `ROOTED_BOAR` in `src/data/enemies.ts` |
| **Key items** in the save (the half Mạch Ấn) | `addItem` in `src/core/save.ts` |

| **Conditional scene steps** (`when` on a flag, `marks` on what was examined): the S8 aftermath follows C1 and C2; PRO_STATION_READ needs every clue read | `src/data/cutscenes.ts` |
| **S8:** the pouch grows with the spare satchel; the end card closes the Prologue | `pouch`, `end` steps in `Stage.ts` |

`?quick=1&stage=prologue-s4` (or `-s2` … `-s8`, `-s8-station`, or any `ch1-*`) starts a test run at that stage. `node playtest/ci-ch1.cjs` walks the whole of Chapter I (`CLASS=1|2`, `C1=1|2|3` pick the branch). Starting at S6 without having made C1 plays the prose branch (kept the Father's word).

## Phase 4 (merged, v0.8): the other two classes

| Piece | Where |
|---|---|
| **Ngự Linh:** staff; **the ward** (I, 10 frames: cancels any hit, staggers nothing); **the Linh debt** (borrowed, repaid over time and by perfect wards; past 60 herbs heal half); from a held ward, **Phong Linh** (J: a gust that also blows spores and nets away) and **Mộc Linh** (K: a root spirit binds the nearest enemy in front); **Trả Nợ** (a full-charge heavy spends the whole debt) | `LIGHT_LINH`, `LINH` in `src/tuning.ts`; `src/player.ts`; `phongLinh`, `mocLinh` in `Stage.ts` |
| **Cơ Sư:** crossbow **bolts** (J); **clamp traps** instead of a parry (I, one part each; primed, they clamp what steps on them or strikes where they lie); **linh kiện** parts (refilled at shrines, dropped by beaten enemies); **Nỏ Ba** (full-charge K: three piercing bolts) | `CO` in `src/tuning.ts`; `Bolt`, `Trap` in `src/kit.ts`; `tickKit` in `Stage.ts` |
| **The perfect defence by class** (Rễ Giữ, the I-2 training): parry, perfect dodge, ward, trap sprung | `perfectDefence` in `Stage.ts` |
| **Roots open armour:** an enemy held by roots (Mộc Linh, Rễ Giữ) is open; a clamped one is stunned as by a parry | `open`, `clamped` in `src/foe.ts` |
| **Chapter I for both:** open at the choice; their mentor's choice, training, evening, Độc Đằng and absorption lines | `src/data/ch1/text-i2i3.ts`, `text-i4i5.ts` |
| **Art:** the staff and crossbow in every pose, aiming and kneeling frames; bolts, traps, the gust and the ward ring; the HUD's debt bar and part pips | `src/art.ts`, `src/artFoes.ts`, `src/scenes/UI.ts` |
| **Tests:** `node playtest/ci-classes.cjs` (both kits' rules); `CLASS=3` / `CLASS=4` for `ci-ch1.cjs` | `playtest/` |
| **Balance bot** (M4): `node playtest/balance.cjs` fights each Chapter I boss with each class; results in [BALANCE_BOT.md](playtest/BALANCE_BOT.md) | `playtest/balance.cjs` |

## Phase 3 (merged, v0.7): Chapter I

| Piece | Where |
|---|---|
| **Class from the save:** `CH1_CLASS` (Ch. I I-2) sets the kit when a stage starts; the hero is redrawn with that class's weapon | `setKit` in `src/tuning.ts`, `rebuildHero` in `src/art.ts`, `Stage.create` |
| **Poison:** a meter fills in poison mist; full, he is poisoned (≈3 HP/s for 8 s, never below 1 HP). **Antidote herbs** (found, refilled at shrines); Q takes one first while poisoned | `POISON` in `src/tuning.ts`; `addPoison` in `src/player.ts`; `mists` in stage data |
| **Rễ Giữ** (first Mạch Ấn): a perfect defence (Kiếm Khách parry, Ảnh Vệ perfect dodge, Ngự Linh ward, Cơ Sư trap sprung) binds enemies within 90 px; saved as an absorbed Mạch Ấn | `rootsBind` in `Stage.ts`; `bind` in `src/enemies.ts`; `RE_GIU` in `src/data/enemies.ts`; `addMachAn` in `src/core/save.ts` |
| **Diệp, the AI ally:** follows a little behind; closes to spear's reach and thrusts or sweeps on a slow cadence (7/6 damage, 1.5 s apart); backs out of every tell (but not a root-bound enemy); knocked down, she gets up after 6 s; scripted in cutscenes (`walk`/`face`/`pose` with id `diep`). Enemies keep targeting him | `src/ally.ts`, `src/data/ally.ts`, `src/artDiep.ts`; `ally` in stage data |
| **Data-driven fighters:** every Ch. I enemy is a table of moves (tell / active / recovery, hitbox, damage, parryable, poison, a net's snare, lunge or back-step, leap, thrown shot, roots, chained follow-up, a feint against a held guard) read by one AI; armour that opens on a stagger, a story beat at a phase change, anchored bosses, humans who run at low health. Any fighter can be an arena boss | `src/foe.ts`, `src/data/foes.ts` |
| **Ch. I enemies:** rooted deer, great cat, spore pod, Cương's operatives (nets); mini-bosses **Độc Đằng** (armoured until a parried lash opens it; spores; a low lash to jump) and **Hùng** (reads parries, a kick through the block, a lunge, nets); the boss **Mộc Giác** (antler sweeps, a charge, roots; its veins burst into poison; a recognition beat at phase 3) | `src/data/foes.ts`, `src/artFoes.ts` |
| **Chapter I stages** (I-1 → I-7, prose Chương 3–6): `ch1-road` → `ch1-mocthanh` (Diệp, Ngàn, the night, the four mentors, the class choice) → `ch1-training` → `ch1-trail` (the Prologue's choices meet him; optional `ch1-khe`) → `ch1-deep` (Độc Đằng) → `ch1-grove` (Mộc Giác, the absorption) → `ch1-cut` (Hùng, Cương, C1: Sẻ) → `ch1-return`. The Prologue's station now leads into it | `src/data/stages/ch1.ts` |
| **Scene text and staging, kept apart:** the words in one file per prose chapter; the staging (walks, props, choices, the way on) plays them with `play` | `src/data/ch1/text-*.ts`, `src/data/ch1/staging.ts` |
| **Story engine additions:** a scene inside a scene (`play`); the fight holds while a scene plays; an arena's intro scene and per-phase scenes; one-shot fight cues (first Rễ Giữ bind, first net); Diệp who waits at a place until a mark, and can be talked to; locked choice options (Ngự Linh, Cơ Sư); Mạch Ấn and item steps | `src/scenes/Stage.ts`, `src/data/cutscenes.ts` |
| **Places and people of Ch. I:** Mộc Thành's trunks, decks, huts, rope bridges and lanterns; the mentors' spots; streams, the hollow tree; the Làng Khê ruins; the weeping node; the Cut. Ngàn, the four mentors, wardens, Cương, Sẻ, the Tư mother and child | `src/artCh1.ts`, `LOOKS` in `src/artVillage.ts` |
| **Boss test arenas:** `?quick=1&stage=ch1-boss-docDang` (or `-hung`, `-mocGiac`) | `src/data/stages/ch1-bosses.ts` |
| **Test stage** for Ch. I systems: `?quick=1&stage=ch1-sandbox` (grants Rễ Giữ; boars, a rooted boar, poison mist, antidotes) | `src/data/stages/ch1-sandbox.ts` |
| **Ảnh Vệ:** twin blades, a quicker string, 6-frame perfect dodge → +1 Ảnh and a crit window, a landed string → +1 Ảnh, **Ảnh Kích** (J during a dodge) | `LIGHT_ANH`, `ANH` in `src/tuning.ts`; `src/player.ts` |

## Kits (ADR-0010)

The greybox defaults to the canon **Prologue kit**: brush-knife, 8-frame parry, block and herb pouch, with no class abilities. Add **`?kit=kiem`** to the URL to load the **Kiếm Khách** kit, which adds the 12-frame parry, Thế, Riposte, Phá Thế and the straight sword. **`?kit=anh`** loads **Ảnh Vệ**: twin blades, the quicker string, the 6-frame perfect dodge, Ảnh, and Ảnh Kích. **`?kit=linh`** loads **Ngự Linh** and **`?kit=co`** **Cơ Sư** (Phase 4, below). Without an override, the kit comes from the save's class (`CH1_CLASS`).

## What is implemented

| System | Spec | Where |
|---|---|---|
| Move, jump with coyote time and jump buffer (6 frames each), variable jump height | Combat Bible §2 | `src/player.ts` |
| Light 3-hit string, heavy attack with 2 charge levels, dodge with 10 i-frames and a perfect window, parry (8 frames; Kiếm Khách 12) | §2–3 | `src/player.ts`, `src/tuning.ts` |
| **Block** (hold parry): 25% chip damage, a stamina drain, guard break at zero stamina | §2 (amended) | `src/player.ts` |
| **Herb pouch**: a slot per herb found (cap 2), refilled at the shrine and on respawn | §2 (amended) | `src/player.ts` |
| Kiếm Khách kit: **Thế** pips from parries, a free **Riposte**, and **Phá Thế** (2 Thế, staggers the boss) | §3 (amended) | `src/player.ts`, `src/enemies.ts` |
| Logical resolution **480×270**, camera pinned to the ground lane | ADR-0009 | `src/tuning.ts`, `src/scenes/Prologue.ts` |
| Authored-art loader: Aseprite atlases listed in `public/art/manifest.json` replace generated frames by key | ADR-0011 | `src/scenes/Boot.ts` |
| Stamina (the Souls-lite rule: you may act while above zero) | §2 | `src/player.ts` |
| Startled boar: telegraph, charge, stun; its charge is parryable | §9; Prologue §9 | `src/enemies.ts` |
| **Nanh Rễ**: three phases; charge (dodge only), tusk swipe (parryable, causes a stagger), root-burst (telegraphed spikes); poise break from heavy hits and ripostes | Prologue §9; §8 | `src/enemies.ts` |
| Shrine checkpoint; respawn resets the boss | ADR-0006; §10 | `src/scenes/Prologue.ts` |
| Choice C2 → `PRO_SOW_SPARED`, stored in `localStorage` and the scene registry | Prologue §7 | `src/scenes/Prologue.ts` |
| Generated pixel art from the locked concept picks (protagonist B, Nanh Rễ A, Thanh Mộc A) | Art Bible; concept v0.1 | `src/art.ts` |

## Animation & game feel (v0.3)

### Architecture
- **`src/anim.ts`: `Animator`.** A frame-timed clip player.
  - Each frame has its own duration, an optional **tag** (`windup` / `active` / `recovery`) and an optional **event** (`step`, `swing`, `slam`, `stomp`, `thud`, …).
  - **Priorities:** LOCO < SETTLE < ACTION < HURT < DEAD. A lower-priority request cannot interrupt a running clip of higher priority.
  - Re-requesting the clip that is already playing is a no-op, so there is no flicker.
- **`src/clips.ts`: every clip in one place.** Attack clips are **built from `tuning.ts`**: the windup, active and recovery frame runs add up exactly to each attack's startup/active/recovery timings.
- **Animation-driven hitboxes:** `Player.currentHit()` is open only on `active`-tagged frames.
- **Gameplay and presentation are separate.** `Player.update()` runs the gameplay state machine; `Player.present()` only chooses clips.
- **`src/fx.ts`: a pooled effects system** of 180 reusable images, stepped manually (no tweens, no per-frame allocation). It provides dust, directional sparks, impact bursts, slash arcs, afterimages, leaves, sparkles, rings and motes.
- **Hit-stop on simulation time:** gameplay time, physics and character animation freeze, while effects, camera shake and UI keep running in real time.

### What changed and why

| Problem (v0.2) | Fix (v0.3) |
|---|---|
| Feet slid: a fixed 12 fps run on a ramping velocity | An 8-frame run whose `timeScale` follows ground speed; `runStart`, `skid` (on reversing) and `stop` settle frames |
| Squash-and-stretch used fractional `setScale` and blurred the pixels | Removed. Drawn **takeoff / rise / apex / fall / land** frames instead |
| Attacks had one pose per phase and swings didn't vary | 2 windup → smear + hit → follow → settle frames per swing. Three distinct swings (down-diagonal, rising, overhead slam) with smear frames; you can re-aim during windup |
| Hit-stop paused physics but animation kept moving | Simulation-time hit-stop scaled to damage (30–115 ms); effects keep moving |
| Weak impacts | Directional sparks, impact bursts, white flash, eased knockback (≈0.2 s ease-out), shake scaled to damage, HP and boss bars with a draining damage trail |
| Enemies had 2 frames | Boar: idle, walk, paw (telegraph), gallop, stun, hurt, death. Nanh Rễ: idle (root sway), walk, head-down windup, gallop, rear, slam, toss, daze, flinch (only when not committed to an attack), 3-frame collapse |
| A static world | Grass that sways in a travelling gust and is brushed aside by the player; drifting light motes; falling yellow-veined leaves; a flickering shrine with rising motes and a light ring; herbs that glint and bob; pickup sparkle with floating text; an `E` prompt; footstep dust on run contact frames; the camera leans toward the facing direction |
| Allocations every frame | Hurtboxes, hitboxes and hit lists are reused; effects are pooled |

### Measured (headless Chromium, software WebGL, 10 s of continuous boss combat)
- **59.3 fps average, 58.1 minimum.** `update()` costs about **0.08 ms** per frame (0.24 ms peak).
- Object count stays constant (350 → 350): **no leaks**.

### What still needs real artwork
Code can't add what isn't drawn. Every frame here is **generated from a stick-and-block pose rig**, so the following need hand-drawn pixel art to reach professional indie quality:
1. **Protagonist turn-around and 3/4 poses.** Facing is a mirror flip; a real turn needs 2–3 drawn frames.
2. **Coat cloth simulation.** The coat hem is a rectangle offset per frame; proper drape and flutter need hand-drawn secondary motion.
3. **Faces and expressions.** The face is one eye pixel; hurt, effort and death need drawn faces.
4. **Weapon and arm foreshortening** in the overhead slam and the rising slash: the rig draws straight lines.
5. **Dodge.** A roll or slide with real body compression; the rig can only crouch.
6. **Death fall.** A drawn tumble between the kneel and lying frames (frames 2 and 3).
7. **Nanh Rễ.** Leg articulation (the rig slides rectangles), a real rearing pose (only the head and front legs move), and roots that react to hits.
8. **Boar.** Gallop with spine flex, and a hit reaction from the direction of the blow.

Clip timings, tags and events are already in place, so authored frames can replace generated textures one key at a time (`src/art.ts`) without touching gameplay.

## Level notes

- **Ledges are one-way platforms.** You can walk under them and jump up through them, and each sits within a full jump's reach (≤ 42 px).
- **Input uses an event-driven press queue** in `Prologue.ts`. Phaser's `JustDown` loses a tap that starts and ends within one frame. Presses made during hit-stop are kept until the next simulated frame.
- **Attack, dodge and parry are buffered for 150 ms** (`player.ts`, `BUFFER_MS`). A press made just before an action becomes legal still fires. Attacks need the player to be on the ground; there is no air attack yet.
- **Bodies push apart.** The player is pushed out of boars and the boss each frame (`Prologue.separate()`). A dodge passes through with i-frames.

## Known greybox simplifications

- **Weapons:** the Prologue kit draws the **brush-knife** (a 15 px hooked blade). Its reach past the body edge is 28 px for lights 1–2, 32 px for light 3 and 36 px for the heavy. The Kiếm Khách kit draws the **straight sword** (24 px blade, crossguard, hip scabbard), with reach of 36 / 40 / 44 px.
- **Renderer:** WebGL when the browser supports it, otherwise Canvas (`Phaser.AUTO`, `src/main.ts`).
  - Canvas has no tints, so the hit flash, telegraph glow and dodge afterimage use an additive blend (`src/render.ts`), and particle colours are lost.
  - Add `?renderer=canvas` or `?renderer=webgl` to the URL to force one.
  - `NO_WEBGL=1` launches the playtest browser with WebGL disabled.
- **Audio is placeholder only:** every sound is synthesised at runtime in `src/sfx.ts` (Web Audio, no asset files). It starts on the first key press. There is no gamepad support and no save system beyond the one flag.
- Arcade physics. Final collision feel will be decided after playtesting (ADR-0008).
- Tuning values are the Bible's starting targets. Expect to change them after the first playtest.

## Testing

**CI.** `.github/workflows/ci.yml` builds the game on every push and pull request that touches `game/`, then runs two tests. `playtest/ci-shell.cjs` walks the real boot flow: title, name entry with a Vietnamese name, pause, options (difficulty, rebinding) and Continue from a shrine save. `playtest/ci-smoke.cjs` is described below. It runs for the Prologue kit, the Kiếm Khách kit and the Canvas renderer. The test is DEBUG-ASSISTED (teleports, one forced boss defeat), which keeps it deterministic. It checks the slice's spine: boot, move, the brush chore, the herb pouch, the shrine, the arena lock, block, death and respawn, the C2 choice and its flag, and R restart. Any console error fails it. To run it locally:

```bash
npm ci && npx playwright-core install chromium-headless-shell
npm run build && npx vite preview --port 4173 &
GAME_URL=http://localhost:4173/ node playtest/ci-smoke.cjs
```

The autonomous playtest scripts are in `playtest/`, and the findings are in [PLAYTEST_REPORT.md](PLAYTEST_REPORT.md). Section H of that report covers the fix pass and its re-test. The checks below were the original v0.3 checks:
- **Smoke:** clear the bush, meet the boars, damage the boss, take the C2 choice.
- **Walk-through:** walk under both ledges, land on a ledge, clear the bush with quick taps.
- **Timing:** stride `timeScale` matches ground speed; the hitbox is open only on `active` frames.
- **Stress:** the performance figures above.
