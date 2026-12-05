import Phaser from "phaser";
import { BootScene } from "./scenes/Boot";
import { TitleScene } from "./scenes/Title";
import { ArtTrialScene } from "./scenes/ArtTrial";
import { NameEntryScene } from "./scenes/NameEntry";
import { StageScene } from "./scenes/Stage";
import { UIScene } from "./scenes/UI";
import { setWeapon } from "./art";
import { setVolume, unlockAudio } from "./sfx";
import { music, setMusicVolume } from "./music";
import { input } from "./core/input";
import { onSettings, settings } from "./core/settings";
import { SAVE_KEY, save } from "./core/save";
import { patchCameras, setViewZoom } from "./core/view";
import { KIT, VIEW, WORLD } from "./tuning";
import { CHARACTER_KINDS, HERO_WEAPONS, characterContract, characterSetInstalled, requiredKeys } from "./core/characterSets";

// ADR-0008 / ADR-0009: Phaser 4, 480×270 logical resolution, pixel art.
// Renderer: WebGL when the browser supports it, otherwise Canvas (AUTO). Tint-based effects have Canvas fallbacks (render.ts).
// `?renderer=canvas` or `?renderer=webgl` forces one, for testing. `?kit=kiem` loads the Kiếm Khách kit (ADR-0010).
// `?quick=1` skips the title (playtest tools); `?seed=N` makes the boss's choices reproducible.
const forced = new URLSearchParams(location.search).get("renderer");
setWeapon(KIT.weapon);
input.setBindings(settings().bindings);
setVolume(settings().volume);
setMusicVolume(settings().music);

patchCameras();
const game = new Phaser.Game({
  type: forced === "canvas" ? Phaser.CANVAS : forced === "webgl" ? Phaser.WEBGL : Phaser.AUTO,
  parent: "game",
  width: VIEW.width,
  height: VIEW.height,
  backgroundColor: "#0b0d11",
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: WORLD.gravity }, debug: false } },
  // UI last: it updates after the stage and draws on top of every scene.
  scene: [BootScene, TitleScene, NameEntryScene, StageScene, UIScene, ArtTrialScene],
});

// Input: gamepads are polled before any scene updates; presses are cleared after all of them (src/core/input.ts).
game.events.on(Phaser.Core.Events.PRE_STEP, () => input.poll());
game.events.on(Phaser.Core.Events.POST_STEP, () => input.endStep());

// Audio needs a user gesture: unlock it from the first real key, click or touch.
for (const ev of ["keydown", "pointerdown", "touchstart"]) window.addEventListener(ev, () => unlockAudio(), { capture: true });

/**
 * Scaling. The canvas is drawn at VIEW × zoom device pixels and every camera zooms by `zoom` (core/view.ts), so text is
 * rasterised at full resolution while each art pixel stays a whole number of device pixels.
 * "Pixel-perfect" (default): the largest whole-number zoom that fits the window, letterboxed, shown 1:1 on the
 * screen's device pixels. Otherwise: the next zoom up, fitted to the window (pixels may shimmer as the camera moves).
 */
/** `?zoom=N` caps the render zoom (the playtest harness runs at 1: software rendering in CI can't keep 60 fps at more). */
const maxZoom = Number(new URLSearchParams(location.search).get("zoom")) || Infinity;
function applyScale(): void {
  const sm = game.scale, dpr = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height) * dpr; // device px per art px
  const perfect = settings().pixelPerfect;
  const z = Math.max(1, Math.min(maxZoom, perfect ? Math.floor(fit + 1e-6) : Math.ceil(fit - 1e-6)));
  const mode = perfect ? Phaser.Scale.NONE : Phaser.Scale.FIT;
  if (sm.scaleMode !== mode) sm.scaleMode = mode;
  if (sm.width !== VIEW.width * z || sm.height !== VIEW.height * z) sm.setGameSize(VIEW.width * z, VIEW.height * z);
  setViewZoom(z);
  if (perfect) sm.setZoom(1 / dpr);
  else { sm.setZoom(1); sm.refresh(); }
}
game.events.once(Phaser.Core.Events.READY, applyScale);
window.addEventListener("resize", applyScale);
onSettings((s) => { setVolume(s.volume); setMusicVolume(s.music); applyScale(); });

// Exposed for automated smoke tests and console debugging.
(window as unknown as { __cuuVuc: Phaser.Game }).__cuuVuc = game;
(window as unknown as { __cuuVucSave: typeof save }).__cuuVucSave = save;
(window as unknown as { __cuuVucSaveKey: string }).__cuuVucSaveKey = SAVE_KEY;
(window as unknown as { __cuuVucMusic: typeof music }).__cuuVucMusic = music;
// Read-only: the keys and frame contract a complete character set must meet (game/art/trial/validate-atlas.cjs).
(window as unknown as { __cuuVucCharacterSets: object }).__cuuVucCharacterSets = { kinds: CHARACTER_KINDS, weapons: HERO_WEAPONS, required: requiredKeys, contract: characterContract, installed: characterSetInstalled };
