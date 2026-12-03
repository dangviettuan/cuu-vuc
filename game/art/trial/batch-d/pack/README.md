# Cửu Vực — Batch D: Mộc Giác candidate v0.1

Owner-approved master design in `source/mocgiac-master.png`; 16 newly generated poses in `source/mocgiac-pose-sheet.png`. These are genuine separately generated pose candidates, not procedural redraws or duplicated fills. The full set has NOT received visual or in-game approval.

## Integrate
- `runtime/mocgiac-batch-d.png` + `.json`: Phaser/Aseprite-compatible JSON hash atlas, 16 exact mg_* keys from `game/src/data/foes.ts`, 400×270 untrimmed cells (same proposed Batch B cell contract), 1600×1080 texture. Confirm original frame dimensions and origin against runtime before using. Do not alter physics or hitboxes to fit art. Baseline last row y=269; estimated torso-centered x anchor is provisional. If actual contract differs, adjust visual registration only and document it.
- Keep Reset C and v0.9 fallback; separate opt-in boss flag, only switch all 16 keys as a coherent group. No main merge or production manifest modifications. Missing or invalid atlas falls back atomically.
- Review all poses at 1× and 3× inside the existing arena; compare hitbox, body alignment, facing, antler reach, planted feet, head position, walk cadence and phase cues. Do not change timings, balance or camera. Red cracks are intentional art-direction exception candidate, not blanket palette approval.
- Record idle, full walk loop, sweep, charge, rear/stomp, bleed and down. Verify tell/active/recovery readability. If a pose fails, report exact key and return to art owner for repaint; do not generate replacement via code. Do not repeat frames to manufacture additional animation coverage.
- Finish the four PR #14 engineering follow-ups; run default and opt-in regressions, save isolation, missing-art fallback and texture diff; no merge until owner approval.

## Limitations
The generated pose sheet is lower resolution than the master. Extracted using dominant connected alpha silhouette (>100), then binary alpha and a shared 0.85 nearest-neighbor scale; small isolated details may be removed. Torso anchors estimated per pose, not measured against original physics. Different poses may vary in anatomy, antler geometry, highlights and proportions; inspect at gameplay scale. Full RGB candidate, not a canonical palette-compliant sprite. 3× display is upscale of 1× art, not native 3×. No Phaser or live game test performed here. Only 16 existing state keys, not new multi-frame attack animations. The source master is reference, not used as an idle substitute. Mechanical checks in review/validation.json; contact sheet for visual review. The engineering review remains blocking.

Reference: https://github.com/dangviettuan/cuu-vuc/pull/14 and https://github.com/dangviettuan/cuu-vuc/issues/12
