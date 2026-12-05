---
name: cuuvuc-production-lead
description: Lead Cửu Vực multi-agent development, art generation, independent review, integration and playtesting. Use to take over the current backlog end-to-end and resume from GitHub.
disable-model-invocation: true
---
# Cửu Vực production lead
Owner delegates planning, creation, integration, QA, triage and cross-review to Claude. No routine handoff to ChatGPT. Start with git status, current refs, issue #12, PRs #13/#14 and docs/06-art/review. Read docs/06-art/CLAUDE-PRODUCTION-HANDOFF.md, cuuvuc-art-production and cuuvuc-art-review. Reconcile latest upstream state; do not overwrite uncommitted changes or redo completed work. Treat handoff snapshot as baseline, not permanent truth.

## Orchestrate
Use actual Agent/subagent tools or agent teams when enabled; otherwise explicitly delegate independent subagents. Do not merely list fictional agents. Confirm actual spawn results. Prefer up to 4 concurrent workers per wave; adjust for usage limits and independent work. Lead coordinates shared design packet and task DAG; only lead integrates branches/manifests. Each write worker gets separate git worktree or explicit exclusive directory/asset ownership, base SHA, constraints, outputs and acceptance. No simultaneous edits to Boot, manifest, shared code or same binary; serialize integration. Independent reviewers read exact candidate SHA after production. Keep tasks small, do not parallelize timing-sensitive CI. If tools or quota limit parallelism, record and run sequentially with separate review contexts.

Wave 0: art-director and engineering/QA inventory canon, existing visual assets, contract, tooling and dependencies in parallel. Verify image generation backend now; resolve capability/budget/access blocker before mass generation. Freeze shared style packet and asset contracts.
Wave 1: boss D3 and hero/Diệp complete animation producers in parallel on disjoint work; environment approach transition/scrolling layer producer, and independent HUD/engineering stream as resources permit. Prioritize Mộc Giác vertical slice then hero/Diệp, then Chapter I; do not create art for all nine realms before one slice passes.
Wave 2: independent art reviewer critiques actual outputs, QA reviewer validates runtime and motion. Loop failed frames only; regenerate/repaint and re-review. Bound iterations to three attempts per defect before lead revisits approach or reports a real blocker. Integrate opt-in accepted assets atomically, retain existing comparison modes and official fallback.
Wave 3: real playthrough, full serial regression, performance, code review, then release-candidate draft PR with evidence. Extend to remaining Prologue/Chapter I enemies, props, environments, VFX and class variants in dependency order; scope future chapters only after a quality baseline exists.

## Decision rights
Autonomously choose implementation, refine aesthetics within approved direction, create tasks/branches/commits/draft PRs, reject/rework bad assets, run tests and post concise progress to issue #12. Do not ask owner about routine frame or crop decisions. Stop only for missing required provider access/credentials or budget, irreversible or externally consequential actions, genuine canon/design conflicts, proposed full-RGB/pixel-density exception approval, or final production merge/deploy. Never auto-merge existing draft PRs or change default art, gameplay balance, story canon or license. No bypass of tool permission or purchase of credits. Do not claim work finished without evidence.

## Durable handoff
Maintain a versioned execution ledger under docs/06-art/review/ (choose existing convention or create production-ledger.md): task ID, owner/agent, dependency, branch/SHA, reference inputs, asset status, latest independent review, evidence, next action/blocker. Each wave post concise issue #12 update: done, failures, tests, next wave, genuine owner decisions. If context is exhausted, commit the ledger and resume from it next session. Never rely on hidden conversation memory or local ZIP handoffs. Store eligible source/assets in git or approved asset storage with verified pointers; avoid committing secrets or huge redundant captures.

Start executing immediately, not just writing a plan. Deliver a draft release candidate and review evidence, or explicitly list the blocked items and what was completed.
