import Phaser from "phaser";
import { VIEW, LIGHT } from "../tuning";
import { dirtTile, generatedHeroFrames, groundTile, impactFrame, slash } from "../art";
import { generatedDiepFrames } from "../artDiep";
import { mocGiac } from "../artFoes";
import { MOC_GIAC } from "../data/foes";
import { PLATE_KEY, TRIAL_DIR, trialCanvas, trialManifest, trialSet } from "../core/artTrial";
import { Plate, syncPlateFilter } from "../core/arenaPlate";
import { viewZoom } from "../core/view";
import { text } from "../ui/text";

/**
 * Art-trial review scene (issue #12): candidates beside the frames they would replace, in the real renderer, at native
 * size (one art pixel = one game pixel; the canvas zoom is the integer render scale).
 * - `?arttrial=1`: Batch A.
 * - `?arttrial=reset-c`: the Reset C arena plate at the render resolution (`&arenares=N` for another), with the v0.9
 *   characters and the placeholder boss on it, then the retained Batch B Hero and Diệp, and their provisional keys.
 *
 * ← / → change page (or `&page=N`), B cycles the light (day, night, deep forest, flat grey), the same washes as Stage.
 * Green boxes are hurtboxes, orange ones the attack hitbox on an active frame, the grey line the ground under the feet.
 * Nothing here changes the game: it reads the trial atlases and draws generated frames on the side for comparison.
 */
type Page = { title: string; draw: () => void };
const GREEN = 0x7ee08a, ORANGE = 0xffa040, GROUND = 0x8a8670;
const LIGHTS = ["day", "night", "deep", "flat"] as const;

export class ArtTrialScene extends Phaser.Scene {
  private page = 0;
  private light = 0;
  private layer!: Phaser.GameObjects.Container;
  private pages: Page[] = [];
  private scroll: Phaser.GameObjects.TileSprite[] = [];
  private official = false;
  private groundLine = false;

  constructor() { super("ArtTrial"); }

  private plate: Plate | null = null;

  preload(): void {
    if (trialSet() !== "batch-a") return;
    for (const n of ["far", "shafts", "mid", "near", "front"]) this.load.image(`trialbg:${n}`, `${TRIAL_DIR}/bg/thanhmoc_${n}.png`);
  }

