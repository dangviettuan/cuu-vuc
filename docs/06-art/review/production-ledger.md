# Cửu Vực production ledger

The durable record of Claude-owned production (`.claude/skills/cuuvuc-production-lead`). Each row is one task. A new session resumes from here, not from conversation memory. The lead (main Claude session) owns this file; workers report back to the lead.

- **Branch:** `art/claude-production-pipeline` (draft PR #15, stacked on #14 `7728f34`).
- **Base SHA for wave 0:** `6644aab`.
- **Status:** `todo` · `active` · `blocked` · `review` · `repaint` · `done` (with evidence).

## Capability gate (2026-12-03)

| Check | Result |
|---|---|
| Image-provider credentials in the environment (OpenAI, Google/Gemini/Vertex, Stability, Replicate, fal, BFL, Together, Hugging Face, Recraft, Leonardo, Ideogram, Runway, PixelLab…) | **None** (variable names checked, not values) |
| Local diffusion stack: torch, diffusers, mlx; ComfyUI (:8188), Automatic1111 (:7860), Draw Things, InvokeAI | **None** installed or running |
| Local models | Ollama: `qwen3-embedding:4b`, `qwen3.5:4b` (text only). Hugging Face cache: embedding and reranker models only |
| Pixel editors: Aseprite, LibreSprite, Krita, GIMP, ImageMagick | **None** installed |
| MCP servers (project and user config) | None configured. claude.ai Canva and Figma need sign-in, and neither offers reference-conditioned sprite generation |
| Image *viewing* (for review) | **Available**: Claude reads PNGs directly, and ffmpeg is installed for crops, contact sheets and video frames |
| Agents | The Agent tool is available. The project's `cuuvuc-*` agent types load only at session start, so workers run as general-purpose agents briefed with their role file and skill |

**B-1 resolved by owner decision (2026-12-03): option 2, a free local model on this Mac.**
- **Model:** **Qwen-Image-Edit-2511** (`Qwen/Qwen-Image-Edit-2511`, Hugging Face licence **Apache-2.0**, not gated), run natively on Apple silicon by `mflux` 0.24.0 (MLX; `mflux-generate-qwen-edit --model qwen-image-edit-2511`). It does multi-reference image editing and is quantized to 4-bit at load to fit 24 GB.
- **Hardware:** Apple M5 Pro, 24 GB unified memory, macOS 26.6.2.
- **Environment:** `~/cuuvuc-imagegen/.venv` (Python 3.12, created with `uv`). Weights live in the Hugging Face cache; nothing goes in git.
- **Rejected for licence:** `Qwen/Qwen-Image-2.1`, `-2.1-Turbo` and `AiArtLab/zen-image-edit` (Qwen Research licence); FLUX.1 Kontext dev (non-commercial); the third-party 4-bit re-quantizations of 2511 (`ovedrive/…`, `toandev/…`, CC-BY-NC-SA).
- **Rejected for provenance:** `mzbac/…-8bit`. Only the official weights are used.
- **Probe 1 (Qwen-Image-Edit-2511): infeasible on this Mac.**
  - Weights downloaded (58 GB, revision `6f3ccc0b`), and a 4-bit copy saved (transformer 12 GB).
  - `mflux` deliberately keeps Qwen's 8B text encoder in bfloat16: 14 GB, 15.5 GB for edits. Its README also says Qwen degrades badly at 6-bit or below.
  - Together that's about 27.5 GB on a 24 GB machine. The probe (stomp edit, 1200×816, 30 steps, `--low-ram`) filled 40.8 of 42 GB of swap without finishing step 1, so it was stopped.
  - The only pre-quantized text encoders come with the non-commercial third-party builds already rejected.
- **Backend switched: FLUX.2 [klein] 4B** (`black-forest-labs/FLUX.2-klein-4B`, **Apache-2.0**, not gated), via `mflux-generate-flux2-edit`.
  - It's a distilled 4B model with native multi-reference editing in about 4 steps, so it fits 24 GB.
  - Its sibling, klein 9B, is non-commercial: excluded.
  - The Qwen weights stay cached for a machine with more memory.
- **Probe 2 (FLUX.2 klein 4B, 8-bit): the capability gate PASSES** (2026-12-03, revision `e7b7dc27`, licence file checked: Apache 2.0).
  - **Run:** the D3 stomp edit with 3 references (D2 `mg_stomp` ×3 on magenta, the approved D master, D2 `mg_rear` ×3), 1200×816, 4 steps, seeds 101 and 102. About 3.6 min per image, 18.4 GB peak memory.
  - **Identity:** excellent. Mane, rune, fungus, moss, bark and stone match the master, and the living/charred antler asymmetry with amber cracks and both strips reads more clearly than D2's.
  - **Pose control:** weak. Seed 101 stays near the D2 stance, so it isn't a stomp. Seed 102 lifts a forehoof but grows a charred branch from the tail (anatomy P1).
  - **Lessons:** use the nearest existing pose as the base canvas, fewer competing references, explicit change-the-pose wording, and seed sweeps.
  - **Evidence:** `docs/06-art/production/probe/` (side-by-side, prompts, metadata, input and output SHA-256).
  - **GPU:** one generation at a time (18 GB peak), so one producer at a time.

*Original finding (before the owner's decision):* **Blocker B-1: no image-generation backend.** No authored art (D3 repaints, Hero/Diệp sets, E1 approach transition) can be produced in this session. This is escalated to the owner on issue #12 with options. Until it's resolved, waves continue on design packets, contracts, validation and integration infrastructure, and QA. Nothing procedural stands in for art.

## Tasks

| ID | Task | Owner | Depends on | Branch / SHA | Inputs | Status | Latest review | Evidence | Next / blocker |
|---|---|---|---|---|---|---|---|---|---|
| W0-0 | Image-backend capability gate | lead | — | `6a0377c` | env, local tools | **done** (FLUX.2 klein 4B passes) | lead inspection of the probe outputs | `docs/06-art/production/probe/` | — |
| W0-1 | Shared style card and design packets: D3 repaint briefs per key, Hero and Diệp complete-set briefs, E1 approach-transition brief | `cuuvuc-art-director` (re-run) | W0-2 | `5461191` | art bible, picks, D2/E1 reports and images, packs, W0-2 contracts | **done** | lead read: accepted; conflicts settled below | `docs/06-art/production/packets/` (style card SC-1 with reference SHA-256s and Qwen recipe; `d3-mocgiac.md`, `hero.md`, `diep.md`, `e1-approach.md`, `README.md`) | the probe confirms the recipe's steps, size and guidance |
| W0-2 | Exact runtime contracts: every clip key, frame, cell, anchor and weapon variant for Hero (5 kits), Diệp, Mộc Giác; machine-readable | `cuuvuc-runtime-engineer`, read-only (re-run) | — | `5461191` (game source = `e061704`) | `game/src`, ADR-0011, running build | **done** | lead sanity check: counts match | `docs/06-art/production/contracts/` (`hero.json` 69 keys / 38 clips, `diep.json` 18 / 8, `mocgiac.json` 16; `derive/` regenerates them; two runs byte-identical) | decisions D-1, D-2 below |
| W0-3 | Atlas contract validator and atomic complete-set trial install for Hero/Diệp (`&hero=`, `&diep=`), with tests | runtime-engineer agent (worktree) | W0-2 | `a6014cc`, merged as `adefff6` | `game/src/core/characterSets.ts`, artTrial, Boot, art, artDiep, outline, `validate-atlas.cjs`, `CHARACTER-SETS.md` | **done** (merged) | `cuuvuc-qa-reviewer`: **PASS**, no P0/P1, six P2 | QA re-ran: trial-checks 101/101 twice; texture-diff vs base 0/0/0 on all 5 kits in 4 flag sets; ci-foe-frames passes; real keyboard play 5/5 kits; larger-cell placement in WebGL and Canvas, both facings; validator rejects 9/10 broken fixtures (QA logs in scratch `agents/qa-w0-3/`) | W0-3b: P2 fixes |
| W0-3b | QA P2 fixes: `mirror` must be boolean; reject empty or out-of-bounds frames in game; validator checks feet-centre x; contract cross-check prints SKIP and now runs; left-facing and Canvas larger-cell tests; no page error when a registered set has no files | runtime-engineer agent (worktree) | W0-3 | `9e0d192` (merged) | QA report | **done** | lead re-check (independent of the producer): diff review; rebuilt and ran trial-checks **114/114** (0 skip), texture-diff vs the `main` build **0/0/0** on all 5 kits (739), ci-foe-frames passes | — |
| W1-1 | D3 Mộc Giác repaint: `mg_stomp`, `mg_bleed`, `mg_charge`, `mg_rear`, antler asymmetry across all 16 | `cuuvuc-asset-artist` (exclusive GPU) | W0-0, W0-1 | art uncommitted (`game/art/trial/batch-d3/`, `game/public/art/trial/batch-d3/`); `boss=d3` registered `065074d` | D2 pack, D master, `packets/d3-mocgiac.md` | **repaint** (cycle 2, phase B; the antler key passed the gate: seed 202, approved with notes N1–N4; area metric retired for structural checks) | critic round 1 (`docs/06-art/review/batch-d3/critic-round1.md`): **REPAINT, not promotable**. Stomp and charge REJECT. **P0:** charge swaps the antler sides. **P1:** the 4 repaints read as another animal (whole frames generated from the master, D2 body not locked); stomp gives no tell; charred antler 0.38× (inherited by 12 frames); bow mask seam; bleed off-model. Runtime 118/118 (critic re-run) | critic evidence (21 PNGs) | Phase A: the antler key alone → critic gate → phase B: re-derive the keep-frames; repaint rear, stomp, charge and bleed with the D2 frame as slot 1 and identity lock |
| W1-2 | Hero complete set (all clip keys, sword kit first; then 4 kits) | asset artist | W0-1, W0-2, W0-3, **X-2** | uncommitted (`game/art/trial/hero-kiem/`, 32 MB) | approved hero design, `packets/hero.md` | **blocked on owner decision X-2** (actor density) | critic round 2 (`docs/06-art/review/hero-kiem/critic-master-round2.md`): **REJECT** both the 1× frame (r6 s63) and the 1× route under D-3. The generator draws every anchor at 12× and 3×; the 12:1 reduction to 48 px leaves the hilt at 2 px, the strap broken and the face lost. Scores 2/3/3/2/3. 3× density reads clearly at zoom 3 and 4. Steel guard `#b9c2c4` accepted (lock it in `hero.md`) | `critic-master-round2/density-comparison.owner.png` | after X-2: either a 3× master (height 48 ±1, coat map at 3×, thinner hair rim) with per-zoom textures, or an approved 1× pixel pass. ~20 GPU min so far |
| W1-3 | Diệp complete set | asset artist | W0-1, W0-2, W0-3, **X-2** | — | approved Diệp design | todo (density follows the hero: X-2) | — | — | — |
| W1-4 | E1 approach transition, x 0–300 (authored, no stretching or mirroring) | environment artist | W0-1 | art uncommitted (`game/art/trial/e1-approach/`, 54 MB: commit only the plate, provenance and small sheets) | E1 master, `packets/e1-approach.md` | **review** (candidate delivered; W1-4b runtime flag `&approach=e1a` in progress, runtime engineer) | artist self-check (not approval): seed 202, 1280×816 → crop 900×810, whole-plate colour match; seam band-mean difference 9.6 mean / 30.5 worst (limits 16 / 32). Open: 183 red px outside the 20-px zone (lily, rust leaves); lane fringe 3–4 logical px low; roots on the lane at x 0–110; softer than E1 at 3×. **Not delivered:** the ≥1980 master and 4 layer PNGs (memory and 1 MP limits; packet deviation). Lead glance at 1×: reads as one scene with E1. Incident: the artist's `pkill -f` killed the hero artist's queued r4 job before it took the lock; it ran nothing, and the artist was told | `e1-approach/sheets/`, `provenance/plate.json` | runtime stills with the shrine and herbs → independent critic |

## Lead decisions (engineering, within delegated authority)

- **D-1: per-weapon hero art.** All 69 hero keys change with the weapon: 5 drawings per key (`p_death3` has 4), 308 drawings for all five kits. The production loader (ADR-0011) would apply one authored `p_*` frame to every kit, so hero sets are produced **per weapon** and integrated through the weapon-aware trial path (`weapons`, `trialFrame`). Promotion to production needs a weapon-qualified loader. That's a runtime change, made with regression proof before any promotion; not now. Production order: **kiem (sword) first**, then prologue (knife), anh (twin), linh (staff), co (crossbow; 47 keys).
- **D-2: hero cell.** The 72×76 cell already clips the sword and staff at x 71 (`p_aS`, `p_bS`, `p_oS`, `p_airS`, `p_aim`, `p_death3`; `p_death2` at the bottom for kiem). Authored hero frames get a wider cell with the **same foot anchor** (sole row 72, body 10×44 at the same position relative to the feet). Supporting that is a presentation-only loader change (W0-3 follow-up), with texture-diff and foe-frame regression proof.

- **D-3: deterministic post-processing (2026-12-04).** Allowed when logged in provenance and the pre-map source is kept: (a) block-mode (dominant colour per block) integer downscale in place of nearest sampling, because nearest /12 leaves speckle and key-tinted noise; (b) palette maps on existing pixels only, with no geometry change: the reserved thread colour snapped to exact `#C8323C`, and pure-black edge pixels darkened from their neighbours (SC-1 §3: coloured outline). Not allowed: adding, moving or redrawing pixels by code (procedural redraw). Whether the result looks right stays the critic's call.

- **D-4: hero contrast criterion (2026-12-04).** The packet's ≥30 luma-difference rule can't be met on E1 or Reset C (backgrounds 50–135 luma), so it becomes advisory. Binding instead: at 1×, with the runtime `_ol` ring, the silhouette and three anchors (sword hilt, diagonal strap, thread) read at E1 x 40, x 120 and the right end, and on Reset C, in both facings, as judged by the critic.

- **D-3a (2026-12-04): removal in layered composites.** In a composite of a generated layer over existing art, deleting generated-layer pixels to reveal the existing layer below (or transparency) is allowed when logged and the before image is kept. First use: narrowing the D3 key's strips to 3 px or less. If a removal leaves a hole or a cut-off edge, it goes back for repaint, not a patch.

## Pre-existing engine findings (backlog: logged, not fixed; none blocks art)

From the W0-2 inventory (`docs/06-art/production/contracts/README.md`). Gameplay-affecting items need an owner decision before any change.

| ID | Finding | Area | Gameplay effect? |
|---|---|---|---|
| E-1 | The sparring Diệp's hit boxes sit 4 px low relative to her feet: the foe code measures from the cell bottom, 4 px below her sole row | combat geometry | yes, minor (needs a decision) |
| E-2 | `AttackDef.height` has no effect on ground hits: the 34 px minimum always wins (cell rows 36–69) | combat geometry | yes (needs a decision) |
| E-3 | Diệp's `d_*_ol` outline textures are built at boot but never drawn | presentation | no |
| E-4 | The hero gets two outline rings (the frame's own coloured outline, then a dark `_ol` ring outside) | presentation | no; art bible wants one coloured outline |
| E-5 | `trialCanvas()` ignores atlas trim offsets; trial atlases must be untrimmed (the production `Boot.split` handles trim) | loader | no, while atlases stay untrimmed |
| E-6 | Comments give stale sizes (`art.ts` hero 48×56; `mocGiac` doc 300×170) | docs | no |
| E-7 | The v0.9 generated Mộc Giác antlers touch cell row 0 (cut at the top) | generated fallback art | no |

## Canon and direction questions

| ID | Question | Settled by | Status |
|---|---|---|---|
| C-1 | `approved-direction.png` shows the hero with a red head ribbon and sash, Diệp with a bun, and both boss antlers leafy, against locked canon | The standing rule (Batch A handoff) that canon overrides generated mockups. The image is a reference for rendering and light only | **lead, settled** |
| C-2 | Batch B Diệp's bun/top-knot vs canon short hair | Canon: short hair | **lead, settled** |
| C-3 | `mg_bleed` cue: canon prose says black sap; the owner's D3 brief says "clear ember-red phase cue"; Batch D used red cracks | **Provisional:** black sap bursting from the veins, lit by ember heat (orange-red, well clear of #C8323C's hue), which satisfies both | **owner to confirm** |
| G-1 | The boss's physics body (offset x 107, centre 182 of a 400-wide cell) does not mirror with `flipX`. In the usual left-facing fight, the body and the sweep/charge boxes sit about 36 px off the art's body; the sweep and charge art ends about 35 px short of their boxes. This is true for v0.9 too, and art cannot fit both facings | Only a combat-geometry change fixes it (mirror the body offset with facing, or centre the body) | **owner decision (gameplay)** |
| G-2 | With the default HUD, no boss crown clears the counters at the view's left; the compact HUD prototype clears idle but not a rear at row 65 | Making the compact HUD the default is a UI change | **owner decision (UI)** |
| X-1 | Full RGB and 3×-density art (plates, possibly actors); no baked outline on Mộc Giác (as in D2); the red already in E1 | Provisional exceptions, all opt-in | **owner decision (Art Bible)** |
| X-2 | **Actor density.** At 48 px and 1×, the generator plus a 12:1 reduction can't hold the hero's anchors (critic round 2 REJECT). Options: (A) 3× density for the hero and Diệp (144 device px, still 48 logical; per-zoom textures with a 1× set for zoom 1; about 35 MB per kit untrimmed; an Art Bible exception; a presentation-only runtime change with D-2-level regression proof); (B) keep 1× and allow a reviewed pixel pass at 1× (placed clusters), which D-3 bars today; (C) keep the current in-game hero | W1-2 and W1-3 paused | **owner decision, asked 2026-12-04** |

Producers follow the provisional settlements; nothing is promoted to production before the owner decides the open items.
