import Phaser from "phaser";
import { viewZoom } from "./view";
import { TrialSet, approachFlag, artTrialSet, isArtTrialScene } from "./mode";

/**
 * Art trials (issue #12): candidate art, loaded **only** behind a URL flag, for side-by-side review in the real game.
 * Nothing here is production art, and without a flag nothing changes: no file is fetched, no texture replaced.
 *
 * Two trial sets, never both at once:
 * - **Batch A** (`?art=trial`, review scene `?arttrial=1`): character, boss-idle, VFX and terrain candidates.
 *   `&artbg=1` also swaps the five Thanh Mộc backdrop layers for the trial's experimental ones.
 * - **Reset C** (`?art=reset-c`, review scene `?arttrial=reset-c`): the clean Thanh Mộc arena plate, drawn at the
 *   render resolution in the Mộc Giác test arena only (src/core/arenaPlate.ts). `&arenares=1…4` picks the plate's
 *   resolution (default: the render zoom, but the 3× plate at zoom 3 and above). Characters stay as they are unless
 *   `&chars=b`, which puts the retained Batch B Hero and Diệp poses on their provisional keys (one candidate pose per
 *   key, nothing filled in). `&arena=wide` draws the arena-wide plate instead, in world space (src/core/arenaPlate.ts);
 *   `&arena=e1` the environment E1 plate the same way (x 300–980). If a world plate fails to load or decode, the
 *   screen-space Reset C plate is loaded in its place.
 *   `&approach=e1a` (only with `&arena=e1`) adds the E1 approach plate beside it, in world space over x 0–300, so the
 *   walk-in before the arena shows painted ground too (public/art/trial/e1-approach/trial.json). If that plate fails to
 *   load or decode, or the E1 plate itself fell back, it is left out: exactly `&arena=e1` as before (one warning).
 *   `&boss=d` adds the Batch D Mộc Giác on top, `&boss=d2` the Batch D2 one, `&boss=d3` the D3 candidate (kept side by side for comparison): all 16
 *   `mg_*` frames together, or none (the v0.9 boss stays). Any other `boss` value is no boss trial.
 *   `&hero=<id>` and `&diep=<id>` put a complete authored Hero or Diệp set on: every key the game shows for that
 *   character (the hero: per declared weapon), or none (src/core/characterSets.ts; format:
 *   game/art/trial/CHARACTER-SETS.md). Unknown ids: no set.
 *
 * Only whitelisted values count (src/core/mode.ts): `?art=foo` or `?arttrial=` is no trial at all.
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
  /** Install the frames only if every one of them is there (a boss is never drawn in two styles at once). */
  requireAll?: boolean;
  /** The pack draws them facing the other way: each frame is mirrored once at load (lossless; nothing redrawn). */
  mirror?: boolean;
  /** Reset C: the locked-arena plate. */
  arena?: { stages: string[]; scales: number[]; groundY: number; file: string;
    /** World-aligned plates (`&arena=wide`, `&arena=e1`): from world `x`, `width` view pixels wide. */
    wide?: WorldPlate; e1?: WorldPlate };
}
export type { TrialSet };
export interface WorldPlate { x: number; width: number; scales: number[]; file: string }

const q = () => (typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search));
const DIRS: Record<TrialSet, string> = { "batch-a": "art/trial/batch-a", "reset-c": "art/trial/reset-c" };

/** The trial set in use, from `?art=` or the review scene's `?arttrial=` (whitelisted values only). */
export const trialSet = (): TrialSet | null => artTrialSet();
/** Any trial set (the game or its review scene). */
export const artTrial = (): boolean => trialSet() !== null;
export const artTrialScene = (): boolean => isArtTrialScene();
/** Reset C with `&arena=wide` or `&arena=e1` (whitelisted): that world-aligned plate's name. */
export function worldArenaName(): "wide" | "e1" | null {
  const a = q().get("arena");
  return trialSet() === "reset-c" && (a === "wide" || a === "e1") ? a : null;
}
/** The world plate in use, unless it failed to load (then the screen-space plate stands in). */
export function worldArena(): WorldPlate | null {
  const n = worldArenaName();
  return n && !plateFellBack ? manifest?.arena?.[n] ?? null : null;
}
let plateFellBack = false;

