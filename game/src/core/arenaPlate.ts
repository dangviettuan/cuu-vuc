import Phaser from "phaser";
import { VIEW } from "../tuning";
import { viewZoom } from "./view";
import { PLATE_KEY, trialManifest, trialSet } from "./artTrial";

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
 */
export interface Plate { img: Phaser.GameObjects.Image; scale: number; filter?: number }

/** Put the plate behind the stage and hide `replaced`, if this is the trial's arena and the plate loaded. */
export function addArenaPlate(scene: Phaser.Scene, stageId: string, replaced: Phaser.GameObjects.Components.Visible[]): Plate | null {
  const arena = trialManifest()?.arena;
  if (trialSet() !== "reset-c" || !arena || !arena.stages.includes(stageId) || !scene.textures.exists(PLATE_KEY)) return null;
  const tex = scene.textures.get(PLATE_KEY), src = tex.getSourceImage();
  const img = scene.add.image(0, 0, PLATE_KEY).setOrigin(0).setScrollFactor(0).setDepth(-20).setDisplaySize(VIEW.width, VIEW.height);
  for (const o of replaced) o.setVisible(false);
  const plate = { img, scale: Math.round(src.width / VIEW.width) };
  syncPlateFilter(plate);
  return plate;
}

/** Nearest when the render zoom is a whole multiple of the plate's scale, linear otherwise (called every frame: cheap). */
export function syncPlateFilter(plate: Plate): void {
  const z = viewZoom(), mode = z % plate.scale === 0 ? Phaser.Textures.FilterMode.NEAREST : Phaser.Textures.FilterMode.LINEAR;
  // tracked here: with `pixelArt` the source's own scaleMode does not say what the GL texture uses
  if (plate.filter !== mode) { plate.img.texture.setFilter(mode); plate.filter = mode; }
}
