# Claude-owned production handoff (2026-12-03)
Source: issue #12, draft PR #13, draft PR #14 at 7728f344f8a74b30e605e73b1b13b80a1760742c. This handoff changes process only. No merge or production art approval.

## Baseline and next work
- E1 world plate x300–980, ground y214, defeat coverage fixed; missing/corrupt fallback; approach seam x300 remains. Keep E1 framing and aesthetic. Author transition/scrolling art, not stretched/duplicated plates.
- Tell-frame lag presentation fix 39eceea is done; retain ci-foe-frames.cjs evidence. Compact HUD trial ends at y22, five kits checked; preferred candidate, not production approved.
- D2: all 16 mg_* poses integrated atomically. Preserve fully visible crown, stable idle antlers, alternating hoof contacts and sweep/charge reach. D3 priority: stomp needs visible weight transfer/impact; bleed phase-2 cue stronger (D2 145 ember pixels vs D 658 is diagnostic not a target); charge body mass 25px behind hurtbox; rear crown target 65 per D2 report (reconcile compact HUD); visibly restore asymmetric living/charred antlers consistently across all frames. Do not edit hitboxes to accommodate art. See docs/06-art/review/batch-d2/README.md.
- Hero and Diệp: complete required clip keys from current code and ADR-0011, fix costume continuity, left-wrist thread, weapon/hitbox registration, silhouette contrast, short hair/charm/spear; all five kits eventually. No incomplete mixed art clips as accepted output.
- Then Nanh Rễ, boar, village and forest tiles/props, Chapter I encounters and transitions, VFX, HUD/icons and remaining kits; prioritize playable end-to-end slice before breadth.
- Baseline E1 report: 57/57 trial checks, no-flag 0/739 textures different, default/trial CI passes with two documented load flakes that pass serial reruns, stills only. Re-run on exact new head; don't inherit results.
- Full RGB/high-resolution rendering is provisional; owner approval required to amend Art Bible. Rejected Batch B procedural environment/boss art is not a style reference. Keep draft PR isolation.
- Existing reference assets and manifests in branch, read report paths and issue comments. If approved masters aren't available in git, record which exact file is missing and request only that file. Verify image backend in first wave.

## Start
Check out art/claude-production-pipeline (or bring its skill/agent commits into latest working branch without resetting user work), start/reload Claude Code so project agents/skills load, invoke /cuuvuc-production-lead. Optional agent teams: enable CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 in the user's environment if supported; ordinary subagents are sufficient and preferred fallback. Do not change permissions automatically. Use configured image tools only. Owner approves final merge and any new visual rule, not every pose.
