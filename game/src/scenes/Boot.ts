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
import { PLATE_KEY, artTrial, artTrialScene, backdropUrl, checkApproachPlate, fallBackFromWorldPlate, installTrial, officialBackdropUrl, preloadTrial, queueTrial } from "../core/artTrial";
import { installCharacterSets, preloadCharacterSets, queueCharacterSets } from "../core/characterSets";

/**
 * Boot: everything the session needs once, before the first screen.
 * 1. **Authored art** (ADR-0011): `public/art/manifest.json` lists atlases exported from Aseprite. Each frame becomes
 *    its own texture under its frame name (a clip key such as `p_run3`); `registerTextures()` skips keys that already
 *    exist, so an authored frame replaces its generated one and anything not yet drawn stays generated.
 *    It also lists `backdrops`: parallax layers baked from vector drafts (game/art/bake.cjs) into `art/bg/`.
 * 2. **Generated greybox art** and the hero's outline textures.
 * 3. **The pixel font** (VT323, Vietnamese glyphs), so no text is drawn in a fallback font.
 * 4. **The save** (and the one-time import of pre-save flags).
 * Art trials (`?art=trial`, `?art=reset-c`, src/core/artTrial.ts; complete character sets `&hero=`, `&diep=`,
 * src/core/characterSets.ts) load candidate files on top, before the generators;
 * without a flag nothing extra is fetched. A candidate backdrop that fails to load falls back to the official layer. The
 * review scene (`?arttrial=…`) opens before the save is touched, and trial runs never migrate legacy data.
 * Then it launches the UI layer and opens the title screen, or the stage directly in quick mode (`?quick=1`, used by
 * the playtest tools: a throwaway save, no title).
 */
export class BootScene extends Phaser.Scene {
  constructor() { super("Boot"); }

  preload(): void { this.load.json("artManifest", "art/manifest.json"); preloadTrial(this); preloadCharacterSets(this); }

  create(): void {
    const manifest = this.cache.json.get("artManifest") as { atlases?: string[]; backdrops?: string[] } | undefined;
    const atlases = manifest?.atlases ?? [], backdrops = manifest?.backdrops ?? [];
    const go = () => void this.finish();
    const trial = queueTrial(this), sets = queueCharacterSets(this);
    if (!atlases.length && !backdrops.length && !trial && !sets) { go(); return; }
    for (const a of atlases) this.load.atlas(`atlas:${a}`, `art/${a}.png`, `art/${a}.json`);
    // Parallax backdrop layers baked from vector drafts (game/art/bake.cjs), each its own texture: `bg:<name>`
    for (const b of backdrops) this.load.image(`bg:${b}`, backdropUrl(b));
    // a trial layer that fails to load: the official one instead (queued into the same load)
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      if (fallBackFromWorldPlate(this, file.key)) return; // a world plate missing or unreadable: the Reset C plate
      const name = file.key.startsWith("bg:") ? file.key.slice(3) : null;
      if (name && file.url !== officialBackdropUrl(name)) { console.warn(`art trial: ${file.url} missing, official layer used`); this.load.image(file.key, officialBackdropUrl(name)); }
    });
    // a complete character set (&hero=, &diep=) goes in before the other trial frames, so it wins over &chars=b
    // an approach plate (&approach=e1a) that did not load or decode is left out (a warning): &arena=e1 as before
    const done = () => { for (const a of atlases) this.split(`atlas:${a}`); checkApproachPlate(this); installCharacterSets(this); installTrial(this); go(); };
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      // a world plate that downloaded but did not decode is dropped without an error event: fall back here too
      if (fallBackFromWorldPlate(this, PLATE_KEY)) { this.load.once(Phaser.Loader.Events.COMPLETE, done); this.load.start(); }
      else done();
    });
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
    // the review scene never touches the save (nor the legacy flags)
    if (artTrialScene()) { this.scene.start("ArtTrial"); return; }
    if (isQuick()) {
      const st = quickStage(), stage = st && STAGES[st] ? st : FIRST_STAGE;
      const sv = newSave("Thử nghiệm", stage);
      if (stage !== FIRST_STAGE) { sv.herbCap = 2; } // arriving later in the Prologue: the two S1 herbs are in the pouch
    }
    else { loadSave(); if (!artTrial()) migrateLegacy(); }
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
