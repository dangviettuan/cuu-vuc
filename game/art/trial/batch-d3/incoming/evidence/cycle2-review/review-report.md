# D3 Cycle 2 mask and candidate review

Date: 2026-12-06. Starting HEAD: `dbed32`. All outputs remain isolated under `incoming/evidence/cycle2-review/`; no official frame, runtime, atlas, gameplay, or promotion path changed.

## Refined antler masks

The original masks and composites are retained under `before/`. Refined masks and new isolated composites are under `masks/` and `frames/`; each comparison is in `previews/mg_*.mask-refinement.png`.

The original antler masks were expanded only where the registered raw antler candidate contributed opaque pixels, the D2 source pixel was transparent, and the pixel lay within 8 px of the original mask. The added editable pixels were 151 for `mg_low`, 91 for `mg_bow`, and 105 for `mg_down`. Every originally opaque D2 pixel outside the original mask is byte-identical in the new composite (0 changed). The retouched regions remove the visibly flat branch cuts in the side-by-side 1× comparisons. `mg_stun` was not modified because its visual inspection provisionally passed.

## Incoming stomp candidate

Source SHA-256 verified: `25ecc8d1366f4af16257ce31a642e044126625adb05c890cef78a1771fceaa84`. Origin is ChatGPT hosted image generation; revision, seed, and license confirmation are unavailable. The normalization is a uniform crop/resize to 291×175, whole-pixel placement at (99,95), binary alpha, with one 4-connected isolated pixel removed and no saturated-red or reserved-red pixels remaining. No art geometry was drawn.

Mechanical checks pass for the 400×270 cell, binary alpha, transparent RGB, baseline row 269, bounds, reserved red, and forehoof contact: row-269 texture contact `[263,290]` overlaps the required x=270–300 window. The full-set validator reports **0 mechanical failures**.

Visual/measured review is **REPAINT** for this pose:

- The torso reads as a long forward lunge; shoulder compression is weak.
- Hind-foot continuity from Rear V2 is poor. Rear V2 has planted texture spans `[132,152]` and `[177,197]`; the stomp candidate's rear contacts are `[35,59]` and `[95,119]`.
- The right-facing body centroid is 161.6, compared with 190.0 for D2 `mg_stomp`. The candidate's opaque silhouette is also substantially wider (291 px versus 245 px for D2). Uniform resizing cannot correct the pose proportions while preserving the hoof impact and frame scale.

Keep this candidate in the isolated review set for reference; request a repaint that compresses the shoulder and keeps the rear hoof plants near Rear V2. Do not use it as a production stomp.

## Review set and remaining gates

`previews/contact-16.png` contains all 16 keys. The sequence previews are `rear-stomp-idle.gif`, `low-charge-idle.gif`, and `stun-down.gif`, with matching PNG strips. Rear V2 is used only as an experimental continuity reference. Its first ribbon remains 4 px wide against the packet's ≤3 px limit; production ribbon defect remains open. `mg_stun` and `mg_charge` retain their provisional visual pass from the art director.

`validation.json`: all 16 required keys present, no unexpected keys, **0 mechanical failures**, overall **BLOCKED** because every source still needs human confirmation of origin/model/license/input provenance. Targeted D3 validator tests: **9/9 PASS**. Visual approval and provenance review remain open; no candidate is promoted.
