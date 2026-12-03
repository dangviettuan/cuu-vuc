import Phaser from "phaser";
import { Weapon, generatedHeroFrames, heroFrameKeys } from "../art";
import { diepFrameKeys, generatedDiepFrames } from "../artDiep";
import { Clip } from "../anim";
import { PC } from "../clips";
import { CharacterSetEntry, Placed, addPlaced, diepSetEntry, heroSetEntry, setHeroSetFrames } from "./artTrial";

/**
 * Complete character sets (art trials, Reset C only): `?art=reset-c&hero=<id>` and `&diep=<id>`, whitelisted ids in
 * src/core/artTrial.ts, each a folder `public/art/trial/<folder>/` with a `trial.json` (format:
 * game/art/trial/CHARACTER-SETS.md). Candidate art only, never production.
 *
 * **All or none.** A set must cover exactly the keys the game shows for that character (`requiredKeys`): for the hero,
 * per weapon it declares, every key of the clips that weapon's kit plays (every hero key is drawn per weapon); for
 * Diệp, every key of `diepPoses`. One missing, extra, rotated or wrongly sized frame, a missing or unreadable atlas or
 * manifest, and nothing of that set is used: the generated character stays as it is, with a console warning. A clip
 * is never left half-authored.
 * - **Hero** frames stand in through `trialFrame()` in `registerHero` (art.ts) for the weapons the set covers, so the
 *   class swap (`rebuildHero`) puts them in and takes them out like generated frames; other weapons stay generated.
 * - **Diệp** frames are added as textures before the generators, which then skip those keys.
 * - **Cell and anchor.** A set may use a larger cell than the generated one (the 72×76 hero cell clips the sword and
 *   staff). It declares its `cell` and `anchor` (the foot point: feet centre x, sole row); each frame is placed so its
 *   anchor lands on the generated anchor (`GENERATED`), as a texture frame whose logical size stays the generated cell
 *   and whose pixels overhang it (Phaser trim offsets). The sprite's size, origin and Arcade body are those of the
 *   generated frame: presentation only. A frame in the generated cell with the generated anchor is a plain texture.
 * Boot builds the `_ol` outlines afterwards from whatever is installed, with the same placement (src/outline.ts), and
 * the Stage rebuilds the hero's after a class swap. A set wins over `&chars=b` for the character (and weapons) it
 * covers. It is refused if official authored art (public/art/manifest.json) already holds one of its keys.
 */
export type CharacterKind = "hero" | "diep";
export const CHARACTER_KINDS: readonly CharacterKind[] = ["hero", "diep"];
export const HERO_WEAPONS: readonly Weapon[] = ["knife", "sword", "twin", "staff", "crossbow"];

/**
 * The generated cell and its anchor (feet centre x, sole row), as the actors are built: the hero's body 10×44 at
 * (31, 28) in a 72×76 frame (player.ts), Diệp's 10×46 at (43, 30) in 96×80 (ally.ts); both with origin (0.5, 1).
 */
export const GENERATED: Record<CharacterKind, { cell: [number, number]; anchor: [number, number] }> = {
  hero: { cell: [72, 76], anchor: [36, 72] },
  diep: { cell: [96, 80], anchor: [48, 76] },
};
const MAX_CELL = 256;

/**
 * The hero clips each weapon's kit can play, as player.ts plays them (the W0-2 contract inventory,
 * docs/06-art/production/contracts/hero.json `kits.*.clips`): Cơ Sư (crossbow) has no light string, air slash or
 * guard; each class adds its own moves.
 */
