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
- **Status:** official weights (~58 GB) downloading (about 5.5 MB/s unauthenticated). The probe generation follows the download.

*Original finding (before the owner's decision):* **Blocker B-1: no image-generation backend.** No authored art (D3 repaints, Hero/Diệp sets, E1 approach transition) can be produced in this session. This is escalated to the owner on issue #12 with options. Until it's resolved, waves continue on design packets, contracts, validation and integration infrastructure, and QA. Nothing procedural stands in for art.

## Tasks

| ID | Task | Owner | Depends on | Branch / SHA | Inputs | Status | Latest review | Evidence | Next / blocker |
|---|---|---|---|---|---|---|---|---|---|
| W0-0 | Image-backend capability gate | lead | — | `6644aab` | env, local tools | active | — | this file, capability gate | download Qwen-Image-Edit-2511, probe one reference-conditioned edit, inspect |
| W0-1 | Shared style card and design packets: D3 repaint briefs per key, Hero and Diệp complete-set briefs, E1 approach-transition brief | `cuuvuc-art-director` (re-run; the first run produced nothing before the session ended) | — | `e061704` | art bible, picks, D2/E1 reports and images, packs | active | — | `docs/06-art/production/packets/` | — |
| W0-2 | Exact runtime contracts: every clip key, frame, cell, anchor and weapon variant for Hero (5 kits), Diệp, Mộc Giác; machine-readable | `cuuvuc-runtime-engineer`, read-only (re-run) | — | `e061704` | `game/src`, ADR-0011 | active | — | `docs/06-art/production/contracts/` | — |
| W0-3 | Atlas contract validator and atomic complete-set trial install for Hero/Diệp (`&hero=`, `&diep=`), with tests | runtime-engineer agent (worktree `agent-ab99fe955760f2500`; resumed with its uncommitted work) | W0-2 (keys from code) | worktree branch | `game/src/core/artTrial.ts`, Boot, art.ts, artDiep.ts | active | — | worktree | QA review after |
| W1-1 | D3 Mộc Giác repaint: `mg_stomp`, `mg_bleed`, `mg_charge`, `mg_rear`, antler asymmetry across all 16 | asset artist | W0-1, **B-1** | — | D2 pack, D master | todo (waits for the backend probe) | — | — | — |
| W1-2 | Hero complete set (all clip keys, sword kit first; then 4 kits) | asset artist | W0-1, W0-2, W0-3, **B-1** | — | approved hero design | todo (waits for the backend probe) | — | — | — |
| W1-3 | Diệp complete set | asset artist | W0-1, W0-2, W0-3, **B-1** | — | approved Diệp design | todo (waits for the backend probe) | — | — | — |
| W1-4 | E1 approach transition, x 0–300 (authored, no stretching or mirroring) | environment artist | W0-1, **B-1** | — | E1 master | todo (waits for the backend probe) | — | — | — |
