# D3 Cycle 2 keep-frame experimental processing

Date: 2026-12-05. Starting HEAD: `3477363`. Processing used `~/.venvs/cuuvuc-art/bin/python` (Pillow 13.0.0, NumPy 2.5.5).

The four supplied mask hashes match the hand-authored SHA-256 values in the decision. All four incoming raw images match their sidecar SHA-256 values. Each raw RGBA canvas (1526×1030) was uniformly normalized with nearest-neighbor sampling to the 400×270 D2 cell. Registration searched whole-pixel translations from −24 to +24 in x/y and minimized binary alpha XOR **outside** the verified editable mask against the matching D2 pose. The registered image replaced D2 pixels only where mask alpha is 255; all other D2 RGBA bytes were retained. Output alpha was normalized to 0/255 and transparent RGB cleared to zero.

## Per-frame results

| Frame | Mask SHA-256 verified | Translation | Outside-mask alpha IoU | Candidate changed pixels inside / outside mask | Reserved-red pixels | Result |
|---|---|---:|---:|---:|---:|---|
| `mg_low` | `321d00051bb65445ff81feb46e6a04358882b49fdd1a6bf1e53f6a1e08d93eb1` | (−1,+1) | 0.9412 | 5,784 / **0** | 0 | Processed; mechanical pass; visual review pending |
| `mg_bow` | `1961b34793a808fb86bc1eff88f27fb9b043c95ba0e512164a9d36b1a06e956a` | (0,+1) | 0.9287 | 4,633 / **0** | 0 | Processed; mechanical pass; visual review pending |
| `mg_stun` | `36392545ddb99fbf8b4fa4d55170231f6ddb16763a3e27095a999c16e93ac568` | (0,+1) | 0.9733 | 5,467 / **0** | 0 | Processed; mechanical pass; visual review pending |
| `mg_down` | `e0642fb4c72bd95e6b742e168697ee0214a0255b5091a6e773f996f0b680ea2a` | (0,+2) | 0.9355 | 4,895 / **0** | 0 | Processed; mechanical pass; visual review pending |

Each output is 400×270 RGBA, binary alpha, transparent RGB zero, bounds inside the frame, and bottom row 269. The existing `validate_c2.py` reports **zero mechanical failures**, including exact outside-mask preservation for all four. Its overall set status is **BLOCKED** because 12 required C2 keys are absent from this isolated candidate directory and the four source origin/model/license/input provenance records still require human confirmation. The full Cycle 2 set is not being claimed as validated.

Targeted tests: `~/.venvs/cuuvuc-art/bin/python -m unittest discover -s game/art/trial/batch-d3/tests -p test_validate_c2.py -v` — **PASS, 9/9**.

## Individual outputs and evidence

- Frames: `../experimental/mg_low.png`, `mg_bow.png`, `mg_stun.png`, `mg_down.png`.
- Per-frame source/transform/output provenance: matching `../experimental/*.provenance.json`.
- Individual comparisons and mask diffs: `mg_low.comparison.png` etc. and `mg_low.mask-diff.png` etc.
- Aggregate sheets: `all-four-comparison.png`, `all-four-mask-diffs.png`.
- Machine reports: `processing-results.json`, `validation.json`.

These are isolated experimental composites, not approved art. The hosted-generation inputs have no recorded model revision, seed, or license confirmation. The visible antler topology/material requires independent art review against the approved C2 key. No official frame, atlas, runtime, or promotion path changed. Rear V2 and its source/candidate hashes remain untouched.
