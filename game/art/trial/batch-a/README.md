# Cửu Vực — Thanh Mộc art handoff, prototype batch A

**Status: art direction approved; mechanical prototypes delivered; not production sign-off.**
Base review: issue #12, commit `e8a88144a31841620d638344038f42005cb82f61`. Hero review commit `8acbb9df9029bc9b97a195effdc752041c378a6d` (branch `art/hero-prototype-v0.1`). No changes to main or runtime made by this pack.

## Inventory

| Folder | Deliverable | Status |
|---|---|---|
| hero | 12 x 64×64 cells, 256×192 PNG/JSON, source, reproducible bake, individual frames | candidate; idle height 48; incomplete animation contract |
| diep | 12 x 96×80 cells, 384×240 PNG/JSON, 23 opaque colors | candidate; common scale from estimated 51px body, spear extends above body; 60px full idle bounds; spear length/character detail unverified |
| boss | Mộc Giác single idle candidate, 256×224, 192px opaque height; pose-reference.png | blocking only; 4× hero at lowest L scale; low-res concept crop, no real boss animation |
| tiles | 4 terrain sample cells at 16×16; 10 transparent 64×64 prop cells | concept-derived kit, not a seamless tile set or collision-ready map |
| vfx | 5 slash and 6 impact frames in 32×32 cells | trial effects; impact opaque bounds ≤16px; timing/tell visibility pending |
| environment | flat composition reference plus five independent experimental 960×270 PNG depth masks, manifest and composite preview | trial, not authored clean layers; rough masking/inpaint, mirrored repeat and depth artifacts |
| ui | cropped dialogue/HUD concept reference | reference only; no production UI assets or new mechanics |
| reference / sources | approved screenshot directions, provisional palettes, input sheets | reference/source material only; AI board labels and checked boxes are not verified requirements or completion evidence |

`overview.png` shows selected exports, not a live gameplay capture. `build.py` rebuilds Diệp, boss, props, terrain, VFX and trial layers. Hero has its original builder in `hero/`. Install Pillow, NumPy, SciPy and opencv-python-headless; run `python build.py` from this folder and `python hero/build.py hero/source.png` to rebuild hero. `checksums.sha256` records the packaged snapshot. Some colors are provisional additions/shades; the individual character palettes are not yet a validated shared 24-color palette. Do not infer exact Art Bible compliance from palette counts. No live Phaser test has been performed.

## Canonical constraints (repository wins over generated boards)

- 480×270 logical view, 16×16 tiles, 60 game FPS. Character idle 8 fps, other animation nominally 12 fps, VFX up to 24 fps; preserve existing clip timing for combat.
- Hero 48px standing, knee-length grey-green coat, hair tail, satchel, red thread **on left wrist**. The generated ribbon placement and costume are incorrect in places; repair before shipping. Diệp 51px standing, taller/upright, short black hair, green-grey warden coat, wooden charm, ~56px spear. Some poses have inconsistent hair, proportions, spear length and placement. Do not adopt the red dress in concept boards.
- Mộc Giác size L = 4–8× hero; 192px is a trial at the bottom of this range, not a locked runtime scale. Maintain existing collision/attack contract until intentional separate design review. Preserve ancient guardian silhouette, root-like limbs and antlers, avoid generic decorative deer.
- Character/enemy colored 1px outlines, no pure black; background no outlines. One key light, at most two accents; green Mạch accent. Realm master palette 32 colors, shared character palette 24. Reserved `#C8323C` must appear only where the Art Bible permits; not on Diệp, environments, enemies, UI. Verify exact placement, not only hue count.
- No new pet, XP, mana, minimap, inventory, skill mechanics or quest UI inferred from concept screenshots. Preserve current mechanics and minimal HUD.

## Claude handoff — tasks and acceptance gate

1. Read `docs/06-art/art-bible-v0.1.md`, `docs/06-art/concept-v0.1/picks.md`, ADR-0011, `game/art/README.md`, current `game/src/art.ts`, `game/src/clips.ts`, Boot/Stage and asset manifest. Inspect current main, not only the review snapshot. Create an isolated feature branch, no deploy/merge without owner approval.
2. Import the candidate atlases under a review namespace or dev-only test scene first, not global texture keys. The hero generator uses 72×76 frames, x=36 and y=72 baseline; this pack uses 64×64 and y=56. Diệp uses 96×80 with feet registration near y=72. Normalize pivots/canvas and separate weapon reach from body registration. Preserve current collision geometry and outlines. Existing authored-art loader and fallback are the integration point; avoid permanent per-class global key overrides (`rebuildHero` redraws generated frames only). Inspect ADR-0011 before changes.
3. For a preview only, `p_idle0` -> `idle`, `p_run0..7` -> four candidate run poses (not a complete eight-frame cycle), `p_aW1` -> `attack_windup`, `p_aS` -> `attack_strike`, `p_aR` -> `attack_recovery`, `p_apex` -> `jump`, `p_d0` -> `dodge`, `p_hurt0` -> `hurt`. **Do not use these approximations as production mapping**. Draw missing idle/blink, full run/stop, takeoff/rise/fall/land, combo A/B/overhead, air slash, charge, guard/parry, dodge, hurt/death/heal and class-specific variants before opting in. Keep original assets for knife, twin, staff and crossbow until approved. Missing or visually mismatched frames remain on existing art. Do not repeat one frame just to satisfy a count. Diệp requires genuine walk, spear anticipation/thrust/sweep/recovery, down/recovery and story poses matching current keys. Mộc Giác requires real idle/walk/telegraph/active/recovery/phase/death and attack shape QA; current idle_candidate is not a full boss.
4. Implement optional parallax preview using existing rates (far .12, shafts .2 with .3 runtime alpha, mid .4, near .7, front 1.15), 960×270 layers, y=214 ground. The candidate masks only equal first and last columns by mirror; visual seam/pattern and occlusion need inspection while scrolling. Replace with independently authored layers if artifacts remain. Do not replace official backdrops yet. Use sample props as scale references, rebuild proper tile variants and edge adjacency, keep map collision separate.
5. Visual QA: captures at native resolution and integer scale; day/night/deep forest; silhouette and contrast, colored outlines, pixel registration, feet contact, weapon scale, reserved red location, class gear, animation cadence and telegraph separation. Validate HUD against existing requirements. Test in representative Chapter I gameplay; report issues rather than silently changing balance. Run the project's documented CI smoke, classes, shell and Chapter I suites (all four classes); verify Canvas renderer. Test fallback and ensure no errors. Capture the same scenes as issue #12 plus actual boss-active footage and before/after screenshots. Only promote individually approved assets to runtime manifest.
6. Report with a PR (no auto-merge), exact commit, actual tests and screenshots, per-asset acceptance/failures. Mechanical PNG checks are not gameplay evidence. Any missing art is an explicit backlog item, not an engineering task assumed done.

## Remaining art work before production acceptance

- Hero & Diệp canonical redesign fixes, genuinely distinct and complete animation sets, hand pixel cleanup and palette/outline compliance.
- Mộc Giác full bespoke sprite/animation set, Linh Suy/phase tells, attack/contact review.
- Independently drawn parallax artwork; true seamless terrain and platforms; production prop scale/variation; NPCs, other bosses and class variants.
- Approved minimal HUD/UI elements and final VFX; in-game art/engineering QA.

The package is sufficient to start an isolated integration prototype, not sufficient to ship the art vertical slice unchanged. Treat every `candidate` as reviewable and fall back to working greybox where needed.
