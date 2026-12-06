---
name: cuu-vuc-art-pipeline
description: Lead, produce, integrate, or independently review Cửu Vực authored art trials while preserving locked canon, runtime contracts, provenance, and opt-in fallbacks. Use for Issue #12 production work; not for unrelated gameplay or narrative changes.
---

# Cửu Vực art pipeline

Resume from the current branch and `docs/06-art/review/production-ledger.md`; never reconstruct state from conversation memory or redo a completed wave. Follow the repository `AGENTS.md` first. Its authorization limits override older Claude instructions: do not commit, push, merge, change branch, publish, promote trial art, change canon, or alter gameplay without explicit owner approval.

## Load only the relevant contract

Before changing behavior or assets, read:

- `docs/PROJECT_STATUS.md`, `docs/06-art/art-bible-v0.1.md`, `docs/06-art/concept-v0.1/picks.md`, and the applicable ADR;
- the current production-ledger row, packet under `docs/06-art/production/packets/`, runtime contract under `docs/06-art/production/contracts/`, and latest critic report;
- the relevant chapter/character/combat material and actual runtime source for the asset.

For role boundaries and evidence gates, read [references/roles-and-gates.md](references/roles-and-gates.md).

## Lead workflow

1. Audit the exact HEAD and worktree before acting. Reconcile ledger claims with committed paths and record the current SHA.
2. Select the highest-priority unblocked ledger task. Preserve pending owner decisions and continue work that does not depend on them.
3. Delegate only bounded engineering, validation, regression, or documentation work through `tools/local-worker.sh`, one Ollama inference worker at a time, in a clean isolated worktree. The Codex lead retains architecture, canon, visual acceptance, integration, and diff review.
4. Keep art generation to an authorized, licence-compatible reference-conditioned image backend. Probe the installed Windows/WSL capability before relying on a previous macOS backend. A text Ollama model is not an image generator.
5. Keep experimental assets behind existing opt-in trial flags with atomic fallback. Never change combat geometry, timing, save/input behavior, or default art to accommodate a candidate.
6. Independently inspect every delegated diff and every visual candidate. A producer cannot approve its own output; mechanical validity cannot waive P0/P1 visual defects.
7. Run checks proportional to the change. Code changes require `cd game && npm run typecheck && npm run build`; use the relevant existing serial trial/playtest scripts after reading their usage. Visual work also requires actual 1x/3x runtime stills and motion where applicable.
8. Update the durable ledger with exact committed/uncommitted state, evidence paths, checks actually run, verdict, next action, and blockers. Do not record unrun checks as passed.

## Authored-art invariants

- Preserve approved silhouettes, palettes, atlas naming, anchors, facing, frame keys, and the reserved-red rule. Existing generated greybox art is fallback, not a quality target.
- Do not use procedural primitives, traced SVGs, recolours, mirrored plates, duplicated scenery, or code-drawn pixels as production-art substitutes.
- Lock a master and runtime contract before multiplying frames. Use the nearest approved pose and preceding approved frame for reference-conditioned edits; keep raw output, processed output, prompts, model/licence/revision, seeds, input hashes, and a transformation log.
- Use deterministic code only for packing, measurement, validation, and explicitly approved post-processing. It must not invent or redraw art geometry.
- Deliver exact atlas/frame data, provenance, checksums, contact sheets, registration overlays, and runtime evidence. Keep rejected candidates out of production manifests.

## Stop and escalate

Stop the affected stream for missing required reference bytes, unavailable/licence-incompatible image capability, a real canon conflict, an Art Bible or actor-density exception, a gameplay/UI decision, or final promotion/merge/deploy. Record the blocker precisely and continue independent ledger tasks when possible.
