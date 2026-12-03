import Phaser from "phaser";
import { VIEW } from "../tuning";
import { viewZoom } from "./view";
import { APPROACH_KEY, PLATE_KEY, approachPlate, trialManifest, trialSet, worldArena } from "./artTrial";

/**
 * Art Reset C (issue #12, `?art=reset-c`): the clean Thanh Mộc arena, a single painted plate, in the Mộc Giác test
 * arena only. **A proposed exception to the Art Bible, for owner review**: the plate keeps its original RGB detail
 * (no palette reduction) and is drawn at the render resolution, not at 480×270.
 *
 * - Screen space: origin (0, 0), 480×270 view pixels, scroll factor 0, behind everything. The plate's ground line is at
 *   view y 214, where the camera (pinned to the ground lane, ADR-0009) puts the stage's ground. It is a locked-camera
 *   picture: it does not scroll, repeat or split into parallax.
 * - The plate's resolution is picked when the game loads (`plateScale()`): with the render zoom equal to it (or a whole
 *   multiple), each plate pixel lands on whole device pixels (nearest); otherwise it is filtered (linear).
 * - Only the visuals it replaces are hidden: the backdrop layers, the ground and dirt tiles, the grass tufts. Their
 *   colliders, the camera, physics, timing and every actor are untouched. If the plate did not load, nothing is hidden.
 * - `&arena=wide` (x 300–960) or `&arena=e1` (environment E1, x 300–980): a plate **in world space** over the arena,
 *   its top on the camera's top line, so the ground and the roots move with the actors
 *   as the camera follows the hero. It sits above the floor tiles and below every actor; outside it (the approach,
 *   before the arena locks) the v0.9 backdrop and ground still show. Only the foreground leaf layer and the tufts over
 *   it are hidden. The camera and its limits are unchanged.
 * - `&approach=e1a` (with `&arena=e1`): the E1 approach plate the same way over x 0–300, edge to edge with the E1
 *   plate (no gap, no overlap), at the same depth. Together they cover the stage's whole camera range (x 0–980), so
 *   none of the v0.9 backdrop, ground or tufts shows; the tufts over it are hidden like those over E1. The shrine, a
 *   building drawn below the floor tiles, is drawn just above the plates instead (`overPlate`); everything else that
 *   draws over the E1 plate draws over it too. Missing or unreadable: left out (src/core/artTrial.ts).
 */
export interface Plate { img: Phaser.GameObjects.Image; scale: number; filter?: number; wide: boolean; approach?: Plate }
type Hideable = Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.Depth & { x: number };
/** The depth of the world-space wide plate: above the floor tiles (2), below the tufts (3) and every actor. */
const WIDE_DEPTH = 2.5;

/**
 * Put the plate in, if this is the trial's arena and the plate loaded, and hide what it replaces. `camTop` is the
 * camera's top line in world y (the stage's height − 270).
 */
export function addArenaPlate(scene: Phaser.Scene, stageId: string, camTop: number,
  parts: { backdrop: Hideable[]; floor: Hideable[]; tufts: Hideable[] }): Plate | null {
  const arena = trialManifest()?.arena;
  if (trialSet() !== "reset-c" || !arena || !arena.stages.includes(stageId) || !scene.textures.exists(PLATE_KEY)) return null;
  const src = scene.textures.get(PLATE_KEY).getSourceImage();
  const w = worldArena();
  if (w) {
    const img = scene.add.image(w.x, camTop, PLATE_KEY).setOrigin(0).setDepth(WIDE_DEPTH).setDisplaySize(w.width, VIEW.height);
    for (const o of parts.backdrop) if (o.depth > WIDE_DEPTH) o.setVisible(false); // the foreground leaves would cover it
    for (const o of parts.tufts) if (o.x >= w.x && o.x <= w.x + w.width) o.setVisible(false);
    const plate: Plate = { img, scale: Math.round(src.width / w.width), wide: true };
    const a = approachPlate(scene, stageId);
    if (a) {
      const ai = scene.add.image(a.x, camTop, APPROACH_KEY).setOrigin(0).setDepth(WIDE_DEPTH).setDisplaySize(a.width, VIEW.height);
      for (const o of parts.tufts) if (o.x >= a.x && o.x <= a.x + a.width) o.setVisible(false);
      plate.approach = { img: ai, scale: Math.round(scene.textures.get(APPROACH_KEY).getSourceImage().width / a.width), wide: true };
    }
    syncPlateFilter(plate);
    return plate;
  }
  const img = scene.add.image(0, 0, PLATE_KEY).setOrigin(0).setScrollFactor(0).setDepth(-20).setDisplaySize(VIEW.width, VIEW.height);
  for (const o of [...parts.backdrop, ...parts.floor, ...parts.tufts]) o.setVisible(false);
  const plate = { img, scale: Math.round(src.width / VIEW.width), wide: false };
  syncPlateFilter(plate);
  return plate;
}

/** Nearest when the render zoom is a whole multiple of the plate's scale, linear otherwise (called every frame: cheap). */
export function syncPlateFilter(plate: Plate): void {
  const z = viewZoom(), mode = z % plate.scale === 0 ? Phaser.Textures.FilterMode.NEAREST : Phaser.Textures.FilterMode.LINEAR;
  // tracked here: with `pixelArt` the source's own scaleMode does not say what the GL texture uses
  if (plate.filter !== mode) { plate.img.texture.setFilter(mode); plate.filter = mode; }
  if (plate.approach) syncPlateFilter(plate.approach);
}

/**
 * The depth for a building that stands on the ground below the floor tiles (the shrine, depth 1): with the approach
 * plate on, just above the plates (below the tufts, 3, and every actor), so it is not painted over; otherwise as given.
 */
export const overPlate = (plate: Plate | null, depth: number): number => (plate?.approach ? Math.max(depth, WIDE_DEPTH + 0.05) : depth);