/** The E1 approach plate (`&approach=e1a`): its own folder and manifest, loaded only with the flag. */
export interface ApproachManifest { id: string; status: string; approach: WorldPlate & { stages: string[]; joins: "e1" } }
const APPROACH_DIR = "art/trial/e1-approach";
export const APPROACH_KEY = "trial:approach";
let approachManifest: ApproachManifest | null = null;
/** `&approach=e1a` with `?art=reset-c&arena=e1` (whitelisted, src/core/mode.ts): the approach plate is asked for. */
export const approachOn = (): boolean => worldArenaName() === "e1" && approachFlag() === "e1a";
/**
 * The approach plate to draw beside the E1 plate in `stageId`: only if it was asked for, its manifest and texture are
 * there and the E1 plate itself is on (not fallen back to the screen-space plate). Otherwise null: `&arena=e1` alone.
 */
export function approachPlate(scene: Phaser.Scene, stageId: string): WorldPlate | null {
  const a = approachManifest?.approach;
  return approachOn() && a && a.stages.includes(stageId) && worldArena() && scene.textures.exists(APPROACH_KEY) ? a : null;
}
/**
 * Boot, once the load completes: an approach plate that was asked for but is not a texture (missing, or downloaded but
 * not decoded: Phaser drops those silently) is left out, with one warning. Nothing else changes.
 */
export function checkApproachPlate(scene: Phaser.Scene): void {
  if (!approachOn() || scene.textures.exists(APPROACH_KEY)) return;
  console.warn(`art trial: approach=e1a ${approachManifest ? "plate" : "trial.json"} missing or unreadable, arena=e1 without it`);
}
/**
 * Boot: the world plate did not load (a load error, or a file that did not decode: Phaser drops those silently, so Boot
 * also asks once the load completes); load the screen-space Reset C plate under the same key instead.
 */
export function fallBackFromWorldPlate(scene: Phaser.Scene, fileKey: string): boolean {
  const a = manifest?.arena;
  if (fileKey !== PLATE_KEY || !worldArenaName() || plateFellBack || !a || scene.textures.exists(PLATE_KEY)) return false;
  plateFellBack = true;
  console.warn(`art trial: arena=${worldArenaName()} plate missing or unreadable, the Reset C plate used`);
  scene.load.image(PLATE_KEY, `${trialDir()}/${a.file.replace("{n}", String(plateScale()))}`);
  return true;
}
/**
 * Reset C with `&hud=compact` or `&hud=fade` (whitelisted): a HUD prototype that keeps the counters clear of a boss
 * crown at the view's top left (src/scenes/UI.ts). The default HUD is untouched without it.
 */
export function hudTrial(): "compact" | "fade" | null {
  const h = q().get("hud");
  return trialSet() === "reset-c" && (h === "compact" || h === "fade") ? h : null;
}
/** Mộc Giác candidates, by `&boss=` value (whitelisted): their folder under public/. */
const BOSS_SETS: Record<string, { id: string; dir: string }> = { d: { id: "Batch D", dir: "art/trial/batch-d" }, d2: { id: "Batch D2", dir: "art/trial/batch-d2" }, d3: { id: "Batch D3", dir: "art/trial/batch-d3" } };
/** Reset C with `&boss=d`, `&boss=d2` or `&boss=d3`: that Mộc Giác candidate (null: none, or an unknown value). */
export function bossSet(): { id: string; dir: string } | null {
  const b = q().get("boss");
  return trialSet() === "reset-c" && b && Object.hasOwn(BOSS_SETS, b) ? BOSS_SETS[b] : null;
}
/**
 * Complete character sets (`&hero=<id>`, `&diep=<id>`, Reset C only; src/core/characterSets.ts): their folders under
 * public/, by whitelisted id. `c1` is reserved for the first complete delivery and ships with no files: until its
 * `trial.json` exists the flag loads nothing and the generated character stays (with a console warning).
 */
