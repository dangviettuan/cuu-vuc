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

**Blocker B-1: no image-generation backend.** No authored art (D3 repaints, Hero/Diệp sets, E1 approach transition) can be produced in this session. This is escalated to the owner on issue #12 with options. Until it's resolved, waves continue on design packets, contracts, validation and integration infrastructure, and QA. Nothing procedural stands in for art.

## Tasks

| ID | Task | Owner | Depends on | Branch / SHA | Inputs | Status | Latest review | Evidence | Next / blocker |
|---|---|---|---|---|---|---|---|---|---|
| W0-0 | Image-backend capability gate | lead | — | `6644aab` | env, local tools | **blocked** (B-1) | — | this file, capability gate | owner chooses a backend (issue #12) |
| W0-1 | Shared style card and design packets: D3 repaint briefs per key, Hero and Diệp complete-set briefs, E1 approach-transition brief | art-director agent | — | `6644aab` | art bible, picks, D2/E1 reports and images, packs | active | — | `docs/06-art/production/packets/` | — |
| W0-2 | Exact runtime contracts: every clip key, frame, cell, anchor and weapon variant for Hero (5 kits), Diệp, Mộc Giác; machine-readable | contract-inventory agent | — | `6644aab` | `game/src`, ADR-0011 | active | — | `docs/06-art/production/contracts/` | — |
| W0-3 | Atlas contract validator and atomic complete-set trial install for Hero/Diệp (`&hero=`, `&diep=`), with tests | runtime-engineer agent (worktree) | W0-2 (keys from code) | worktree branch | `game/src/core/artTrial.ts`, Boot, art.ts, artDiep.ts | active | — | worktree | QA review after |
| W1-1 | D3 Mộc Giác repaint: `mg_stomp`, `mg_bleed`, `mg_charge`, `mg_rear`, antler asymmetry across all 16 | asset artist | W0-1, **B-1** | — | D2 pack, D master | blocked (B-1) | — | — | — |
| W1-2 | Hero complete set (all clip keys, sword kit first; then 4 kits) | asset artist | W0-1, W0-2, W0-3, **B-1** | — | approved hero design | blocked (B-1) | — | — | — |
| W1-3 | Diệp complete set | asset artist | W0-1, W0-2, W0-3, **B-1** | — | approved Diệp design | blocked (B-1) | — | — | — |
| W1-4 | E1 approach transition, x 0–300 (authored, no stretching or mirroring) | environment artist | W0-1, **B-1** | — | E1 master | blocked (B-1) | — | — | — |
