# Cửu Vực production ledger

The durable record of Issue #12 production. Each row is one task. A new session resumes from here, not from conversation memory. The Codex lead owns this file and independently reviews all worker output; the preserved Claude role material is historical. Current orchestration rules live in `AGENTS.md` and `.agents/skills/cuu-vuc-art-pipeline/`.

- **Branch:** `art/claude-production-pipeline` (draft PR #15, including the prior #13/#14 art trials).
- **Current checkpoint:** `dbed32` (2026-12-06; branch `art/claude-production-pipeline`; owner-supplied `mg_stomp_candidate.png` was untracked at task start and retained; no branch change, commit, push, merge, or promotion).
- **Base SHA for wave 0:** `6644aab`.
- **Status:** `todo` · `active` · `blocked` · `review` · `repaint` · `done` (with evidence).

## Historical capability gate (macOS, 2026-12-03)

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

## Codex takeover audit (Windows/WSL, 2026-12-05)

| Check | Verified result |
|---|---|
| Host / GPU | WSL2 on Windows; `/dev/dxg` and D3D12 bridge present. Windows reports Intel Arc Graphics, driver `32.0.101.8243`. No CUDA/NVIDIA device. |
| Local image stack | No `torch`, `diffusers`, `transformers`, `mflux` or ComfyUI Python packages; no mflux, ComfyUI, A1111, InvokeAI, Krita, GIMP or ImageMagick executables found. Ports 8188 and 7860 are closed. |
| Provider configuration | No image-provider environment variable names found (names checked, not values). |
| Ollama | Endpoint `127.0.0.1:11434` responds. This is a text-worker service, not the required reference-conditioned production image backend. |
| Previous backend | The macOS MLX/mflux environment and cached weights are not present on this machine. Historical outputs and provenance remain valid, but the backend cannot be assumed or invoked here. |
| Capability ruling | **Image production is blocked on a licence-compatible, provenance-complete reference-conditioned backend.** Review, engineering, validation and documentation continue. Codex's hosted image facility is not used for production because it does not expose the packet-required model revision, licence, seed and reproducible settings. No procedural substitute is allowed. |

### Repository reconciliation

- `ea4bd65` committed the previously described “uncommitted” D3 and E1 art, provenance and review evidence. `d69a67d` committed the E1 approach runtime flag/evidence. The task rows below now reflect repository contents rather than the pre-save session state.
- W1-1 cycle 2 is incomplete: `c2/frames/` contains **9/16** processed frames (`bleed`, `hurt`, `idle0`, `idle1`, `sweep`, `walk0`–`3`). Missing are `low`, `bow`, `stun`, `down`, `rear`, `stomp` and `charge`; there is no cycle-2 atlas to review or promote.
- The cycle-2 key provenance and checksum manifest had stale records; these were repaired in `e3d7e3a`. Art bytes were not changed.
- W1-4 has a committed 900×810 flat plate and complete opt-in runtime evidence, but no ≥1980×810 master and no four RGBA source layers. Independent critic round 1 is `REPAINT`, not promotable.

### Exact-HEAD baselines

- Installed locked dependencies with `npm ci` because `game/node_modules` was absent; npm reported one high-severity dependency audit finding. No `npm audit fix` was run.
- `npm run typecheck && npm run build`: **PASS**. Existing warnings remain for the runtime-resolved font and a >2 MB bundle chunk.
- Full `art/trial/trial-checks.cjs` against the production preview: **PASS** (all reported checks; no failures).
- `art/trial/ci-foe-frames.cjs`: **PASS**. Sweep tell/active 721/241 ms; charge 851/901 ms; roots 651/201 ms.
- Texture diff, default versus `?art=reset-c&arena=e1&approach=e1a&boss=d3`: **PASS** for all five kits, 742 textures, exactly 16 changed / 3 added / 0 removed, matching the manifest.
- Playwright's WSL Chromium headless-shell revision 1255 was missing on the first run, then installed; the rerun passed. This changed the user cache, not repository source.

### Local-worker gate

- `tools/local-worker.sh` reached Ollama from a clean detached worktree at `aa9ec91`. A bounded `gpt-oss:20b` smoke test completed and independently left the worktree clean.
- The first read-only inventory assignment (`mimo-v2.6`) overflowed its context after broad file reads. The single protocol retry (`gpt-oss:20b`) ignored the narrowed output contract and was stopped after it began dumping the full tree. Both failed assignments left the worktree clean. Do not claim delegated audit results; the Codex lead performed and verified the audit directly.
- A later two-path D3 filename-set validation initially misread the contract schema; its one correction retry, with the exact jq selector, succeeded: required 16, present 9, the same 7 missing keys listed above, no unexpected keys, clean worktree. The lead independently reproduced the result.
- Worker connectivity and exact-command validation are verified. Treat schema discovery/repository inventory as unreliable on these local models; keep assignments very small, supply exact extraction commands where possible, and independently check `git status --short`, `git diff` and all reported results.

### Continuation checkpoint (2026-12-05)

- One bounded read-only `gpt-oss:20b` local-worker inventory completed (exit 0). It found 9/16 D3 C2 processed frame PNGs and no C2 atlas; missing keys: `mg_low`, `mg_bow`, `mg_stun`, `mg_down`, `mg_rear`, `mg_stomp`, `mg_charge`.
- Lead independently checked the 16-key packet, PNG filenames and atlas path. Result matches the worker. Lead read PNG IHDR directly: E1 flat and precolour plates are each 900×810 RGB; no ≥1980×810 master or four 900×810 RGBA source layers are present.
- **Milestone completed: production-input inventory reconciled** for W1-1 and W1-4. No assets were generated or changed. W1-1 remains **repaint / blocked on a compliant image backend**; W1-4 remains **repaint / blocked on a compliant image backend**, with its round-1 defects and X-1 owner decision preserved. Do not regenerate D3's nine existing frames or alter E1's plate while blocked.
- Worker did not have an image metadata utility; dimensions were independently verified from PNG headers. Worktree was clean before and after; no code or runtime checks were needed for this documentation-only checkpoint.

### Mộc Giác D3 Cycle 2 rear candidate (2026-12-05)

- Starting HEAD: `7bc11e1`; owner input `game/art/trial/batch-d3/inputs/mg_rear_candidate.png` retained unchanged (SHA-256 `45fccb9d1c802daab52f05448dc290a5500c19666c9d3d7a440a8a073c82ec00`).
- Delegation: `tools/local-worker.sh gpt-oss:20b` was run in a detached clean worktree, then retried with specific NumPy installation instructions. Both runs produced no changes: the worker sandbox could not fetch NumPy, required by the existing D3 tools. Lead completed the bounded processing in that isolated worktree with NumPy in its ignored dependency directory, reusing `d3lib.py` despill, island removal and measurement helpers.
- Experimental output only: `batch-d3/c2/candidates/mg_rear_candidate.png` (400×270 RGBA; SHA-256 `f089fee093d82ea68abd52c2700a643a8d1994a96cdba01a0cac3c43b1c00d94`); provenance is adjacent. No `c2/frames/`, atlas, manifest, gameplay or approved asset changed.
- Numeric validation: **PASS** all recorded checks. Top row 72; forehooves lowest row 214; hind hooves spans x 128–152 and 162–196, both on row 269; bounds pass; centroid 172.8; front 270; C2-key silhouette IoU 0.343; alpha binary; transparent RGB zero; reserved/saturated red and red edge contamination 0. Visual comparison: `batch-d3/sheets/c2/mg-rear-candidate-comparison.png` (D2 rear / C2 approved key / candidate). Visual art approval remains pending; candidate is not promoted.
- Next: independent visual review of this experimental pose. The official Cycle 2 set remains incomplete at 9/16 frames and blocked from set review/promotion.

### Mộc Giác D3 Cycle 2 batch follow-up (2026-12-05)

- Starting HEAD: `9c95d6d` on `art/claude-production-pipeline`; owner worktree was clean. No existing accepted C2 frame or candidate source was edited.
- `mg_rear_candidate.png` and its normalized C2 candidate remain byte-identical to the preceding checkpoint (SHA-256 `f089fee0…b1c00d94`); input remains SHA-256 `45fccb9d…c82ec00`. Lead inspected the D2/key/candidate comparison and a new available-frame sheet. Visual art acceptance remains pending. The sidecar verifies output bytes, but the original generator/backend/seed are unknown; provenance acceptance is not passed.
- Existing generation canvases are present for the six remaining requests (`low`, `bow`, `stun`, `down`, `stomp`, `charge`), based on D2 pose sources and the phase-A C2 key. Five input manifests were made repo-relative without changing image bytes. Audit found 146 source/output references resolve and match their recorded hashes; one unrelated legacy `in-antlerkey-k3.png` record still names the absent `work/antlerkey3/key_idle0_composite.png` source and remains unresolved.
- Artist inputs still required: hand-drawn binary 400×270 antler masks for keep-frames `mg_low`, `mg_bow`, `mg_stun`, `mg_down`; the `sheets/masks/*.diff.png` images are not masks. Full-frame authored art remains required for `mg_stomp` and `mg_charge`. `mg_stomp` must wait on an approved D3 `mg_rear` continuity reference or replacement. The experimental rear candidate is not approved.
- Review evidence: `sheets/c2/available-frames-10.png`, `anim-walk-c2-existing.gif`, `candidate-availability.json`, `input-readiness.json`, and `incomplete-validation.json`. Official production keys remain 9/16; missing official keys are `mg_low`, `mg_rear`, `mg_stomp`, `mg_charge`, `mg_bow`, `mg_stun`, `mg_down`. No incomplete atlas was built or installed.
- Added read-only `tools/validate_c2.py`, portable D3 root discovery in `tools/d3lib.py`, and nine targeted unit tests. The local `gpt-oss:20b` smoke test passed, but its two bounded implementation attempts produced no changes; the retry ended after local response-stream failures. Lead implemented and reviewed the diff. `python3 -m unittest discover -s game/art/trial/batch-d3/tests -p 'test_validate_c2.py'` passed (9 tests); `py_compile`, `cd game && npm run typecheck`, and `npm run build` passed (the pre-existing unresolved font and bundle-size warnings remain). Running the validator on the nine existing frames plus staged rear candidate reports 0 mechanical failures, six missing keys in that staged set, ten provenance blockers, and overall **BLOCKED**. Existing `tools/selfcheck.py` is blocked in this environment by missing NumPy. **Visual/provenance gates remain BLOCKED; no promotion.**

### D3 Cycle 2 artist handoff (2026-12-05, base `81f6ca5`; resumed)

- Processing ran with `~/.venvs/cuuvuc-art/bin/python` (NumPy 2.5.5, Pillow 13.0.0). Rear v2 used `process_external_rear_candidate.py` and its existing D3 helpers. Charge used D3 `despill`, `remove_islands`, `measure`, `save_rgba`, and saturated-red cleanup with uniform LANCZOS scaling and whole-pixel placement. Exact source hashes/origin are recorded; model revision and seed remain null.
- Both normalized candidates pass their numeric packet checks. Rear top row 72, body centroid 173.4, front 271, two hind contacts planted, forehooves ≤229, silhouette IoU 0.359, no reserved/saturated red. Charge top 120, centroid 181.8, front-in-box max x 272 for rows 200–269, rear 75, one planted hoof, no reserved/saturated red. Candidate-only `validate_c2.py`: zero mechanical failures; overall remains **BLOCKED** because the set lacks 14 other keys and provenance needs human confirmation.
- Both rear ribbons survive. The first is 4 px wide (target ≤3), the second 3 px; both are ≤30 px long. Record this visual defect; no pixel narrowing was made. Four masks pass manifest hash, D2 source hash, binary alpha, pixel count and polygon checks.
- Evidence: `incoming/evidence/processing-status.json`, `candidate-frame-validation.json`, `mask-validation.json`, rear and charge comparisons and ribbon detail. Targeted tests pass 9/9. Original inputs, previous rear candidate and approved frames remain unchanged; no atlas, promotion or installation.

## Tasks

| ID | Task | Owner | Depends on | Branch / SHA | Inputs | Status | Latest review | Evidence | Next / blocker |
|---|---|---|---|---|---|---|---|---|---|
| W0-0 | Image-backend capability gate | lead | — | `6a0377c` | env, local tools | **done** (FLUX.2 klein 4B passes) | lead inspection of the probe outputs | `docs/06-art/production/probe/` | — |
| W0-0b | Recheck image capability on replacement Windows/WSL host (not a repeat of Wave 0 art) | Codex lead | — | current audit at `aa9ec91` | WSL/Windows GPU, packages, endpoints, provider variable names | **blocked** (no compliant backend installed/configured) | Intel Arc/D3D12 bridge exists; macOS mflux stack absent; Ollama is text-only | takeover capability table above | Select and qualify a licence-compatible Intel/Windows reference-edit backend before any new D3/E1 generation; retain the original probe and approved references |
| W0-1 | Shared style card and design packets: D3 repaint briefs per key, Hero and Diệp complete-set briefs, E1 approach-transition brief | `cuuvuc-art-director` (re-run) | W0-2 | `5461191` | art bible, picks, D2/E1 reports and images, packs, W0-2 contracts | **done** | lead read: accepted; conflicts settled below | `docs/06-art/production/packets/` (style card SC-1 with reference SHA-256s and Qwen recipe; `d3-mocgiac.md`, `hero.md`, `diep.md`, `e1-approach.md`, `README.md`) | the probe confirms the recipe's steps, size and guidance |
| W0-2 | Exact runtime contracts: every clip key, frame, cell, anchor and weapon variant for Hero (5 kits), Diệp, Mộc Giác; machine-readable | `cuuvuc-runtime-engineer`, read-only (re-run) | — | `5461191` (game source = `e061704`) | `game/src`, ADR-0011, running build | **done** | lead sanity check: counts match | `docs/06-art/production/contracts/` (`hero.json` 69 keys / 38 clips, `diep.json` 18 / 8, `mocgiac.json` 16; `derive/` regenerates them; two runs byte-identical) | decisions D-1, D-2 below |
| W0-3 | Atlas contract validator and atomic complete-set trial install for Hero/Diệp (`&hero=`, `&diep=`), with tests | runtime-engineer agent (worktree) | W0-2 | `a6014cc`, merged as `adefff6` | `game/src/core/characterSets.ts`, artTrial, Boot, art, artDiep, outline, `validate-atlas.cjs`, `CHARACTER-SETS.md` | **done** (merged) | `cuuvuc-qa-reviewer`: **PASS**, no P0/P1, six P2 | QA re-ran: trial-checks 101/101 twice; texture-diff vs base 0/0/0 on all 5 kits in 4 flag sets; ci-foe-frames passes; real keyboard play 5/5 kits; larger-cell placement in WebGL and Canvas, both facings; validator rejects 9/10 broken fixtures (QA logs in scratch `agents/qa-w0-3/`) | W0-3b: P2 fixes |
| W0-3b | QA P2 fixes: `mirror` must be boolean; reject empty or out-of-bounds frames in game; validator checks feet-centre x; contract cross-check prints SKIP and now runs; left-facing and Canvas larger-cell tests; no page error when a registered set has no files | runtime-engineer agent (worktree) | W0-3 | `9e0d192` (merged) | QA report | **done** | lead re-check (independent of the producer): diff review; rebuilt and ran trial-checks **114/114** (0 skip), texture-diff vs the `main` build **0/0/0** on all 5 kits (739), ci-foe-frames passes | — |
| W1-1 | D3 Mộc Giác repaint: `mg_stomp`, `mg_bleed`, `mg_charge`, `mg_rear`, antler asymmetry across all 16 | asset producer (exclusive image backend) | W0-0, W0-1 | art committed in `ea4bd65`; `boss=d3` registered in `065074d`; provenance/checksum repairs in `e3d7e3a` | D2 pack, D master, `packets/d3-mocgiac.md` | **repaint** (isolated 16-key review assembled; stomp candidate fails visual continuity) | round 1 remains **REPAINT, not promotable**. Cycle-2 contact sheet and sequence previews exist; 0 mechanical failures. Overall validator **BLOCKED** on human provenance. `mg_stomp` has weak shoulder compression, hind-hoof discontinuity and centroid 161.6 vs D2 190.0. Rear V2 remains reference-only; first ribbon is 4 px (>3 px target). | `review/batch-d3/critic-round1.md`; `incoming/evidence/cycle2-review/`; `incoming/antler-repaint/evidence/processing-report.md` | Repaint stomp with compressed shoulder and rear-hoof plants continuous with Rear V2; complete human provenance and visual gates. No promotion |
| W1-2 | Hero complete set (all clip keys, sword kit first; then 4 kits) | asset producer | W0-1, W0-2, W0-3, **X-2** | 253 trial files / 32 MB committed in `ea4bd65` under `game/art/trial/hero-kiem/` | approved hero design, `packets/hero.md` | **blocked on owner decision X-2** (actor density) | critic round 2 (`docs/06-art/review/hero-kiem/critic-master-round2.md`): **REJECT** both the 1× frame (r6 s63) and the 1× route under D-3. The generator draws every anchor at 12× and 3×; the 12:1 reduction to 48 px leaves the hilt at 2 px, the strap broken and the face lost. Scores 2/3/3/2/3. 3× density reads clearly at zoom 3 and 4. Steel guard `#b9c2c4` accepted (lock it in `hero.md`) | `critic-master-round2/density-comparison.owner.png` | after X-2: either a 3× master (height 48 ±1, coat map at 3×, thinner hair rim) with per-zoom textures, or an approved 1× pixel pass. Do not regenerate the existing trials. ~20 GPU min so far |
| W1-3 | Diệp complete set | asset artist | W0-1, W0-2, W0-3, **X-2** | — | approved Diệp design | todo (density follows the hero: X-2) | — | — | — |
| W1-4 | E1 approach transition, x 0–300 (authored, no stretching or mirroring) | environment producer | W0-1 | plate/provenance committed in `ea4bd65`; runtime flag/evidence committed in `d69a67d` | E1 master, `packets/e1-approach.md` | **repaint** (runtime integration complete; art gate failed) | independent critic round 1 (2026-12-05): **REPAINT, not promotable**. Good 1× continuity and root-arch composition. P1: 183 reserved-red pixels outside allowed seam zone; bright lane 3–5 logical px low; roots falsely read as obstacles at x 0–110; softer density at 3×. Required master and four layers absent. X-1 remains owner-pending | `review/e1-approach/critic-round1.md`; committed runtime stills/crops; `provenance/plate.json` | Preserve the composition; repaint the approach-side red/lane/root/detail faults and deliver the master/layers after a compliant backend exists. Do not edit E1 or promote the current plate |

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

### D3 Cycle 2 keep-frame mask processing (2026-12-05; experimental only)

- Owner supplied four mask SHA-256 values for `mg_low`, `mg_bow`, `mg_stun`, and `mg_down`; every actual mask hash matched. All four incoming repaint input hashes also matched their provenance sidecars. Draft-mask status did not block this explicitly experimental, mask-confined processing.
- Produced normalized, whole-pixel-registered composites in `game/art/trial/batch-d3/incoming/antler-repaint/experimental/`. Per-frame sidecars record source, mask, registration, output hash, and missing generator provenance. Individual and aggregate comparisons/mask diffs are in `incoming/antler-repaint/evidence/`.
- Outside-mask preservation is byte exact: **0 changed pixels** for every frame. Outside-mask registration alpha IoU: `mg_low` .9412, `mg_bow` .9287, `mg_stun` .9733, `mg_down` .9355. Candidate outputs have binary alpha, transparent RGB zero, bounds in cell, and baseline row 269. Reserved-red count is zero on all four. `validate_c2.py`: **0 mechanical failures**; full-set result **BLOCKED** (12 required keys absent from the candidate-only directory; provenance confirmation remains required). Targeted tests: **9/9 PASS**.
- Visual acceptance remains pending; antler topology/material must be reviewed against the approved C2 key. No official C2 frame, atlas, runtime, or promotion changed. Rear V2 was left untouched. Full per-frame provenance and results: `game/art/trial/batch-d3/incoming/antler-repaint/evidence/processing-report.md`.

### D3 Cycle 2 continuation review (2026-12-06; isolated)

- Refined only `mg_low`, `mg_bow`, and `mg_down` antler masks. Preserved originals under `incoming/evidence/cycle2-review/before/`; new masks/composites under `masks/` and `frames/`. Candidate-informed mask extension enters only D2-transparent regions within 8 px of the original mask. Added pixels: 151 / 91 / 105. All original opaque D2 pixels outside the original masks remain byte-identical (0 changed). Visual comparisons show the branch cuts resolved. `mg_stun` unchanged.
- Verified incoming stomp SHA-256 `25ecc8d1366f4af16257ce31a642e044126625adb05c890cef78a1771fceaa84`; origin ChatGPT hosted generation; model revision/seed/license unknown. Isolated normalization: uniform 291×175 fit, placement (99,95), baseline row 269, binary alpha; no reserved/saturated red. Forehoof contact meets the packet window; no mechanical failures. Visual verdict **REPAINT**: weak shoulder compression, rear-foot spans `[35,59]`, `[95,119]` versus Rear V2 `[132,152]`, `[177,197]`, centroid 161.6 versus D2 stomp 190.0, silhouette 291 px versus D2 245 px.
- Assembled all 16 keys using existing C2 frames and latest candidates; contact sheet and all three requested animation previews are in `incoming/evidence/cycle2-review/previews/`. Full validator: 16/16 keys, 0 mechanical failures, **BLOCKED** on human provenance confirmation. Focused tests: 9/9 PASS. Rear V2 remains experimental reference only; 4 px first ribbon remains above the ≤3 px target. No official assets or gameplay modified; no promotion.
