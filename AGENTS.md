# Cửu Vực — Codex lead / local worker protocol

## Project constraints
- Read README.md, docs/PROJECT_STATUS.md, relevant docs/decisions/ ADRs and the relevant chapter, combat or art spec before changing behavior. Check the current branch and recent commits; do not assume main includes the latest approved work.
- Preserve the offline single-player, authored 2D action RPG direction, Phaser 4 / TypeScript / Vite stack and existing save/input contracts. Never introduce roguelike or open-world mechanics.
- Preserve approved art direction, palettes, sprite silhouettes and atlas conventions. Do not replace approved assets or redesign canon without explicit owner approval. Placeholder generation is not an acceptable art-quality substitute.
- Do not commit, push, merge, change branch, or publish unless the owner or supervising lead explicitly authorizes that action.

## Roles
- Cloud Codex is lead: inspect, plan, assign small independent tasks, review every diff, run checks, resolve integration and report.
- A local worker is a bounded implementation assistant, not a lead. If the task begins with LOCAL WORKER MODE, do the assigned work only; do not delegate, launch other agents, change providers, or broaden scope.
- Prefer local worker for bounded TypeScript changes, regression reproductions, tests/playtest harness additions, data migration scripts, and small documentation corrections. Lead owns architecture, multi-system combat/save changes, narrative canon, art acceptance, and final review.
- Run at most one local worker at a time on the 32 GB Intel Arc laptop. Never silently fall back to a cloud model for a local worker.
- For Issue #12 art production, integration or review, use the project skill at `.agents/skills/cuu-vuc-art-pipeline/SKILL.md`; its Codex role and evidence gates supersede the Claude-specific orchestration assumptions while preserving approved art standards.

## Delegation
Use a clean dedicated task branch or isolated Git worktree; never delegate into an uncommitted owner workspace. Check dependencies and baseline first. Follow docs/LOCAL_AGENT_WORKFLOW.md. In a local WSL CLI session use:
```bash
bash tools/local-worker.sh gpt-oss:20b "Goal: ...; Allowed files: ...; Acceptance checks: ...; Off-limits: ..."
```
Try mimo-v2.6 or qwen3-coder:30b for suitable tasks only after a successful smoke test. If unavailable or incompatible, report the failure; do not claim worker execution. Never use a remote/cloud tag.

Each assignment has goal, allowed file paths, invariants, acceptance criteria, exact checks and stopping conditions. Give the worker sufficient repository pointers; avoid oversized prompts. Review `git status --short` and `git diff` after it returns even if it errors or times out. Reject unrelated changes. Retry once with specific feedback, then escalate to lead. Do not auto-merge worker output.

## Quality gate
- For code changes, run `cd game && npm run typecheck && npm run build` (unless dependencies are missing: report the blocker).
- Where appropriate run relevant existing playtest scripts after inspecting their usage and requirements; use baseline and compare output. Do not report unrun tests as passed.
- For combat changes, consider all four class kits, tells, hit windows, guard/parry/dodge semantics, save flags and regressions.
- For visual changes, inspect actual rendered captures/animations, readability and consistency against approved references. A build is not visual acceptance.
- Prefer small, reviewable diffs. Never overwrite user work. Preserve failed artifacts for the lead to inspect.

## Hosted quota budget
- Default lead: an economical hosted model, standard speed and low/medium reasoning. Use Sol High only for a specific difficult decision or final risk review. Never spawn hosted subagents for routine work.
- One task per lead cycle. Read the ledger's relevant row and changed paths, not the entire history or every art packet. Ask the local worker to inventory details and return concise evidence.
- Keep worker logs on disk; consume the short runner report, then `git diff --stat`, targeted diff hunks, and targeted test summaries. Read the full log only for a concrete failure. Preserve independent verification and do not accept unaudited changes.
- Record a concise checkpoint and stop or start a fresh scoped session between milestones; do not run open-ended autonomous loops when quota is low. Escalate to a stronger hosted model only for unresolved complexity.
