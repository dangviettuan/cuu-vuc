# Cửu Vực — Art Reset C: Thanh Mộc locked arena

Visual direction: preserve the approved cinematic pixel-art look. **Supersedes the environment, terrain and procedural boss candidates of Batch B.** Hero and Diệp candidates are retained, not newly approved as complete animation sets.

## What is usable for an isolated trial

- `arena/master.png`: original clean artwork, 1672×941 RGB, no UI or characters.
- `arena/arena-{1,2,3,4}x.png`: ground-aligned static plates at 480×270, 960×540, 1440×810, 1920×1080. Artist crop from original y=0..864, resampled; lane target y=214 in logical coordinates. Verify visible contact line at run time.
- `arena/back-*` and `arena/ground-*`: optional lossless horizontal split at logical y214. This is NOT a depth decomposition or a seamless scrolling background; it is only a render-order aid for the fixed arena. The split reconstructs each plate exactly.
- `arena/manifest.json`: display geometry and scope. `validation.json`: mechanical image checks only.
- `characters/`: unchanged Batch B Hero and Diệp atlas/JSON and idle samples. `character-preview-1x.png` and `character-preview-3x.png` are offline composites, not captured gameplay.
- `reference/`: prior approved direction, new boss design board and extracted low-resolution idle reference. The boss thumbnail composites are explicitly rejected for runtime because of insufficient native detail. Do not include in runtime manifest. The board has noncanonical details; it is visual reference only.

## Claude integration contract

1. First check latest PR #13 / issue #12. Keep existing approved runtime art and feature flag fallbacks. Add an opt-in `art=reset-c` trial scoped to the locked Mộc Giác arena; no global replacement. Do not adopt the procedural Batch B environment/terrain/boss.
2. Use the clean plate as a screen-space visual, at logical 480×270 with origin (0,0), preferably a 3x or 4x source sampled at actual device resolution. Inspect Phaser 4 camera/view scaling and texture sampling so source detail survives. Keep viewport, world-space movement, collision and combat unchanged. This is a proposed environment-only departure from the 32-color limit and low-res-only texture workflow; document it for owner review. Do not quantize the plate or downsample everything to 480×270 without a side-by-side visual decision.
3. Suppress overlapping greybox terrain/backdrop render objects only in that trial arena, not their collision or physics. Check x/y mapping on arena entry and locked camera; if camera moves or level geometry differs, keep the trial in a dedicated art review scene rather than modifying gameplay to match the image. No wrapping/tileSprite repeat, no simulated parallax from cut/mirrored chunks. No extra UI or gameplay features from mockups.
4. Retain current boss in gameplay for functionality until a separately authored coherent boss set is supplied. Do not label any boss thumbnail or procedural rig as final art. For art review, the clean arena can be evaluated without boss. Keep previous authored fallback for missing character frames; do not pretend the animation sets are complete.
5. Capture 1x, 3x and 4x screenshots, including idle and actual fight with existing boss. Compare against the approved visual target. Check ground contact, silhouettes against dark trunks, scaling and frame time. Provide default-mode regression evidence on exact PR head. No merge without owner approval.

## Art acceptance

The primary gate is visual fidelity to the approved concept: organic roots as architecture, a deep well of light, local lanterns, natural vegetation, a legible combat lane. No replacement with primitive vector/polygon art merely to meet mechanical tests. Art Director decides aesthetic tradeoffs; Game Engineer handles integration and flags constraints for review. Technical validation is necessary but not aesthetic approval.

## Remaining work

A clean, full-resolution isolated Mộc Giác sprite and coherent combat animation set, Diệp and Hero animation completion, independent authored parallax plates for scrolling regions, seamless tile kit outside this arena, and final live visual QA. This deliverable deliberately does not claim those are completed.