export function heroClipsFor(weapon: Weapon): Clip[] {
  const common = [PC.idle, PC.blink, PC.run, PC.runStart, PC.skid, PC.stop, PC.takeoff, PC.rise, PC.apex, PC.fall, PC.land, PC.charge, PC.heavy, PC.dodge, PC.heal, PC.hurt, PC.death];
  if (weapon === "crossbow") return [...common, PC.shoot, PC.setTrap];
  const melee = [...common, PC.guard, PC.parry, PC.block, PC.unguard, PC.air];
  if (weapon === "sword") return [...melee, ...PC.light, PC.riposte, PC.phaThe];
  if (weapon === "twin") return [...melee, ...PC.lightAnh, PC.anhKich];
  if (weapon === "staff") return [...melee, ...PC.lightLinh, PC.phong, PC.summon];
  return [...melee, ...PC.light];
}

/** One key's frame: a frame of one of the set's atlases. `thread`: where the reserved red may be (validator only). */
interface FrameRef { atlas: string; frame: string; thread?: number[] | number[][] }
type FrameMap = Record<string, FrameRef>;
export interface CharacterSetManifest {
  kind: CharacterKind; id: string; status: string; atlases: string[];
  /** Hero only: the weapons it was drawn with; `frames` is then `{ [weapon]: { [key]: FrameRef } }`. */
  weapons?: string[];
  frames: FrameMap | Record<string, FrameMap>;
  /** Every frame's cell `[w, h]` and anchor `[feet centre x, sole row]` (default: the generated ones). */
  cell?: [number, number];
  anchor?: [number, number];
  /** Drawn facing left: every frame is mirrored once at load (lossless); the anchor is given as drawn. */
  mirror?: boolean;
  /** Keys deliberately drawn as the same pixels as another key (`{ "p_idle5": "p_idle0" }`; validator only). */
  repeats?: Record<string, string>;
  provenance?: unknown;
}

const ENTRY: Record<CharacterKind, () => CharacterSetEntry | null> = { hero: heroSetEntry, diep: diepSetEntry };
const NAME: Record<CharacterKind, string> = { hero: "hero", diep: "Diệp" };
const jsonKey = (k: CharacterKind) => `charSet:${k}`;
const atlasKey = (k: CharacterKind, a: string) => `trial:${k}/${a}`;
const manifests: Partial<Record<CharacterKind, CharacterSetManifest>> = {};
const installed: Record<CharacterKind, string | null> = { hero: null, diep: null };

/**
 * The keys a set must cover, in generator order: for the hero with `weapon`, every key of the clips its kit plays
 * (prologue/knife 65, kiem/sword 65, anh/twin 65, linh/staff 66, co/crossbow 47); for Diệp, all of hers.
 */
export function requiredKeys(kind: CharacterKind, weapon: Weapon = "sword"): string[] {
  if (kind === "diep") return diepFrameKeys();
  const used = new Set(heroClipsFor(weapon).flatMap((c) => c.frames.map((f) => f.key)));
  return heroFrameKeys().filter((k) => used.has(k));
}
/** The set installed for that character (its manifest id), or null. */
export const characterSetInstalled = (kind: CharacterKind): string | null => installed[kind];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n));

/** The set's frame maps: one per weapon for the hero (`[weapon, map]`), one for Diệp (`["", map]`). */
function frameMaps(m: CharacterSetManifest): [Weapon | "", FrameMap][] {
  return m.kind === "hero" ? (m.weapons ?? []).map((w) => [w as Weapon, (m.frames as Record<string, FrameMap>)[w]]) : [["", m.frames as FrameMap]];
}
const cellOf = (m: CharacterSetManifest) => ({ cell: m.cell ?? GENERATED[m.kind].cell, anchor: m.anchor ?? GENERATED[m.kind].anchor });

