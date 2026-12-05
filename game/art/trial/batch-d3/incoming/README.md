# D3 Cycle 2 — artist handoff (2026-12-05)
Base: 81f6ca5. All files are experimental and must stay isolated from official C2 frames.
- inputs/mg_rear_candidate_v2.png: revised rear with two muted brown attached cloth strips. Do not overwrite earlier candidate.
- inputs/mg_charge_candidate.png: compact gallop draft, one forehoof down. Validate all packet geometry; do not stretch or procedurally redraw.
- masks/*.mask.png: hand-authored polygon drafts in original pack orientation, 400x270 RGBA; alpha 255 editable, alpha 0 preserve. Review mask-review.png and refine manually if necessary before compositing. Preserve all original D2 pixels outside mask. These are masks, not authored antler replacements.
- candidate-provenance.json: actual known origin; unavailable seed/model revision left null. Do not fabricate details or waive provenance.
- mask_manifest.json: polygons, source and mask SHA256.
- No stomp yet. Await reviewed rear continuity; approved rear needed for stomp.
- Import to an isolated incoming directory, retain existing source files, run existing D3 helpers and validate_c2.py. Review render on game background and report mechanics vs visual/provenance separately.
