# W1-4 E1 approach: independent critic review, round 1

- **Reviewer:** Codex lead (independent of the Claude producer and its candidate selection).
- **Date:** 2026-12-05.
- **Candidate:** `game/art/trial/e1-approach/plate/thanh-moc-approach.png`, SHA-256 `bb8e1157…bc9372a`, integrated behind opt-in `&approach=e1a`.
- **Reviewed at:** branch `art/claude-production-pipeline`, HEAD `aa9ec91`.
- **Authority:** `packets/e1-approach.md` (E1-APP r1), SC-1, E1-RT, the committed runtime captures, and the live production build.

## Verdict

**REPAINT. Not promotable.** The flat plate is a useful approach and is mechanically safe behind the trial flag, but it fails the authored-art acceptance gate.

At 1× the new approach removes the old greybox discontinuity and reads as the same forest. The root arch, darker Rừng Sâu edge, value progression into E1, and side-view lane are worth preserving. The runtime seam is not a hard vertical line.

Blocking faults:

1. **P1 — reserved red outside the allowed seam zone.** The plate contains 183 SC-1 red-family pixels more than 20 px left of column 899, in the completed lily/rust cluster at columns 857–879. The packet permits new red only within that 20-px seam zone.
2. **P1 — gameplay-lane registration.** The structural edge is at row 642, but the bright walkable band begins around rows 652–657, about 3–5 logical px below E1. The mismatch is visible under the shrine, herbs and hero feet.
3. **P1 — false collision read.** Large root feet occupy the lane around logical x 0–110 although the approach has no colliders. At the hero start they read as solid obstacles.
4. **P1 — density/style discontinuity.** The approach is visibly softer and less crisply clustered than E1 near the join at 3×, especially in the canopy and root transition.
5. **Acceptance incomplete.** The required ≥1980×810 master and four 900×810 RGBA source layers were not delivered. The 1280×816 generation is a documented packet deviation, not an accepted replacement.

Owner decision X-1 also remains open for full-RGB 3× art and existing E1 red. It does not excuse the candidate-specific faults above.

## Category scores

| Category | Score | Reason |
|---|---:|---|
| Composition / craft | 4 | Strong root-arch composition, readable threshold and convincing light progression |
| Reference / style consistency | 3 | Palette is close, but 3× texture density and edge crispness diverge at the join |
| Material / world logic | 3 | Forest materials work; lane-crossing roots falsely imply collision |
| Silhouette / value readability | 4 | The path and threshold read at 1×, with a calm darker approach |
| Environment spatial continuity | 3 | No hard 1× seam, but the bright lane and local detail frequency do not continue cleanly |
| Gameplay registration | 3 | Plate bounds and runtime placement are correct; lane paint sits low under actors and props |

Promotion requires every applicable score ≥4 and no P0/P1.

## Evidence inspected

- Runtime stills at camera scroll 0, 100, 200 and 300, 1×, both `e1` and `e1a`: `docs/06-art/review/e1-approach/runtime/stills/`.
- Runtime crops with the seam, shrine/herbs and hero feet: `docs/06-art/review/e1-approach/runtime/crops/`.
- Producer sheets: `approach.lane-check.png`, `approach.seam-zoom*.png`, `approach.seam-plot.png`, `approach.cam000.3x.debug-guides.png`, `approach.old-vs-new.cam032.3x.png`, and the 1×/3× pan clips.
- Provenance and measured defects: `game/art/trial/e1-approach/provenance/plate.json`.

Mechanical checks on the same HEAD passed independently:

- `npm run typecheck && npm run build`;
- `GAME_URL=http://127.0.0.1:4173/ node art/trial/trial-checks.cjs`;
- `GAME_URL=http://127.0.0.1:4173/ node art/trial/ci-foe-frames.cjs`;
- texture diff from default to `?art=reset-c&arena=e1&approach=e1a&boss=d3`: 742 textures, exactly 16 changed and 3 added, matching the manifest.

These prove trial isolation and runtime validity; they do not waive the art defects.

## Smallest next pass

Keep the root-arch composition and overall light/value plan. Repaint only the approach side so that:

- no new red-family pixels occur left of column 880;
- the visible bright lane joins E1 at row 642 ±1 and stays level under actors/props;
- roots at x 0–110 read flat/in-ground, not as blocking geometry;
- clustering and edge frequency near x 250–300 match E1 at 3×;
- the packet's master and four hand-masked source layers are delivered with updated provenance.

Do not edit E1, add colliders, stretch/mirror the plate, or promote the current candidate.
