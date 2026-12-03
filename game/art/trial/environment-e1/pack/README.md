# Cửu Vực — Thanh Mộc environment E1

Candidate for isolated trial in draft PR #14 after Batch D2. Original clean generated panorama, plus 2040×810 RGB runtime export, 680×270 logical preview, geometry manifest and SHA-256 checksums. The export uses proportional resampling then vertical crop, never a nonuniform stretch. Ground alignment is visually estimated, not engine-verified. No boss sprites are included.

## Integration gate
- Verify checksums and preserve the existing D2 and Reset C assets. Use a separately whitelisted environment opt-in (proposed `arena=e1`), only with Reset C. Map the plate to world x=300..980, y=0..270; keep collision, camera, combat, stage bounds and default art unchanged. Do not stretch to fit.
- The painted floor is approximately logical y=214. Verify the real ground line, existing terrain masking, hero/hoof placement, HUD contrast, no double floor, no seam at x=980 after defeat; capture camera extremes and approach transition near x=300. Before x=300 still uses old art; do not claim full-stage coverage.
- Missing/corrupt plate falls back to current Reset C behavior. Run all existing regression suites and exact texture/save isolation checks. D2 stays unchanged; no automatic merge.
- This is a flat composition, not a five-layer parallax asset. Full RGB and density remain provisional art-direction exceptions. No gameplay QA was run here.