export interface CharacterSetEntry { id: string; dir: string }
const HERO_SETS: Record<string, CharacterSetEntry> = { c1: { id: "Hero C1", dir: "art/trial/hero-c1" } };
const DIEP_SETS: Record<string, CharacterSetEntry> = { c1: { id: "Diệp C1", dir: "art/trial/diep-c1" } };
const pick = (sets: Record<string, CharacterSetEntry>, v: string | null): CharacterSetEntry | null =>
  trialSet() === "reset-c" && v && Object.hasOwn(sets, v) ? sets[v] : null;
/** Reset C with `&hero=<id>` (whitelisted): that complete hero set (null: none, or an unknown value). */
export const heroSetEntry = (): CharacterSetEntry | null => pick(HERO_SETS, q().get("hero"));
/** Reset C with `&diep=<id>` (whitelisted): that complete Diệp set (null: none, or an unknown value). */
export const diepSetEntry = (): CharacterSetEntry | null => pick(DIEP_SETS, q().get("diep"));

/**
 * A complete hero set's frames, per weapon it covers (src/core/characterSets.ts): for those weapons they stand in for
 * every generated frame, ahead of any `&chars=b` candidate; the other weapons keep their generated (or `chars=b`) frames.
 */
let heroSetFrames: Map<string, Map<string, Placed>> | null = null;
export function setHeroSetFrames(m: Map<string, Map<string, Placed>> | null): void { heroSetFrames = m; }

/**
 * A candidate frame and, for a cell other than the generated one, its placement: `trim` = [logical width, logical
 * height, x, y] gives the texture frame the generated cell as its size and draws the pixels at (x, y) within it (Phaser
 * trim offsets, may be negative), so the sprite's size, origin and body stay the generated frame's.
 */
export interface Placed { canvas: HTMLCanvasElement; trim?: [number, number, number, number] }
/** Add a placed frame as the texture `key`. */
export function addPlaced(scene: Phaser.Scene, key: string, p: Placed): void {
  const tex = scene.textures.addCanvas(key, p.canvas);
  if (tex && p.trim) tex.get().setTrim(p.trim[0], p.trim[1], p.trim[2], p.trim[3], p.canvas.width, p.canvas.height);
}

export const artTrialBackdrop = (): boolean => trialSet() === "batch-a" && q().get("artbg") === "1";
/** Reset C: the retained Batch B characters on their provisional keys. */
const resetCChars = (): boolean => q().get("chars") === "b";

export const TRIAL_DIR = DIRS["batch-a"];
export const trialDir = (): string => DIRS[trialSet() ?? "batch-a"];

const frames = new Map<string, { canvas: HTMLCanvasElement; weapons?: string[] }>();
let manifest: TrialManifest | null = null;
let bossManifest: TrialManifest | null = null;
let bossOn = false;
export const trialManifest = (): TrialManifest | null => manifest;
export const trialBossManifest = (): TrialManifest | null => bossManifest;
/** The boss candidate's frames are in (all of them). */
export const trialBossInstalled = (): boolean => bossOn;

/** Boot.preload: the trial's manifest (and the boss candidate's). */
export function preloadTrial(scene: Phaser.Scene): void {
  if (artTrial()) scene.load.json("artTrial", `${trialDir()}/trial.json`);
  const boss = bossSet();
  if (boss) scene.load.json("artTrialBoss", `${boss.dir}/trial.json`);
  if (approachOn()) scene.load.json("artTrialApproach", `${APPROACH_DIR}/trial.json`);
}

/**
 * The arena plate's resolution: `&arenares=N`, else the render zoom, but at most 3: the 4× plate is upsampled from
 * the master and shows no more detail at zoom 4 than the 3× plate (docs/06-art/review/reset-c, Performance).
 */
