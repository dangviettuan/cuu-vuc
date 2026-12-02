# Thanh Mộc art handoff — Batch A

**Approved direction, mechanically validated prototypes; NOT production sign-off.** Issue #12. Hero prototype commit `8acbb9df9029bc9b97a195effdc752041c378a6d`; original art review `e8a88144a31841620d638344038f42005cb82f61`.

## Artifact transfer
Hero v0.1 PNG/JSON are already in this branch under `docs/06-art/review/prototypes/hero-v0.1/`. The new binary pack was built and validated locally; **not uploaded to GitHub** (connector cannot transfer local ZIP directly). Owner must attach it to issue #12 or provide it to Claude. This document is not the binary asset pack.

- `cuuvuc-art-handoff-batch-a.zip` (65 files, 15,322,803 bytes)
- SHA-256: `9cea709718fa95619604ccfc51ca189bfd846b95c766c4324de3449f20d32945`
- README, sources, Python builders, requirements, validation JSON, checksums and overview.

## Inventory
| Folder | Deliverable | Status |
|---|---|---|
| hero | 12 poses, 256×192 atlas, 64×64 cells, 48px idle height | Candidate |
| diep | 12 poses, 384×240 atlas, 96×80 cells | Candidate; estimated 51px body |
| boss | Mộc Giác static idle, 256×224 canvas, 192px opaque height | Blocking only |
| tiles | 4 terrain cells 16×16, 10 prop cells 64×64 | Trial kit |
| vfx | 5 slash and 6 impact frames, 32×32 cells | Trial |
| environment | 5 experimental 960×270 depth masks, preview, manifest | Derived from flat art |
| ui | Dialogue/HUD reference | Concept only |

Mechanical checks passed for 50 entries, frame bounds, nonempty frames, atlas sizes, binary alpha, impact bounds and layer edge equality. No live Phaser test; individual palettes are not yet validated against the shared palette.

## Claude handoff
1. Read current main, Art Bible, concept picks, ADR-0011, game/art/README.md, game/src/art.ts, clips.ts, Boot/Stage and manifest. Canonical rules override labels in generated mockups.
2. Work on isolated feature branch, dev-only preview/namespace first. Preserve collision, timings, balance, fallback and authored atlas loader. Do not deploy or merge main.
3. Hero generator uses 72×76, x36/y72; candidate uses 64×64, y56. Normalize registration. For preview only map existing idle/run/attack/jump/dodge/hurt keys to appropriate candidates. Complete genuine idle/blink, run, combo, air, parry, charge, death/heal and class variants before production; retain original knife/twin/staff/crossbow art meanwhile. Diệp needs true walk/thrust/sweep/recovery/story poses. Mộc Giác needs bespoke full animation and attack/phase tells; static sprite is not a boss set.
4. Canonical 480×270, tile 16, Hero 48px, Diệp 51px plus ~56px spear, Mộc Giác size L 4–8× hero. Hero knee-length grey-green coat, satchel, hair tail, red thread on LEFT wrist; Diệp upright, short black hair, green-grey coat, wooden charm. Fix costume, hair and ribbon departures. Colored 1px outlines, no black; 24-color shared character palette, 32-color realm master, #C8323C reserved. No new mechanics or HUD elements from AI mockups.
5. Preview experimental parallax using .12/.2/.4/.7/1.15, shafts alpha .3, y214 ground. Masks were inpainted and mirrored, edge equality does not prove visually seamless scrolling. Replace with independently authored layers; proper seamless tiles and prop scale variants. Do not replace official environment yet.
6. Visual QA native/integer scales, day/night/deep forest, silhouette/contrast, registration, feet, weapon lengths, palettes, tells and VFX. Run documented smoke/classes/shell/Chapter I suites all classes, Canvas and fallback. Capture actual boss footage and before/after screenshots. PR with exact commit, actual tests and per-asset acceptance; no auto-merge.

## Remaining artwork
Canonical character cleanup/full animations; Mộc Giác complete set and phase tells; independently authored layers; seamless terrain; final props, NPCs, other bosses/classes, HUD and VFX. The package supports isolated integration trials, not shipping unchanged.
