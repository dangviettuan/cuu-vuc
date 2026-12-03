# Batch D: Mộc Giác review path

Issue #12, branch `art/reset-c-arena` (draft PR #14). **The Batch D art has not been delivered yet.** This folder holds the review path, ready for it. Until the art pack arrives, `&boss=d` shows the v0.9 boss, and nothing here is a boss candidate.

## How it works

- **Flag.** `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d` puts the candidate in the Reset C arena. `?art=reset-c` on its own is unchanged. Add `&arena=wide` for the arena-wide plate.
- **Review pages.** `?arttrial=reset-c&boss=d` adds two pages:
  - **One state in the arena:** the state on the plate where the fight puts it, facing the hero, with its hurtbox, and its hitbox on an active frame. S cycles the 16 states, V shows the v0.9 frame instead, and `&state=sweep` opens a given state.
  - **Contact sheet:** all 16 states at quarter size, for judging silhouettes.
- **All or nothing.** The candidate is used only if all 16 `mg_*` frames load. If one is missing or the files are absent, the whole v0.9 boss stays, so the game never draws two styles at once. This is tested with a throwaway test atlas, which is never shipped.
- **Unchanged:** physics, timings, hitboxes, balance, camera, the production manifest and `main`. Only the frames' pixels change.

## The frame contract

This is what the art has to be: see `game/public/art/trial/batch-d/trial.json`.

- **Files:** `mocgiac-d.png` and `mocgiac-d.json` (a Phaser atlas, hash or array format) in `game/public/art/trial/batch-d/`. Frame names must be exactly the 16 keys below.
- **Cells:** 400×270. The feet rest on the last row. The boss faces right (the game mirrors it to face the hero).
- **Hurtbox:** stays 150×100 at (107, 170) in the cell. The art should fill it; the box doesn't change.
- **Optional label per frame:** `"kind": "drawn" | "derived" | "placeholder"` in the manifest. It is reported per state.

| Key | State | Used by |
|---|---|---|
| `mg_idle0`, `mg_idle1` | Idle, breathing | idle |
| `mg_walk0`–`mg_walk3` | Walk cycle | walk |
| `mg_low` | Head low, antlers forward | the tell for sweep and charge, and the sweep's recovery |
| `mg_sweep` | Antler sweep | sweep / fury, active. Hitbox from 60 px inside the body front to 90 px past it, 44 px high |
| `mg_charge` | Charge | charge, active. Hitbox from 20 px inside the front to 40 px past it, 70 px high |
| `mg_rear`, `mg_stomp` | Rearing, then the stomp | roots: tell, then active |
| `mg_bleed` | Veins burst | phase 2 bleed |
| `mg_bow` | Head lowered to his chest | phase 3 recognition beat |
| `mg_hurt`, `mg_stun`, `mg_down` | Hit, staggered or parried, collapsed | reactions and defeat |

## Evidence, once the art is here

`node game/art/trial/batch-d/capture-boss.cjs` (with a build served) writes the following into this folder:

- `status.md` / `status.json`: for each state, whether it is the candidate's (with its label) or the v0.9 one, and which moves use it;
- `stills/`: the boss in the arena at 1× and 3×: as the arena locks, at its first telegraph and active frame, and at the first frame of every other state the fight reaches;
- `crops/`: from each 3× still, the antlers, head, torso and rune, and legs;
- `video/`: idle, locomotion and attack clips at 3×, cut from one recorded fight.

The script has been dry-run against the test atlas to check that crops land on the boss and that the clips cut correctly. That output is not evidence and is not committed.

## Acceptance (Batch D handoff), status

| Criterion | Status |
|---|---|
| Mộc Giác matches the approved Thanh Mộc concept | Not started: no art |
| Strong, readable silhouette in gameplay | Not started: no art |
| Antler asymmetry reads at gameplay zoom | Not started: no art |
| No longer clashes badly with the painted arena | Not started: no art |
| Runtime opt-in and non-destructive to `main` | **Pass** (see `docs/06-art/review/reset-c/README.md`, Tests) |
