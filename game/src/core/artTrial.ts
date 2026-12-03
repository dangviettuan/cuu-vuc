import Phaser from "phaser";
import { viewZoom } from "./view";

/**
 * Art trials (issue #12): candidate art, loaded **only** behind a URL flag, for side-by-side review in the real game.
 * Nothing here is production art, and without a flag nothing changes: no file is fetched, no texture replaced.
 *
 * Two trial sets, never both at once:
 * - **Batch A** (`?art=trial`, review scene `?arttrial=1`): character, boss-idle, VFX and terrain candidates.
 *   `&artbg=1` also swaps the five Thanh Mộc backdrop layers for the trial's experimental ones.
 * - **Reset C** (`?art=reset-c`, review scene `?arttrial=reset-c`): the clean Thanh Mộc arena plate, drawn at the
 *   render resolution in the Mộc Giác test arena only (src/core/arenaPlate.ts). `&arenares=1…4` picks the plate's
 *   resolution (default: the render zoom, at most 4). Characters stay as they are unless `&chars=b`, which puts the
 *   retained Batch B Hero and Diệp poses on their provisional keys (one candidate pose per key, nothing filled in).
 *
 * Frame maps: `public/art/trial/<set>/trial.json` maps clip keys to candidate frames. A key with no candidate is not
 * mapped, so it stays generated: incomplete animations fall back frame by frame.
 * - Hero frames name the weapons they were drawn with (`weapons: ["sword"]`). They stand in for a generated frame only
 *   while the hero carries that weapon, through `trialFrame()` in `registerHero`, so `rebuildHero` swaps them in and
 *   out with the class like any generated frame. The other classes keep their own weapons.
 * - Every other mapped key is added as a texture before the generators run, the way authored art is (ADR-0011).
 *
 * Every trial file has a fallback: a candidate that fails to load leaves the production texture in place.
 */
interface TrialFrame { atlas: string; frame: string; weapons?: string[] }
export interface TrialManifest {
  id: string; status: string; atlases: string[]; backdrops: string[]; frames: Record<string, TrialFrame>;
  /** Reset C: the locked-arena plate. */
  arena?: { stages: string[]; scales: number[]; groundY: number; file: string };
}
export type TrialSet = "batch-a" | "reset-c";

const q = () => (typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search));
const DIRS: Record<TrialSet, string> = { "batch-a": "art/trial/batch-a", "reset-c": "art/trial/reset-c" };

/** The trial set in use, from `?art=` or the review scene's `?arttrial=`. */
export function trialSet(): TrialSet | null {
  const rev = q().get("arttrial"), art = q().get("art");
  if (rev === "1" || rev === "batch-a" || (!rev && art === "trial")) return "batch-a";
  if (rev === "reset-c" || (!rev && art === "reset-c")) return "reset-c";
  return null;
}
/** Any trial set (the game or its review scene). */
export const artTrial = (): boolean => trialSet() !== null;
export const artTrialScene = (): boolean => artTrial() && q().has("arttrial");
export const artTrialBackdrop = (): boolean => trialSet() === "batch-a" && q().get("artbg") === "1";
/** Reset C: the retained Batch B characters on their provisional keys. */
const resetCChars = (): boolean => q().get("chars") === "b";

export const TRIAL_DIR = DIRS["batch-a"];
export const trialDir = (): string => DIRS[trialSet() ?? "batch-a"];

const frames = new Map<string, { canvas: HTMLCanvasElement; weapons?: string[] }>();
let manifest: TrialManifest | null = null;
export const trialManifest = (): TrialManifest | null => manifest;

/** Boot.preload: the trial's manifest. */
export function preloadTrial(scene: Phaser.Scene): void {
  if (artTrial()) scene.load.json("artTrial", `${trialDir()}/trial.json`);
}

/** The arena plate's resolution: `&arenares=N`, else the render zoom (1…4). */
export function plateScale(): number {
  const scales = manifest?.arena?.scales ?? [1, 2, 3, 4];
  const asked = Number(q().get("arenares"));
  const want = Number.isInteger(asked) && asked > 0 ? asked : Math.round(viewZoom());
  return scales.reduce((best, s) => (Math.abs(s - want) < Math.abs(best - want) ? s : best), scales[0]);
}
export const PLATE_KEY = "trial:arena";

/** Boot.create: queue the trial's files (returns true if anything was queued). */
export function queueTrial(scene: Phaser.Scene): boolean {
  manifest = artTrial() ? (scene.cache.json.get("artTrial") as TrialManifest | undefined) ?? null : null;
  if (!manifest) return false;
  const dir = trialDir();
  // Reset C loads its characters only when they are asked for, or for the review scene, which shows them side by side
  if (trialSet() === "batch-a" || resetCChars() || artTrialScene())
    for (const a of manifest.atlases) scene.load.atlas(`trial:${a}`, `${dir}/${a}.png`, `${dir}/${a}.json`);
  if (manifest.arena) scene.load.image(PLATE_KEY, `${dir}/${manifest.arena.file.replace("{n}", String(plateScale()))}`);
  return true;
}

/** The candidate's own frame, as a canvas (for the review scene and for the frame map). */
export function trialCanvas(scene: Phaser.Scene, atlas: string, frame: string): HTMLCanvasElement | null {
  const key = `trial:${atlas}`;
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return null;
  const fr = scene.textures.getFrame(key, frame), c = document.createElement("canvas");
  c.width = fr.realWidth; c.height = fr.realHeight;
  c.getContext("2d")!.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
  return c;
}

/**
 * Boot.create, after the files loaded and before the generators: resolves the frame map. Keys without a weapon
 * filter become textures now (the generators then skip them); hero keys wait for `trialFrame()`.
 */
export function installTrial(scene: Phaser.Scene): void {
  if (!manifest || (trialSet() === "reset-c" && !resetCChars())) return;
  for (const [key, f] of Object.entries(manifest.frames)) {
    const c = trialCanvas(scene, f.atlas, f.frame);
    if (!c) { console.warn(`art trial: ${f.atlas}/${f.frame} missing, ${key} stays generated`); continue; }
    if (f.weapons) frames.set(key, { canvas: c, weapons: f.weapons });
    else if (!scene.textures.exists(key)) scene.textures.addCanvas(key, c);
  }
}

/** A fresh copy of the trial frame for `key` while the hero carries `weapon`, or null (draw the generated one). */
export function trialFrame(key: string, weapon: string): HTMLCanvasElement | null {
  const f = frames.get(key);
  if (!f || (f.weapons && !f.weapons.includes(weapon))) return null;
  const c = document.createElement("canvas");
  c.width = f.canvas.width; c.height = f.canvas.height;
  c.getContext("2d")!.drawImage(f.canvas, 0, 0);
  return c;
}

/** The URL for a backdrop layer: the trial's experimental layer with `&artbg=1`, else the baked one. */
export function backdropUrl(name: string): string {
  return artTrialBackdrop() && manifest?.backdrops.includes(name) ? `${TRIAL_DIR}/bg/${name}.png` : officialBackdropUrl(name);
}
export const officialBackdropUrl = (name: string): string => `art/bg/${name}.png`;
