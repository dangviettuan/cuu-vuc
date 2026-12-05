# Production packets: wave 0 (W0-1)

These are the art-director's written contracts for the producers of W1-1 to W1-4. They are briefs, not art and not approval:
- no image was generated;
- no runtime file was changed.

| Detail | Value |
|---|---|
| Written | 2026-12-03, against `art/claude-production-pipeline` @ `5461191`. The task named `e061704`; `5461191` changed only the ledger, so the game source is identical |
| Runtime contracts used | `../contracts/` (W0-2) |
| Image backend assumed | Qwen-Image-Edit-2511 via `mflux-generate-qwen-edit` (mflux 0.24.0, `--quantize 4`). Flags were taken from the installed CLI's `--help`; the model itself was not run |

| File | For | Contents |
|---|---|---|
| [`style-card.md`](style-card.md) **SC-1** | everyone | Reference list with SHA-256; light, outline, reserved-red, palette and value rules; scale chart; prohibited changes; the open full-RGB/3× decision (options A, B and C, not decided); Qwen recipe template (slot order, canvas sizes, instruction blocks, negative prompt, post-processing, provenance JSON) |
| [`d3-mocgiac.md`](d3-mocgiac.md) **D3-MG r1** | W1-1 | Fixed contract in pack and texture coordinates for both facings; identity and antler topology; work order (antler key, then 12 antler-only keep-frames, then 4 repaints); per-key numeric targets for `mg_rear`, `mg_stomp`, `mg_charge`, `mg_bleed`; reproducible metric definitions; set acceptance |
| [`hero.md`](hero.md) **HERO r1** | W1-2 | Identity lock; cell and hit geometry per kit; weapon variants (in hand and stowed) per kit; all clip families with keys and ms; contrast plan; known defects; recipe specifics |
| [`diep.md`](diep.md) **DIEP r1** | W1-3 | Identity lock (short hair, charm, 56 px spear); ally and spar hit geometry; 18 keys by clip; contrast; defects; recipe |
| [`e1-approach.md`](e1-approach.md) **E1-APP r1** | W1-4 | World x 0–300 geometry; the seam spec against E1-RT column 0 (measured colours); content brief; the ≥1980×810 master; layering; recipe; acceptance |

## Genuine canon conflicts (owner)

**C-1. The "approved direction" concept contradicts locked character canon.** `docs/06-art/review/reset-c/reference/approved-direction.png` shows:
- the hero with a **red head ribbon and a red waist sash** (Art Bible §3, PB L1: red only as the left-wrist thread);
- Diệp with a **bun and a different costume** (DB N7, pick A: short hair, warden coat);
- Mộc Giác with **two leafy antlers and green eyes** (prose and M-MG: one living and one charred antler; amber eyes).

*Applied:* canon governs characters; RC-DIR is used only for rendering, light and world. Please confirm that the approval of that image covered only those.

**C-2. The Batch B Diệp hair** (bun or top-knot) **against N7's short hair.** This was already open in the Reset C report. *Applied:* short hair.

**C-3. The `mg_bleed` cue's colour.**
- Canon: "Những đường gân đen vỡ ra. Nhựa đen phun thành sương." Black veins burst and black sap sprays as mist (Ch. I §8; prose; Art Bible §4).
- Batch D's strong cue was red ember cracks, which its pack called an exception candidate.
- *Applied:* black sap and open dark veins, with amber (not red) heat inside, at D's strength.
- If the owner wants red-hot cracks, that needs the hue ruling below.

## Unapproved exceptions the packets rely on (owner decides; nothing here approves them)

- **E-1. Full RGB, and 3× density for plates** (and possibly actors). SC-1 §8 sets out options A, B and C with their costs. Producers keep k× cutouts so no option is foreclosed.
- **E-2. No baked coloured outline on Mộc Giác**, for parity with D2 across all 16 frames. The Art Bible requires one on enemies.
- **E-3. Red in E1 (banners, spider lilies), and whether the reserved-red rule covers hue or only the exact value** (Reset C exception 4). Packets add no new red, except completing the lily blooms cut at the E1 seam.
- **E-4. Reserved red on Ngự Linh's staff charm.** The generated staff draws one `#C8323C` pixel ("charm + thread", `art.ts`). Art Bible §3 allows his thread only. *Briefed:* no red on the staff. The owner may rule that a strand of his thread on the charm counts.

## Engineering constraints that limit the art (lead; code is not changed to fit art)

- **G-1. Mộc Giác's hurtbox is not mirrored by `flipX`** (W0-2, measured). In the usual left-facing fight:
  - the hurtbox covers the head and neck side;
  - the D2 (and D3) sweep and charge art ends about 35 px short of the hit boxes (pack x 17–166 and 67–126).

  D3 meets the brief's right-facing targets and keeps the torso in the both-facing intersection (pack x 143–256). Only a gameplay change can make art and boxes agree in both facings.
- **G-2. The rear crown and the HUD.**
  - The default HUD counters end at cell row 100. No standing or rearing boss pose can clear them.
  - The compact HUD (row 78) is cleared by idle (row 79), but not by a rear at the hard floor of row 65.
  - D3 targets row ≥72. The rest is a HUD decision.
- **G-3. The 72×76 hero cell is narrower than most hit fronts:**
  - sword 77–85, staff 85–93, against the drawable x 70.
  - A ≈40 px staff cannot lie level forward in the cell.

  Art reaches the margin and does not shrink weapons. Widening the cell is a code change.
- **G-4. Per-kit hero frames have no production route.** The manifest has no weapon filter (W0-2 note 1). Until the lead picks a route, per-kit sets go through the weapon-aware trial path.
- **G-5. Runtime outlines.**
  - The hero's `_ol` ring is near-black (8,10,14), where the Art Bible says "never pure black".
  - Diệp's `_ol` is built but never drawn (W0-2 notes 6 and 7).

  The packets keep 1 px margins and paint coloured edges on the frames themselves.
- **G-6. The approved master's antler crown is taller than the ≤205 px cap allows** at the D2 body scale. As in D2, accepted by the handoff, the crown is lower and wider, with M-MG topology. This is not a redesign; recorded for the owner's awareness.

## Unverifiable here (marked, not assumed)

- **U-1.** The D2 report's bright-ember counts (D 658, D2 145) use an unrecorded metric that I could not reproduce. D3 uses M-ember (D2 Δ430, D Δ1105). The report's body-centroid and antler-IoU numbers **were** reproduced exactly: rows 170–269 centroid; top-70-row IoU.
- **U-2.** RGBA output from Qwen-Image-Edit through mflux: the CLI has no such flag, so the packets use a magenta key and a deterministic cutout. The lead's probe should confirm either way.
- **U-3.** Steps and guidance (the packets start at 40 and 4.0, the model card's example values, unconfirmed). Whether 1984×816 and 1200×816 fit in 24 GB at 4-bit. Both are for the lead's probe.
- **U-4.** The v0.9 shrine sprite's anchor, which sets its exact footprint around world x 220 (`e1-approach.md`).
- **U-5.** Kiếm Khách's "off-hand guard" (Combat Bible §3): not in canon art and not briefed.
- **U-6.** E1 and Reset C are trial candidates, not production-approved. The handoff says to preserve them as the direction, and the packets treat them so.