/** Why a manifest cannot be used (null: it can, as far as the manifest goes; the atlases are checked once loaded). */
export function manifestError(kind: CharacterKind, m: unknown): string | null {
  if (!isObj(m)) return "trial.json missing or unreadable";
  if (m.kind !== kind) return `trial.json is for "${String(m.kind)}", not ${kind}`;
  if (!Array.isArray(m.atlases) || !m.atlases.length || !m.atlases.every((a) => typeof a === "string" && /^[\w.-]+$/.test(a))) return "no atlases";
  if (!isObj(m.frames)) return "no frames";
  if (m.cell !== undefined && (!isPair(m.cell) || m.cell.some((n) => n < 1 || n > MAX_CELL))) return `cell must be [w, h], 1–${MAX_CELL} px`;
  if (m.anchor !== undefined && !isPair(m.anchor)) return "anchor must be [feet centre x, sole row]";
  const { cell, anchor } = cellOf(m as unknown as CharacterSetManifest);
  if (anchor[0] < 0 || anchor[0] > cell[0] || anchor[1] < 0 || anchor[1] >= cell[1]) return `anchor ${anchor.join(",")} is outside the ${cell.join("×")} cell`;
  let maps: [Weapon | "", unknown][];
  if (kind === "hero") {
    const w = m.weapons;
    if (!Array.isArray(w) || !w.length || new Set(w).size !== w.length || !w.every((x) => HERO_WEAPONS.includes(x as Weapon)))
      return `weapons must list some of ${HERO_WEAPONS.join(", ")}, once each`;
    const fk = Object.keys(m.frames);
    if (fk.length !== w.length || !w.every((x) => fk.includes(x as string))) return `frames must have one map per declared weapon (${w.join(", ")})`;
    maps = (w as Weapon[]).map((x) => [x, (m.frames as Record<string, unknown>)[x]]);
  } else maps = [["", m.frames]];
  for (const [w, map] of maps) {
    const where = w ? ` (${w})` : "", req = requiredKeys(kind, w || undefined);
    if (!isObj(map)) return `no frames${where}`;
    const missing = req.filter((k) => !Object.hasOwn(map, k)), extra = Object.keys(map).filter((k) => !req.includes(k));
    if (missing.length) return `${missing.length} of ${req.length} keys missing${where}: ${missing.slice(0, 4).join(", ")}${missing.length > 4 ? "…" : ""}`;
    if (extra.length) return `${extra.length} key(s) the game does not show${where}: ${extra.slice(0, 4).join(", ")}${extra.length > 4 ? "…" : ""}`;
    const bad = req.filter((k) => { const r = map[k]; return !isObj(r) || typeof r.frame !== "string" || !(m.atlases as string[]).includes(r.atlas as string); });
    if (bad.length) return `${bad.length} frames without a valid atlas/frame${where}: ${bad.slice(0, 4).join(", ")}`;
  }
  return null;
}

/** Boot.preload: the manifest of each set asked for. */
export function preloadCharacterSets(scene: Phaser.Scene): void {
  for (const kind of CHARACTER_KINDS) { const e = ENTRY[kind](); if (e) scene.load.json(jsonKey(kind), `${e.dir}/trial.json`); }
}

/** Boot.create: queue each usable set's atlases (returns true if anything was queued). */
export function queueCharacterSets(scene: Phaser.Scene): boolean {
  let any = false;
  for (const kind of CHARACTER_KINDS) {
    const e = ENTRY[kind]();
    if (!e) continue;
    const m: unknown = scene.cache.json.get(jsonKey(kind)), err = manifestError(kind, m);
    if (err) { console.warn(`art trial ${e.id}: ${err}; the generated ${NAME[kind]} stays`); continue; }
    const cm = m as CharacterSetManifest;
    manifests[kind] = cm;
    for (const a of cm.atlases) scene.load.atlas(atlasKey(kind, a), `${e.dir}/${a}.png`, `${e.dir}/${a}.json`);
    any = true;
  }
  return any;
}

/** One frame's full cell as a canvas (trim restored), or why not. */
function cell(scene: Phaser.Scene, kind: CharacterKind, r: FrameRef): HTMLCanvasElement | string {
  const key = atlasKey(kind, r.atlas);
  if (!scene.textures.exists(key)) return `atlas ${r.atlas} missing or unreadable`;
  if (!scene.textures.get(key).has(r.frame)) return `${r.atlas}/${r.frame} missing`;
  const fr = scene.textures.getFrame(key, r.frame);
  if (fr.rotated) return `${r.atlas}/${r.frame} is rotated`;
  const c = document.createElement("canvas");
  c.width = fr.realWidth; c.height = fr.realHeight;
  c.getContext("2d")!.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, fr.x, fr.y, fr.cutWidth, fr.cutHeight);
  return c;
}

