# Roles and acceptance gates

Use one role at a time for a bounded assignment. The Codex lead may perform a role directly, but production and acceptance must remain independent.

## Production roles

- **Art direction:** write or refine the shared style card and per-asset packet from locked canon, approved references, runtime geometry, and actual screenshots. It does not alter runtime or approve output.
- **Asset production:** own only the assigned asset directory. Use the approved reference-conditioned backend; preserve identity, anatomy, scale, pivots, facing, topology, and exact keys. Return actual source/candidate bytes, atlas, provenance, measurements, and review evidence. It does not edit hitboxes/timing or self-approve.
- **Runtime integration:** own the explicitly allowed loader/trial files. Install complete sets atomically behind whitelisted opt-in flags, retain the official fallback, and prove default-mode texture/runtime equivalence. It does not promote candidates or change gameplay.
- **QA:** independently review an exact candidate/head, run the relevant serial checks and real gameplay, distinguish synthetic/debug-assisted captures, retain flaky failures, and report reproducible severity. It does not repair the candidate under review.

Local Ollama workers are suitable for bounded TypeScript, validators, regression reproduction, evidence inventory, and small ledger/document corrections. They are not the art director or final critic, and they never receive secrets or authority to commit, push, merge, publish, change branches, or broaden scope.

## Independent visual gate

Personally inspect original images, 1x/3x runtime composites, overlays, and animation/environment motion. If the required media cannot be viewed, verdict is `BLOCKED`, not `PASS`.

Score each applicable category 0–5 and cite exact evidence:

- composition/craft;
- reference and style consistency;
- anatomy, material, or world logic;
- silhouette/value readability at gameplay scale;
- motion, weight, and contact, or environment spatial continuity;
- gameplay registration and telegraphs.

Promotion requires every applicable category at least 4, no P0/P1, valid provenance, mechanical/runtime acceptance, and owner approval. Numeric averages never override a blocking defect.

Severity:

- **P0:** wrong/missing/corrupt frame, broken runtime or fallback, gameplay regression or misleading hit registration, identity/canon violation, or unresolved provenance/licence.
- **P1:** unstable anatomy/identity, ugly or procedural-looking art, unreadable tell, sliding contact, clipped silhouette, visible environment seam, incoherent density/style, or HUD obstruction.
- **P2:** polish that does not block identity, readability, gameplay, canon, or provenance.

Report `PASS`, `REPAINT`, or `BLOCKED`, with exact keys/regions, evidence paths, reproduction commands, checks and SHA, and the smallest actionable repaint/reframe request.

## Mechanical/runtime gate

- Expected keys occur exactly once; required frames are unique and nonempty; atlas bounds, alpha, trim/source size, anchor, facing, feet and baseline match the current contract.
- Compare tells and first active ticks against the real hurtbox/hitbox overlays in both facings and at both camera ends. Never repair mismatch by changing gameplay during an art task.
- Exercise missing, corrupt, incomplete, and unknown-flag fallback; default mode must remain unchanged.
- Check every relevant kit/renderer and existing save/input isolation when the changed path can affect them.
- For an integrated vertical slice, require at least one real traversal/fight in addition to synthetic forced-state captures.