  create(): void {
    const q = new URLSearchParams(location.search);
    this.light = Math.max(0, LIGHTS.indexOf((q.get("light") ?? "day") as (typeof LIGHTS)[number]));
    this.official = q.get("bgset") === "official";
    const hero = generatedHeroFrames(), diep = generatedDiepFrames();
    const gen = (m: Map<string, HTMLCanvasElement>, k: string) => this.canvasKey(`gen:${k}`, m.get(k)!);
    const cand = (atlas: string, frame: string) => this.canvasKey(`cand:${atlas}:${frame}`, trialCanvas(this, atlas, frame)!);

    // hero: generated (top) vs candidate (bottom); the column's key is the clip key the candidate stands in for
    const heroCols = (cols: [string, string][]) => () => this.compare(cols.map(([key, frame]) => ({
      label: `${key} ← ${frame}`, top: gen(hero, key), bottom: cand("hero", frame), w: 72, h: 76, feet: 72,
      body: [31, 28, 10, 44], hit: /^p_aS/.test(key) ? [41, 36, LIGHT[0].reach, 34] : undefined,
    })));
    const diepCols = (cols: [string, string][]) => () => this.compare(cols.map(([key, frame]) => ({
      label: `${key} ← ${frame}`, top: gen(diep, key), bottom: cand("diep", frame), w: 96, h: 80, feet: 76, body: [43, 30, 10, 46],
    })));
    this.pages = trialSet() === "reset-c" ? this.resetCPages(gen, hero, diep) : [
      { title: "Hero (Kiếm Khách) 1/2: idle, run, stop", draw: heroCols([["p_idle0", "idle"], ["p_idle2", "idle_breath"], ["p_run0", "run_3"], ["p_run1", "run_0"], ["p_run2", "run_1"], ["p_run3", "run_2"]]) },
      { title: "Hero (Kiếm Khách) 2/2: light A, jump, dodge, hurt", draw: heroCols([["p_aW1", "attack_windup"], ["p_aS", "attack_strike"], ["p_aR", "attack_recovery"], ["p_apex", "jump"], ["p_d1", "dodge"], ["p_hurt0", "hurt"]]) },
      { title: "Diệp 1/2", draw: diepCols([["d_idle0", "idle"], ["d_run0", "run_0"], ["d_run2", "run_2"], ["d_guard", "ready"], ["d_thrustW", "crouch"]]) },
      { title: "Diệp 2/2", draw: diepCols([["d_thrustA", "thrust"], ["d_thrustR", "recovery"], ["d_sweepW", "sweep_windup"], ["d_hurt", "hurt"], ["d_idle1", "idle_breath"]]) },
      { title: "Mộc Giác: candidate (idle only)", draw: () => this.boss(cand("mocgiac", "idle"), cand("hero", "idle")) },
      { title: "Mộc Giác: generated (mg_idle0)", draw: () => this.boss(this.canvasKey("gen:mg_idle0", mocGiac("idle0").toCanvas()), cand("hero", "idle")) },
      { title: "VFX and terrain", draw: () => this.vfx(cand, hero) },
      { title: "Props (scale against the 48 px hero)", draw: () => this.props(cand) },
      { title: "Parallax (trial layers; O: official)", draw: () => this.parallax(cand) },
    ];
    // `&page=N`: a whole page number in range (1.5 → 1, 100 → the last page, anything else → 1)
    const asked = Math.floor(Number(q.get("page")));
    this.page = Number.isFinite(asked) ? Phaser.Math.Clamp(asked, 1, this.pages.length) - 1 : 0;
    this.layer = this.add.container(0, 0);
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      if (e.code === "ArrowRight" || e.code === "KeyD") this.page = (this.page + 1) % this.pages.length;
      else if (e.code === "ArrowLeft" || e.code === "KeyA") this.page = (this.page + this.pages.length - 1) % this.pages.length;
      else if (e.code === "KeyB") this.light = (this.light + 1) % LIGHTS.length;
      else if (e.code === "KeyO") this.official = !this.official;
      else if (e.code === "KeyG") this.groundLine = !this.groundLine;
      else return;
      this.render();
    });
    this.render();
    (window as unknown as { __artTrialReady?: boolean }).__artTrialReady = true;
  }

  update(_t: number, dt: number): void {
    if (this.plate?.img.active) syncPlateFilter(this.plate);
    for (const [i, ts] of this.scroll.entries()) ts.tilePositionX += (dt / 1000) * 80 * [0.12, 0.2, 0.4, 0.7, 1.15][i];
  }

  private canvasKey(key: string, c: HTMLCanvasElement): string {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, c);
    return key;
  }

  private render(): void {
    this.layer.removeAll(true); this.scroll = [];
    for (const k of this.children.list.slice()) if (k !== this.layer) k.destroy();
    const p = this.pages[this.page];
    this.plate = null;
    if (!p.title.startsWith("Parallax") && !p.title.startsWith("Arena")) this.backdrop();
    p.draw();
    const m = trialManifest();
    text(this, 4, 2, `${this.page + 1}/${this.pages.length}  ${p.title}   light: ${LIGHTS[this.light]}`, { color: "#f6e7a0", bg: "#0b0d11cc", pad: 2, depth: 50 });
    const keys = m?.id === "reset-c" ? "← → page · B light · G ground line" : "← → page · B light · O official layers";
    text(this, VIEW.width - 2, VIEW.height - 2, `TRIAL ${m?.id ?? "?"}: not production art · ${keys}`, { size: 8, color: "#0b0d11", bg: "#f6e7a0", pad: 1, ox: 1, oy: 1, depth: 50 });
  }

  /** The official far layer under the page, with the stage's wash for the chosen light. */
  private backdrop(): void {
    const L = LIGHTS[this.light];
    if (L === "flat") { this.cameras.main.setBackgroundColor("#5a5e62"); return; }
    this.cameras.main.setBackgroundColor(L === "night" ? "#0a0e14" : L === "deep" ? "#0c160e" : "#2f5537");
    if (this.textures.exists("bg:thanhmoc_far")) this.add.image(0, 0, "bg:thanhmoc_far").setOrigin(0).setDepth(-10);
    if (this.textures.exists("bg:thanhmoc_mid")) this.add.image(0, 0, "bg:thanhmoc_mid").setOrigin(0).setDepth(-9);
    if (L === "night") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x070b18, 0.62).setOrigin(0).setDepth(-4.5);
    if (L === "deep") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0a1a10, 0.55).setOrigin(0).setDepth(-4.5);
  }

  private box(x: number, y: number, w: number, h: number, color: number): void {
    this.add.rectangle(x, y, w, h).setOrigin(0).setStrokeStyle(1, color, 0.9).setDepth(20);
  }

  private compare(cols: { label: string; top: string; bottom: string; w: number; h: number; feet: number; body: number[]; hit?: number[] }[]): void {
    const cw = Math.floor((VIEW.width - 8) / cols.length);
    cols.forEach((c, i) => {
      const x0 = 4 + i * cw + Math.floor((cw - c.w) / 2);
      for (const [y0, key, tag] of [[18, c.top, "generated"], [18 + c.h + 30, c.bottom, "candidate"]] as const) {
        this.add.image(x0, y0, key).setOrigin(0).setDepth(10);
        this.add.rectangle(x0 - 4, y0 + c.feet + 1, c.w + 8, 1, GROUND).setOrigin(0).setDepth(9);
        this.box(x0 + c.body[0], y0 + c.body[1], c.body[2], c.body[3], GREEN);
        if (c.hit) this.box(x0 + c.hit[0], y0 + c.hit[1], c.hit[2], c.hit[3], ORANGE);
        text(this, x0 + c.w / 2, y0 + c.h + 1, i === 0 ? `${tag}` : "", { size: 8, color: "#c8c0a8", ox: 0.5, depth: 30 });
      }
      text(this, x0 + c.w / 2, 18 + c.h * 2 + 32, c.label, { size: 8, color: "#f6e7a0", bg: "#0b0d11aa", pad: 1, ox: 0.5, depth: 30, wrap: cw - 2, align: "center" });
    });
  }

  /** The 400×270 boss cell (feet on its last row) with its hurtbox and the antler-sweep hitbox, beside the hero. */
  private boss(key: string, heroKey: string): void {
    const feet = 252, x0 = 70, y0 = feet - 270;
    this.add.image(x0, y0, key).setOrigin(0).setDepth(10);
    this.add.rectangle(0, feet, VIEW.width, 1, GROUND).setOrigin(0).setDepth(9);
    const [bw, bh, bx, by] = MOC_GIAC.body;
    this.box(x0 + bx, y0 + by, bw, bh, GREEN);
    const sweep = MOC_GIAC.moves.find((m) => m.id === "sweep")!.box!; // [ox, w, yFeet, h] from the body's right edge
    this.box(x0 + bx + bw + sweep[0], feet - sweep[2] - sweep[3], sweep[1], sweep[3], ORANGE);
    this.add.image(26, feet - 72 + 1, heroKey).setOrigin(0.5, 0).setDepth(11);
    text(this, 4, 22, "green: hurtbox · orange: antler sweep (active) · hero 48 px for scale", { size: 8, color: "#c8c0a8", bg: "#0b0d11aa", pad: 1, depth: 30 });
  }

  private vfx(cand: (a: string, f: string) => string, _hero: Map<string, HTMLCanvasElement>): void {
    const row = (y: number, label: string) => text(this, 4, y, label, { size: 8, color: "#f6e7a0", bg: "#0b0d11aa", pad: 1, depth: 30 });
    row(22, "slash: generated light 1 / heavy (left) · candidate slash_0–4 (right): 32 px cells, the arcs are smaller than the hitboxes");
    this.add.image(8, 34, this.canvasKey("gen:slash0_1", slash(0, 1).toCanvas())).setOrigin(0);
    this.add.image(70, 30, this.canvasKey("gen:slash2_1", slash(2, 1).toCanvas())).setOrigin(0);
    for (let i = 0; i < 5; i++) this.add.image(150 + i * 36, 40, cand("vfx", `slash_${i}`)).setOrigin(0);
    row(98, "impact: generated 0–2 · candidate impact_1/3/5 (mapped in trial mode) and impact_0/2/4");
    for (let i = 0; i < 3; i++) this.add.image(8 + i * 26, 112, this.canvasKey(`gen:impact${i}`, impactFrame(i).toCanvas())).setOrigin(0);
    for (let i = 0; i < 6; i++) this.add.image(100 + i * 34, 108, cand("vfx", `impact_${i}`)).setOrigin(0);
    row(146, "terrain: generated ground + dirt · candidate tiles, each tiled 6×3 to show the seams");
    const tile = (key: string, x: number, y: number) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) this.add.image(x + i * 16, y + j * 16, key).setOrigin(0); };
    const g = this.canvasKey("gen:ground", groundTile().toCanvas()), d = this.canvasKey("gen:dirt", dirtTile().toCanvas());
    for (let i = 0; i < 6; i++) { this.add.image(8 + i * 16, 160, g).setOrigin(0); this.add.image(8 + i * 16, 176, d).setOrigin(0); this.add.image(8 + i * 16, 192, d).setOrigin(0); }
    ["moss_stone", "stone", "root_moss", "stone_dark"].forEach((f, i) => tile(cand("terrain", f), 112 + (i % 3) * 100, i < 3 ? 160 : 212));
    text(this, 8, 212, "← generated", { size: 8, color: "#c8c0a8", depth: 30 });
  }

  private props(cand: (a: string, f: string) => string): void {
    const names = ["bridge", "ladder", "house", "gate", "shrine", "lantern", "fence", "tree", "rock", "crate"];
    names.forEach((n, i) => {
      const x = 8 + (i % 6) * 78 + (i >= 6 ? 39 : 0), feet = i < 6 ? 112 : 236;
      this.add.image(x, feet - 62, cand("props", n)).setOrigin(0);
      text(this, x + 32, feet + 2, n, { size: 8, color: "#f6e7a0", ox: 0.5, depth: 30 });
      this.add.rectangle(x - 2, feet, 68, 1, GROUND).setOrigin(0);
    });
    for (const feet of [112, 236]) this.add.image(VIEW.width - 22, feet - 73, cand("hero", "idle")).setOrigin(0.5, 0);
  }

  private parallax(cand: (a: string, f: string) => string): void {
    const set = this.official ? "bg:thanhmoc_" : "trialbg:";
    const layers = [["far", -10, 1], ["shafts", -9.5, 0.3], ["mid", -8, 1], ["near", -4.7, 1], ["front", 5, 1]] as const;
    for (const [n, depth, alpha] of layers) {
      if (!this.textures.exists(set + n)) continue;
      this.scroll.push(this.add.tileSprite(0, 0, VIEW.width, VIEW.height, set + n).setOrigin(0).setDepth(depth).setAlpha(alpha));
    }
    const L = LIGHTS[this.light];
    if (L === "night") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x070b18, 0.62).setOrigin(0).setDepth(-4.5);
    if (L === "deep") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0a1a10, 0.55).setOrigin(0).setDepth(-4.5);
    // the lane: the ground line at y = 214, the hero and Diệp running on it
    this.add.rectangle(0, 214, VIEW.width, VIEW.height - 214, 0x2a2a1c).setOrigin(0).setDepth(-3);
    if (!this.anims.exists("trial-hero-run")) {
      this.anims.create({ key: "trial-hero-run", frames: ["run_3", "run_0", "run_1", "run_2"].map((f) => ({ key: cand("hero", f) })), frameRate: 12, repeat: -1 });
      this.anims.create({ key: "trial-diep-run", frames: ["run_0", "run_1", "run_2", "run_3"].map((f) => ({ key: cand("diep", f) })), frameRate: 12, repeat: -1 });
    }
    this.add.sprite(200, 214 + 3, cand("hero", "run_3")).setOrigin(0.5, 1).setDepth(10).play("trial-hero-run");
    this.add.sprite(150, 214 + 3, cand("diep", "run_0")).setOrigin(0.5, 1).setDepth(9.6).play("trial-diep-run");
    text(this, 4, 22, this.official ? "official baked layers (v0.9)" : "trial layers: mirrored repeat, experimental", { size: 8, color: "#f6e7a0", bg: "#0b0d11aa", pad: 1, depth: 50 });
  }

  /* ------------------------------------------------------------------ Reset C */

  private resetCPages(gen: (m: Map<string, HTMLCanvasElement>, k: string) => string, hero: Map<string, HTMLCanvasElement>, diep: Map<string, HTMLCanvasElement>): Page[] {
    const cand = (atlas: string, frame: string) => this.canvasKey(`cand:${atlas}:${frame}`, trialCanvas(this, atlas, frame)!);
    const m = trialManifest()!;
    const pairs = (atlas: string) => Object.entries(m.frames).filter(([, f]) => f.atlas === atlas).map(([k, f]) => [k, f.frame] as [string, string]);
    const heroCols = (cols: [string, string][]) => () => this.compare(cols.map(([key, frame]) => ({
      label: `${key} ← ${frame}`, top: gen(hero, key), bottom: cand("hero-b", frame), w: 72, h: 76, feet: 72,
      body: [31, 28, 10, 44], hit: /^p_aS/.test(key) ? [41, 36, LIGHT[0].reach, 34] : undefined,
    })));
    const diepCols = (cols: [string, string][]) => () => this.compare(cols.map(([key, frame]) => ({
      label: `${key} ← ${frame}`, top: gen(diep, key), bottom: cand("diep-b", frame), w: 96, h: 80, feet: 76, body: [43, 30, 10, 46],
    })));
    const h = pairs("hero-b"), d = pairs("diep-b");
    const v09 = { hero: (i: number) => gen(hero, `p_idle${i}`), diep: (i: number) => gen(diep, `d_idle${i % 2}`), heroN: 6, diepN: 2 };
    const candB = { hero: () => cand("hero-b", "idle"), diep: () => cand("diep-b", "idle"), heroN: 1, diepN: 1 };
    return [
      { title: "Arena plate, as in game", draw: () => this.arena() },
      { title: "Arena + v0.9 cast", draw: () => { this.arena(); this.cast(v09, true); } },
      { title: "Arena + Batch B Hero, Diệp", draw: () => { this.arena(); this.cast(candB, false); } },
      { title: "Hero: v0.9 vs Batch B 1/2", draw: heroCols(h.slice(0, 6)) },
      { title: "Hero: v0.9 vs Batch B 2/2", draw: heroCols(h.slice(6)) },
      { title: "Diệp: v0.9 vs Batch B 1/2", draw: diepCols(d.slice(0, 6)) },
      { title: "Diệp: v0.9 vs Batch B 2/2", draw: diepCols(d.slice(6)) },
    ];
  }

  /** The plate exactly as Stage draws it: screen space, 480×270 view pixels, ground line at y 214. */
  private arena(): void {
    const L = LIGHTS[this.light];
    this.cameras.main.setBackgroundColor("#0b0d11");
    if (!this.textures.exists(PLATE_KEY)) { text(this, 4, 22, "arena plate missing", { color: "#ff8080", depth: 50 }); return; }
    const src = this.textures.get(PLATE_KEY).getSourceImage();
    const img = this.add.image(0, 0, PLATE_KEY).setOrigin(0).setDepth(-20).setDisplaySize(VIEW.width, VIEW.height);
    this.plate = { img, scale: Math.round(src.width / VIEW.width) };
    syncPlateFilter(this.plate);
    if (L === "night") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x070b18, 0.62).setOrigin(0).setDepth(-4.5);
    if (L === "deep") this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0a1a10, 0.55).setOrigin(0).setDepth(-4.5);
    if (this.groundLine) this.add.rectangle(0, 214, VIEW.width, 1, 0xff40ff, 0.8).setOrigin(0).setDepth(40);
    const z = viewZoom();
    text(this, 4, 22, `plate ${src.width}×${src.height} (${this.plate.scale}×) · render zoom ${z} · ${z % this.plate.scale === 0 ? "nearest" : "linear"}${L === "day" ? "" : " · " + L + " wash (approximation)"}`,
      { size: 8, color: "#f6e7a0", bg: "#0b0d11aa", pad: 1, depth: 50 });
  }

  /** Hero and Diệp idling on the lane over a dark trunk, the bright clearing and the right-hand roots; the boss at its post. */
  private cast(c: { hero: (i: number) => string; diep: (i: number) => string; heroN: number; diepN: number }, boss: boolean): void {
    const ground = 214;
    const clip = (key: string, frames: string[], ms: number) => {
      if (this.anims.exists(key)) this.anims.remove(key);
      this.anims.create({ key, frames: frames.map((f) => ({ key: f })), duration: ms * frames.length, repeat: -1 });
    };
    clip("rc-hero", Array.from({ length: c.heroN }, (_, i) => c.hero(i)), 180);
    clip("rc-diep", Array.from({ length: c.diepN }, (_, i) => c.diep(i)), 400);
    for (const x of boss ? [70, 200] : [70, 200, 330, 440]) {
      // where the bodies rest: the hero cell's body ends on row 72, Diệp's on row 76, the boss's on its last row
      this.add.sprite(x, ground - 72, c.hero(0)).setOrigin(0.5, 0).setDepth(10).play("rc-hero");
      this.add.sprite(x - 34, ground - 76, c.diep(0)).setOrigin(0.5, 0).setDepth(9.6).play("rc-diep");
    }
    if (boss) {
      const k = this.canvasKey("gen:mg_idle0", mocGiac("idle0").toCanvas());
      this.add.image(380, ground, k).setOrigin(0.5, 1).setFlipX(true).setDepth(9);
      text(this, 476, 36, "Mộc Giác: v0.9 placeholder (new art pending)", { size: 8, color: "#0b0d11", bg: "#f6e7a0", pad: 1, ox: 1, depth: 50 });
    }
  }
}