/** The same pixels, left for right. */
function mirrored(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
  const g = c.getContext("2d")!; g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}

/**
 * A frame placed so its anchor lands on the generated anchor (see the header): no trim when it is the generated cell
 * with the generated anchor, otherwise the generated cell as its logical size and the offset of its pixels.
 */
function place(kind: CharacterKind, c: HTMLCanvasElement, anchor: [number, number]): Placed {
  const g = GENERATED[kind], dx = g.anchor[0] - anchor[0], dy = g.anchor[1] - anchor[1];
  return dx === 0 && dy === 0 && c.width === g.cell[0] && c.height === g.cell[1] ? { canvas: c } : { canvas: c, trim: [g.cell[0], g.cell[1], dx, dy] };
}

/**
 * Boot.create, after the files loaded and before the generators (and before `installTrial`, so a complete set wins over
 * `&chars=b`): every frame of the set, or none.
 */
export function installCharacterSets(scene: Phaser.Scene): void {
  for (const kind of CHARACTER_KINDS) {
    const m = manifests[kind];
    if (!m) continue;
    const problems: string[] = [], out = new Map<string, Map<string, Placed>>(), { cell: size, anchor } = cellOf(m);
    const drawn: [number, number] = m.mirror ? [size[0] - anchor[0], anchor[1]] : anchor; // the anchor as shown
    const maps = frameMaps(m), all = [...new Set(maps.flatMap(([w]) => requiredKeys(kind, w || undefined)))];
    const authored = all.filter((k) => scene.textures.exists(k));
    if (authored.length) problems.push(`official art already holds ${authored.slice(0, 4).join(", ")}`);
    for (const [w, map] of maps) {
      const got = new Map<string, Placed>();
      for (const key of requiredKeys(kind, w || undefined)) {
        const c = cell(scene, kind, map[key]);
        if (typeof c === "string") problems.push(c);
        else if (c.width !== size[0] || c.height !== size[1]) problems.push(`${key}${w ? ` (${w})` : ""} is ${c.width}×${c.height}, not the declared ${size.join("×")}`);
        else got.set(key, place(kind, m.mirror ? mirrored(c) : c, drawn));
      }
      out.set(w, got);
    }
    if (problems.length) {
      const uniq = [...new Set(problems)];
      console.warn(`art trial ${m.id}: ${uniq.length} problem(s), none of its frames used (${uniq.slice(0, 4).join("; ")}${uniq.length > 4 ? "…" : ""}); the generated ${NAME[kind]} stays`);
      continue;
    }
    if (kind === "hero") setHeroSetFrames(out);
    else for (const [key, p] of out.get("")!) addPlaced(scene, key, p);
    installed[kind] = m.id;
  }
}

/**
 * The contract a set is checked against (game/art/trial/validate-atlas.cjs reads it from the running build): the
 * generated cell and anchor, and every required key (for the hero, with `weapon`) with its generated frame's size and
 * lowest opaque row.
 */
export function characterContract(kind: CharacterKind, weapon?: Weapon): { cell: [number, number]; anchor: [number, number]; keys: { key: string; w: number; h: number; baseline: number }[] } {
  const w = weapon ?? "sword", gen = kind === "hero" ? generatedHeroFrames(w) : generatedDiepFrames();
  const keys = requiredKeys(kind, w).map((key) => {
    const c = gen.get(key)!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let baseline = -1;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) baseline = Math.floor((i >> 2) / c.width);
    return { key, w: c.width, h: c.height, baseline };
  });
  return { ...GENERATED[kind], keys };
}
