import Phaser from "phaser";

/**
 * Art trials (issue #12): candidate art, loaded **only** with `?art=trial`, for side-by-side review in the real game.
 * Nothing here is production art, and without the flag nothing changes: no file is fetched, no texture replaced.
 *
 * - `public/art/trial/batch-a/trial.json` (written by `game/art/trial/build.cjs`) maps clip keys to candidate frames.
 *   A key with no candidate is not mapped, so it stays generated: incomplete animations fall back frame by frame.
 * - Hero frames name the weapons they were drawn with (`weapons: ["sword"]`). They stand in for a generated frame only
 *   while the hero carries that weapon, through `trialFrame()` in `registerHero`, so `rebuildHero` swaps them in and
 *   out with the class like any generated frame. The other classes keep their own weapons.
 * - Every other mapped key is added as a texture before the generators run, the way authored art is (ADR-0011).
 * - `&artbg=1` also swaps the five Thanh Mộc backdrop layers for the trial's experimental ones.
 * - `?arttrial=1` opens the review scene instead of the title (src/scenes/ArtTrial.ts).
 */
interface TrialFrame { atlas: string; frame: string; weapons?: string[] }
export interface TrialManifest { id: string; status: string; atlases: string[]; backdrops: string[]; frames: Record<string, TrialFrame> }

const q = () => (typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search));
/** `?art=trial`, or the review scene (which needs the trial art too). */
export const artTrial = (): boolean => q().get("art") === "trial" || artTrialScene();
export const artTrialBackdrop = (): boolean => artTrial() && q().get("artbg") === "1";
export const artTrialScene = (): boolean => q().get("arttrial") === "1";

export const TRIAL_DIR = "art/trial/batch-a";
const frames = new Map<string, { canvas: HTMLCanvasElement; weapons?: string[] }>();
let manifest: TrialManifest | null = null;
export const trialManifest = (): TrialManifest | null => manifest;

/** Boot.preload: the trial's manifest. */
export function preloadTrial(scene: Phaser.Scene): void {
  if (artTrial()) scene.load.json("artTrial", `${TRIAL_DIR}/trial.json`);
}

/** Boot.create: queue the trial's atlases (returns true if anything was queued). */
export function queueTrial(scene: Phaser.Scene): boolean {
  manifest = artTrial() ? (scene.cache.json.get("artTrial") as TrialManifest | undefined) ?? null : null;
  if (!manifest) return false;
  for (const a of manifest.atlases) scene.load.atlas(`trial:${a}`, `${TRIAL_DIR}/${a}.png`, `${TRIAL_DIR}/${a}.json`);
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
 * Boot.create, after the atlases loaded and before the generators: resolves the frame map. Keys without a weapon
 * filter become textures now (the generators then skip them); hero keys wait for `trialFrame()`.
 */
export function installTrial(scene: Phaser.Scene): void {
  if (!manifest) return;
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
  return artTrialBackdrop() && manifest?.backdrops.includes(name) ? `${TRIAL_DIR}/bg/${name}.png` : `art/bg/${name}.png`;
}
