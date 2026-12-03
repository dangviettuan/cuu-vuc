# Cửu Vực / Mộc Giác — Batch D2 candidate

Source checkpoint: draft PR #14, `4a68ed771ad7200504ab816c6998be1d1f42e9ff`. This is a trial handoff, not production approval.

## Contents
- `source/`: generated compact master and 4×4 source pose sheet. Master is reference only.
- `frames/`: 16 distinct untrimmed RGBA PNGs, 400×270 each.
- `runtime/`: 1600×1080 Phaser hash atlas + candidate manifest.
- `review/`: right-facing contact sheet with contract-based guide overlays, idle/walk GIF previews (preview timings only), validation JSON.
- `checksums.sha256`: integrity for every other file.

## Art decisions and known limits
The new sheet has shorter, wider flowering and charred antlers, golden shoulder rune, moss, bark, stone, fungi and ribbons. Each pose is separately generated in the sheet, not procedurally redrawn or repeated. The 16 largest connected alpha silhouettes were extracted from the whole image (not arbitrary grid crops), thresholded at 128, scaled uniformly at 0.84 nearest-neighbor and placed on baseline y=269. Source faces left. Registration x values are provisional manually chosen positions. Isolated pixels/particles removed. No runtime physics changes.

All 16 frames are distinct, binary alpha, nonempty, and fit ≤214 px. All except the intentional rearing pose fit ≤205 px. Idle is 191 px, rear 212 px. Sweep front bounds x=348 after flip (one pixel outside the nominal exclusive x=347 boundary); the lowered flowering antlers intersect the 44 px guide. Charge front bounds x=297 after flip (exclusive), aligned with nominal x=297 attack limit; its elongated pose reaches far behind the hurtbox, so torso registration needs review. Stomp is more grounded than rear but impact weight transfer is not yet proven. Antler topology looks closer across idle/walk but exact branch and hoof continuity are NOT certified. The rear hoof may still remain planted across some locomotion frames. GIFs are not gameplay evidence. The new art is full RGB at logical 1× (3× display would upscale it), not an approved Art Bible exception. No Phaser execution or gameplay evidence was produced here.

Environment master 1980×810 remains outstanding: generation repeatedly returned presentation boards, not a clean standalone arena. DO NOT use those boards, crop them into production art, or fabricate a procedural replacement. Retain existing Reset C wide framing candidate for this trial. Hero/Diệp and props/HUD remain out of scope until boss review.

## Claude integration task
1. Verify SHA-256 (`sha256sum -c checksums.sha256`). Copy runtime files unchanged into a new `game/public/art/trial/batch-d2/` folder and retain Batch D as comparison. Treat manifest as proposed; adapt schema metadata only if needed. Add `boss=d2` opt-in alongside `boss=d`, default mode unchanged; gate behind recognized Reset C trial. Use atomic all-16 install or v0.9 fallback, mirror each frame once exactly as D. Keep original collision, hurtbox (150×100 at x107 y170), attack hitboxes, timings, balance, camera and stage geometry unchanged.
2. Verify all 16 textures exactly equal the flipped atlas cells; missing atlas or any single frame must fall back atomically. No D2 assets in default production manifest. Verify save isolation and unknown flags; compare default 739 textures with main and D2 trial against expected exact differences.
3. Capture per-state real engine hitbox overlays, stills at 1×/3× and idle/walk/combat clips at both camera extremes. Check crown/HUD clearance, body registration, attack anticipation, grounded hoof contact, branch flicker, sweep/charge hit correspondence and stomp weight. Flag exact failures rather than editing gameplay or fabricating new artwork.
4. Run final head CI default and D2, including Canvas/WebGL, storage, missing atlas, texture diff, typecheck/build; record commit and actual logs. Report visual pass/fail per key and compare D vs D2. Leave PR draft; no automatic merge.

Suggested trial URL after implementation: `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d2&arena=wide`. This URL is proposed, not yet working.
