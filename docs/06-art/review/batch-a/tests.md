# Test results: Batch A trial

Run on 2026-12-03 against branch `art/batch-a-trial` (commit `07d9fdb`; the PR head `421d75f` changes only these two files under `docs/`, so `game/` is byte-identical to the tested tree: `git diff --stat 07d9fdb 421d75f -- game/` is empty), production build (`npm run build`, `vite preview`), headless Chromium with SwiftShader as in CI. The same suites as `.github/workflows/ci.yml`, run twice: as the default game, and with `art=trial` on every URL.

| Suite | Default | Trial (`art=trial`) |
|---|---|---|
| Smoke, canon Prologue kit (WebGL) | PASS (130 s) | PASS (129 s) |
| Smoke, Kiếm Khách | PASS (127 s) | PASS (127 s) |
| Smoke, Ảnh Vệ | PASS (127 s) | PASS (128 s) |
| Smoke, Canvas renderer | PASS (121 s) | PASS (121 s) |
| Smoke, Canvas renderer + Kiếm Khách | n/a (trial only) | PASS (120 s) |
| Chapter I end to end, Kiếm Khách (Sẻ handed over) | PASS (71 s) | PASS (71 s) |
| Chapter I, Ảnh Vệ (Sẻ let go) | PASS (72 s) | PASS (72 s) |
| Chapter I, Ngự Linh (Sẻ made to talk) | PASS (71 s) | PASS (72 s) |
| Chapter I, Cơ Sư (Sẻ handed over) | PASS (72 s) | PASS (72 s) |
| Class rules (Ngự Linh, Cơ Sư) | PASS (26 s) | PASS (26 s) |
| Shell: title, name entry, pause, options, Continue | PASS (12 s) | PASS (12 s) |

Every suite reported `no console errors`, and the trial loader logged no missing frame.

**Type-check and build:** `npm run build` passes (`tsc --noEmit`, then `vite build`).

**Texture regression** (`art/trial/texture-diff.cjs`, runtime text canvases left out):

- `main` vs this branch, default mode: 0 of 739 textures differ, for each of the 5 kits.
- Default vs `art=trial`: 31 textures differ for every kit (Diệp ×12 + outlines, `mg_idle0/1`, `impact0–2`, `ground`, `dirt`). For Kiếm Khách only, also the 37 mapped hero frames and their outlines (105 in total). The other classes' hero frames are unchanged.

Not covered by automation: how the art reads. That judgement is in the README, the screenshots and the recordings.
