import Phaser from "phaser";
import { registerTextures } from "../art";
import { registerVillageTextures } from "../artVillage";
import { registerDiepTextures } from "../artDiep";
import { registerFoeTextures } from "../artFoes";
import { registerCh1Textures } from "../artCh1";
import { buildOutlines } from "../outline";
import { loadSave, migrateLegacy, newSave } from "../core/save";
import { isQuick, quickStage } from "../core/mode";
import { FIRST_STAGE, STAGES } from "../data/stages";
import { loadFont } from "../ui/text";
import { artTrialScene, backdropUrl, installTrial, preloadTrial, queueTrial } from "../core/artTrial";

/**
 * Boot: everything the session needs once, before the first screen.
 * 1. **Authored art** (ADR-0011): `public/art/manifest.json` lists atlases exported from Aseprite. Each frame becomes
 *    its own texture under its frame name (a clip key such as `p_run3`); `registerTextures()` skips keys that already
 *    exist, so an authored frame replaces its generated one and anything not yet drawn stays generated.
 *    It also lists `backdrops`: parallax layers baked from vector drafts (game/art/bake.cjs) into `art/bg/`.
 * 2. **Generated greybox art** and the hero's outline textures.
 * 3. **The pixel font** (VT323, Vietnamese glyphs), so no text is drawn in a fallback font.
 * 4. **The save** (and the one-time import of pre-save flags).
 * Art trials (`?art=trial`, src/core/artTrial.ts) load candidate atlases on top, before the generators; without the
 * flag nothing extra is fetched.
 * Then it launches the UI layer and opens the title screen, or the stage directly in quick mode (`?quick=1`, used by
 * the playtest tools: a throwaway save, no title).
 */
export class BootScene extends Phaser.Scene {
  constructor() { super("Boot"); }

  preload(): void { this.load.json("artManifest", "art/manifest.json"); preloadTrial(this); }

  create(): void {
    const manifest = this.cache.json.get("artManifest") as { atlases?: string[]; backdrops?: string[] } | undefined;
    const atlases = manifest?.atlases ?? [], backdrops = manifest?.backdrops ?? [];
    const go = () => void this.finish();
    const trial = queueTrial(this);
    if (!atlases.length && !backdrops.length && !trial) { go(); return; }
    for (const a of atlases) this.load.atlas(`atlas:${a}`, `art/${a}.png`, `art/${a}.json`);
    // Parallax backdrop layers baked from vector drafts (game/art/bake.cjs), each its own texture: `bg:<name>`
    for (const b of backdrops) this.load.image(`bg:${b}`, backdropUrl(b));
    this.load.once(Phaser.Loader.Events.COMPLETE, () => { for (const a of atlases) this.split(`atlas:${a}`); installTrial(this); go(); });
    this.load.start();
  }

  private async finish(): Promise<void> {
    registerTextures(this);
    registerVillageTextures(this);
    registerDiepTextures(this);
    registerFoeTextures(this);
    registerCh1Textures(this);
    buildOutlines(this, "p_");
    buildOutlines(this, "d_", [10, 14, 12, 220]); // Diệp keeps a silhouette over any ground, like him
    await loadFont();
    if (isQuick()) {
      const st = quickStage(), stage = st && STAGES[st] ? st : FIRST_STAGE;
      const sv = newSave("Thử nghiệm", stage);
      if (stage !== FIRST_STAGE) { sv.herbCap = 2; } // arriving later in the Prologue: the two S1 herbs are in the pouch
    }
    else { loadSave(); migrateLegacy(); }
    if (artTrialScene()) { this.scene.start("ArtTrial"); return; }
    this.scene.launch("UI");
    if (isQuick()) this.scene.start("Stage", { mode: "quick" });
    else this.scene.start("Title");
  }

  /** One canvas texture per atlas frame, restoring Aseprite's trim so the feet stay at the cell's anchor. */
  private split(key: string): void {
    if (!this.textures.exists(key)) return;
    const tex = this.textures.get(key);
    for (const name of tex.getFrameNames()) {
      if (this.textures.exists(name)) continue;
      const fr = tex.get(name);
      const c = document.createElement("canvas");
      c.width = fr.realWidth; c.height = fr.realHeight;
      c.getContext("2d")!.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, fr.x, fr.y, fr.cutWidth, fr.cutHeight);
      this.textures.addCanvas(name, c);
    }
  }
}
