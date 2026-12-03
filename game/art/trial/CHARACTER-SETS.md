# Complete character sets (Hero, Diệp): what a producer delivers

A complete authored Hero or Diệp set is tried in the real game behind a flag, **all of it or none of it**:

```
?art=reset-c&hero=<id>      ?art=reset-c&diep=<id>      (both together is fine)
```

The ids are whitelisted in `src/core/artTrial.ts` (`HERO_SETS`, `DIEP_SETS`), each naming one folder
`public/art/trial/<folder>/`. `c1` is reserved for the first delivery (`hero-c1/`, `diep-c1/`) and ships with no files:
until they exist the flag loads nothing, the generated character stays and the console says why. A new id is one line
in that registry. Any other value (`hero=bogus`, `hero=`, `hero=C1`), or the flag without `art=reset-c`, is no set and
fetches nothing. The loader is `src/core/characterSets.ts`. Candidate art only: nothing here changes the default game.

## The folder

```
public/art/trial/hero-c1/
  trial.json            the manifest below
  <atlas>.png           RGBA, binary alpha
  <atlas>.json          Phaser "hash" atlas JSON (frames keyed by frame name), one or more atlases
```

## `trial.json`

```jsonc
{
  "kind": "hero",                       // "hero" or "diep"; must match the flag
  "id": "hero-c1",
  "status": "candidate only; not production",
  "atlases": ["hero-c1"],               // <atlas>.png + <atlas>.json in this folder
  "weapons": ["sword"],                 // hero only: the weapons (classes) the frames were drawn for
  "cell": [96, 96],                     // optional: every frame's size (default: the generated cell)
  "anchor": [48, 90],                   // optional: the foot point in that cell: [feet centre x, sole row]
  "frames": {                           // hero: one map per declared weapon; Diệp: the key map directly
    "sword": {
      "p_idle0": { "atlas": "hero-c1", "frame": "sword/p_idle0", "thread": [33, 47, 2, 2] },
      "p_idle1": { "atlas": "hero-c1", "frame": "sword/p_idle1" }
      // … every required key for the sword, and no other
    }
  },
  "mirror": false,                      // boolean only; true: drawn facing left, each frame is mirrored once at load (lossless)
  "repeats": { "p_idle5": "p_idle0" },  // optional: keys deliberately the same pixels as another key
  "provenance": {                       // required by the validator
    "source": "…", "tool": "…", "model/settings/seed": "…", "references": ["path @ sha256"],
    "author": "…", "date": "…", "rights": "…", "transformations": ["…"]
  }
}
```

A Diệp manifest has `"kind": "diep"`, no `weapons`, and `"frames": { "d_idle0": { … }, … }`.

### Required keys

**Exactly the keys the game shows for that character**, so a set never leaves a clip half authored and never mixes
with generated frames:

- **Hero: per weapon.** Every one of the 69 `p_*` keys is drawn differently for each weapon (the weapon is in hand or
  stowed in every pose), so a hero set covers, **for each weapon it declares**, every key of the clips that weapon's
  kit plays (`heroClipsFor` in `src/core/characterSets.ts`, matching the W0-2 contract inventory
  `docs/06-art/production/contracts/hero.json`):

  | weapon | kit | keys |
  |---|---|---|
  | `knife` | Prologue | 65 |
  | `sword` | Kiếm Khách | 65 |
  | `twin` | Ảnh Vệ | 65 |
  | `staff` | Ngự Linh | 66 (+ `p_plant`) |
  | `crossbow` | Cơ Sư | 47 (no light, air or guard sets; + `p_aim`, `p_recoil`, `p_kneel`) |

  A key the weapon's kit never shows (for instance `p_aim` in a sword set) is refused as extra. Weapons the set does
  not declare keep their generated frames (or `&chars=b`'s), so one class can be authored at a time.
- **Diệp:** all 18 `d_*` keys of `diepPoses` in `src/artDiep.ts`.

The running build lists them: `window.__cuuVucCharacterSets.required("hero", "sword")`, `required("diep")`; and the
per-key contract (generated cell and anchor, each key's lowest opaque row) with
`window.__cuuVucCharacterSets.contract("hero", "sword")`.

### Cell and anchor

| | generated cell | generated anchor (feet centre x, sole row) | from |
|---|---|---|---|
| Hero | 72×76 | (36, 72) | body 10×44 at (31, 28), origin (0.5, 1) |
| Diệp | 96×80 | (48, 76) | body 10×46 at (43, 30), origin (0.5, 1) |

The 72×76 hero cell already clips the generated sword and staff at x 71, so a set may use a **larger cell** (wider and
taller, up to 256 px). It declares `cell` and `anchor`; all its frames have that size. The game places each frame so
its anchor lands exactly on the generated anchor: the texture keeps the generated cell as its logical size and its
pixels overhang it (a texture-frame offset). The sprite's size, origin and physics body do not change, nor do hit
boxes, camera or timing: presentation only. `anchor` x is the pixel edge the feet are centred on (36 in a 72 px cell is
between columns 35 and 36); with `mirror: true` give the anchor as drawn (before the flip).

### What the game does with it

- **Load:** all frames, or none. A missing, extra or not-shown key, an undeclared or unknown weapon, a frame missing
  from its atlas, a frame rect outside its atlas image (or a trim outside its cell), a fully transparent frame, a
  rotated frame, a frame not the declared cell size, an anchor outside the cell, a `mirror` that is not a boolean, a
  missing or unreadable atlas or manifest (including a host answering the missing `trial.json` with an HTML page): none
  of the set is used, the generated character stays, and one console warning names the problem; no page error. The
  hero's and Diệp's sets are independent.
- **Hero** frames replace the generated ones for the declared weapons, through `trialFrame()` in `registerHero`, so a
  class change swaps them in and out like generated frames. **Diệp** frames are added before the generators.
- The `_ol` outlines are built from the installed frames, with the same placement (Boot, and the Stage after a class
  change).
- A complete set wins over `&chars=b` for its character (and the hero's declared weapons).
- A set is refused if official authored art (`public/art/manifest.json`) already holds one of its keys.
- Trimmed atlas frames are restored to their full cell (`spriteSourceSize` / `sourceSize`); rotated frames are refused.

## Validate before handing over

```
cd game && npm run build && npx vite preview --port 4173 &
GAME_URL=http://localhost:4173/ node art/trial/validate-atlas.cjs path/to/hero-c1/trial.json
```

Against the running build's required keys, per key (and weapon), with a table and exit code 1 on any failure:

| check | rule |
|---|---|
| present | every required key exactly once (duplicate JSON keys count), no key the game does not show, no unused atlas frame |
| size | the cell (`sourceSize`) equals the declared `cell` (default the generated one); the anchor lies in the cell; the frame rect lies inside its atlas image and its trim inside the cell |
| alpha | binary: every pixel 0 or 255; no empty cell |
| feet | the lowest opaque row minus the sole row (`anchor` y) equals the generated frame's lowest opaque row minus its sole row (72 / 76): `+1` when standing on the outline row, negative for a lifted foot |
| feetX | **grounded keys only**: the feet centre (the middle of the opaque extent on the sole row and the row below it) within **±3 px** of the anchor x, as shown (after any mirror). A key is grounded when the game shows it standing on both feet: it is not in an airborne or falling clip (`rise`, `apex`, `fall`, `air`; `p_death2`, `p_death3`), and the generated frame's feet centre is within 2 px of the anchor. With the sword that is 44 of 65 keys (idle, blink, stop, skid, land, the attack stances and recoveries, guard, parry, charge, heal, …); run strides, take-off, dodge and staggers touch the ground with one foot and are not checked (the table prints `-`). Diệp: all but `d_hurt`. The build's contract (`contract(...).keys[].grounded`) is the list |
| red | no `#C8323C` except inside the frame's declared `thread` rectangles (`[x, y, w, h]` or a list; hero only: the left-wrist thread) |
| unique | no two keys of one weapon with identical pixels, unless declared in `repeats` |
| manifest | `kind`, `id`, `status`, `provenance` present; `weapons` valid (hero only); `cell`, `anchor` well formed; `mirror` a boolean |

Mirrored sets are checked as shown in the game (after the flip); `thread` rectangles are in those coordinates too.
Passing is mechanical only: the art still goes through review (`cuuvuc-art-review`).

## Tests

`node art/trial/trial-checks.cjs` (section 10) exercises the loader and the validator with **test fixtures: flat
coloured blocks**, served through Playwright routes or written to a temp directory, never into `public/` and never
art. It also checks the per-weapon key counts against the contract inventory when that file is present, the
generated anchor against the hero's body, and that a larger cell lands on the anchor on screen with the body unchanged.
