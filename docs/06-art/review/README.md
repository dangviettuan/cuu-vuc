# Art review: the current art (2026-12-03)

A snapshot of all the art in the game as of `main` after #9, #10 and #11, for review. Regenerate it with:

```
cd game && npm run build && npx vite preview --port 4173 &
node art/draft/thanhmoc.mjs && node art/bake.cjs
GAME_URL=http://localhost:4173/ node art/export.cjs
```

## What is here

| Folder | What | How it was made |
|---|---|---|
| `scenes/` | The running game at 1440×900: the title, the prologue (morning, afternoon, night), the Mộc Thành village, the deep forest and the three Chapter I bosses | Screenshots of the build |
| `backdrop/` | The Thanh Mộc forest. `preview_draft.png` is the vector draft. `preview_pixel.png` is its pixel bake. The `thanhmoc_*.png` files are the five parallax layers as the game loads them | **New**: drawn as a vector draft, baked to pixel art (`game/art/README.md`) |
| `sprites/` | Contact sheets of every sprite frame, labelled with its key: `hero`, `people` (Diệp, villagers, NPCs), `foes`, `bosses`, `fx` and `world` (props, tiles, buildings) | **Generated in code** (`game/src/art*.ts`). These are greybox placeholders, never hand-drawn (ADR-0011) |

The sheets show small sprites at ×3, sprites over 100 px at ×2, and sprites over 200 px at ×1.

## What to look at

1. **The forest backdrop** (`backdrop/`, `scenes/`):
   - Does it read as Thanh Mộc, "đáy một cái giếng" (light from an opening far above, roots as architecture)?
   - Is the depth clear?
   - Do the characters stand out against it?
2. **The characters** (`sprites/hero.png`, `people.png`):
   - Silhouettes, proportions and palette against the concept picks (`../concept-v0.1/picks.md`).
   - Which should be redrawn first, and in what style?
3. **Foes and bosses** (`sprites/foes.png`, `bosses.png`): is each one readable at a glance, and are its attack tells visible?
4. **The ground, ledges and village props** (`sprites/world.png`): they have not been redrawn yet and sit next to the new backdrop.

Rules to keep (Art Bible §2–§5):

- the 48 px hero;
- 1 px coloured outlines on characters, and none on backgrounds;
- one key light;
- each realm's palette;
- the **reserved red** (#C8323C) only on the hero's thread and the Father's spool.