export function plateScale(scales = manifest?.arena?.scales ?? [1, 2, 3, 4]): number {
  const asked = Number(q().get("arenares"));
  const want = Number.isInteger(asked) && asked > 0 ? asked : Math.min(3, Math.round(viewZoom()));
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
  const a = manifest.arena, wide = worldArena();
  if (wide) scene.load.image(PLATE_KEY, `${dir}/${wide.file.replace("{n}", String(plateScale(wide.scales)))}`);
  else if (a) scene.load.image(PLATE_KEY, `${dir}/${a.file.replace("{n}", String(plateScale()))}`);
  const boss = bossSet();
  bossManifest = boss ? (scene.cache.json.get("artTrialBoss") as TrialManifest | undefined) ?? null : null;
  if (boss && bossManifest) for (const at of bossManifest.atlases) scene.load.atlas(`trial:${at}`, `${boss.dir}/${at}.png`, `${boss.dir}/${at}.json`);
  const ap = approachOn() ? (scene.cache.json.get("artTrialApproach") as ApproachManifest | undefined)?.approach : undefined;
  approachManifest = ap && typeof ap.file === "string" && Array.isArray(ap.stages) && Array.isArray(ap.scales)
    ? (scene.cache.json.get("artTrialApproach") as ApproachManifest) : null;
  if (ap && approachManifest) scene.load.image(APPROACH_KEY, `${APPROACH_DIR}/${ap.file.replace("{n}", String(plateScale(ap.scales)))}`);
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
  if (bossManifest) bossOn = install(scene, bossManifest);
  if (!manifest || (trialSet() === "reset-c" && !resetCChars())) return;
  install(scene, manifest);
}

/** Map one manifest's frames (see installTrial); with `requireAll`, all of them or none. Returns whether any went in. */
function install(scene: Phaser.Scene, m: TrialManifest): boolean {
  if (m.requireAll) {
    const missing = Object.values(m.frames).filter((f) => !trialCanvas(scene, f.atlas, f.frame));
    if (missing.length) {
      console.warn(`art trial ${m.id}: ${missing.length} of ${Object.keys(m.frames).length} frames missing (${missing.slice(0, 4).map((f) => f.frame).join(", ")}…), none used`);
      return false;
    }
  }
  let any = false;
  for (const [key, f] of Object.entries(m.frames)) {
    const c = m.mirror ? mirrored(trialCanvas(scene, f.atlas, f.frame)) : trialCanvas(scene, f.atlas, f.frame);
    if (!c) { console.warn(`art trial: ${f.atlas}/${f.frame} missing, ${key} stays generated`); continue; }
    if (f.weapons) frames.set(key, { canvas: c, weapons: f.weapons });
    else if (!scene.textures.exists(key)) scene.textures.addCanvas(key, c);
    any = true;
  }
  return any;
}

/** The same pixels, left for right. */
function mirrored(src: HTMLCanvasElement | null): HTMLCanvasElement | null {
  if (!src) return null;
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
  const g = c.getContext("2d")!; g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}

/**
 * A fresh copy of the trial frame for `key` while the hero carries `weapon` (a complete set's first, then `&chars=b`),
 * with its placement, or null (draw the generated one).
 */
export function trialFrame(key: string, weapon: string): Placed | null {
  const set = heroSetFrames?.get(weapon)?.get(key), f = frames.get(key);
  const src = set ?? (f && (!f.weapons || f.weapons.includes(weapon)) ? { canvas: f.canvas } : null);
  if (!src) return null;
  const c = document.createElement("canvas");
  c.width = src.canvas.width; c.height = src.canvas.height;
  c.getContext("2d")!.drawImage(src.canvas, 0, 0);
  return { canvas: c, trim: src.trim };
}

/** The URL for a backdrop layer: the trial's experimental layer with `&artbg=1`, else the baked one. */
export function backdropUrl(name: string): string {
  return artTrialBackdrop() && manifest?.backdrops.includes(name) ? `${TRIAL_DIR}/bg/${name}.png` : officialBackdropUrl(name);
}
export const officialBackdropUrl = (name: string): string => `art/bg/${name}.png`;
