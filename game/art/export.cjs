/**
 * Exports the game's current art for review, to docs/06-art/review/ (or --out):
 * - sprites/<group>.png: contact sheets of every sprite texture the game registers (generated or authored), at ×3
 *   (×2 over 100 px, ×1 over 200 px),
 *   grouped by key prefix, each frame labelled with its key;
 * - backdrop/: the baked parallax layers, and the vector draft and pixel bake previews (art/bake.cjs);
 * - scenes/<stage>.png: the running game at 1440×900 (render zoom 3), one shot per stage listed below.
 *
 *   GAME_URL=http://localhost:4173/ node art/export.cjs [--out dir]
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const ROOT = path.join(__dirname, "..");
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg("out", path.join(ROOT, "..", "docs", "06-art", "review")));
const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const SCENES = [
  ["title", null], ["prologue-s1", "prologue-s1"], ["prologue-s4-afternoon", "prologue-s4"], ["prologue-s7-night", "prologue-s7"],
  ["ch1-mocthanh-village", "ch1-mocthanh"], ["ch1-deep", "ch1-deep"], ["ch1-boss-docDang", "ch1-boss-docDang"],
  ["ch1-boss-mocGiac", "ch1-boss-mocGiac"], ["ch1-boss-hung", "ch1-boss-hung"],
];
/** Key prefix → sheet name. Keys that match none go to "world" (props, tiles, buildings). */
const GROUPS = [
  [/^p_/, "hero"],
  [/^(d_|v_|op_)/, "people"],
  [/^(boar_|rboar_|f_|deer_|cat_|pod_|piglet)/, "foes"],
  [/^(nanh_|hung_|dd_|mg_|giant_|net)/, "bosses"],
  [/^(slash|dust|spark|impact|ring|mote|leaf|gust|ward|bolt|trap_|spore|mach_|tuft|split_)/, "fx"],
];

function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const b64 = (s) => Buffer.from(s.split(",")[1], "base64");

(async () => {
  for (const d of ["sprites", "backdrop", "scenes"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // 1. sprites
  const u = new URL(URL0); u.searchParams.set("quick", "1");
  await page.goto(u.toString()); await page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 20000 });
  const keys = await page.evaluate(() => window.__cuuVuc.textures.getTextureKeys().filter((k) => !/^(__|bg:|atlas:)/.test(k) && !/_outline$|^ol_/.test(k)));
  const groups = {};
  for (const k of keys) { const g = (GROUPS.find(([re]) => re.test(k)) || [null, "world"])[1]; (groups[g] ||= []).push(k); }
  for (const [g, ks] of Object.entries(groups)) {
    const url = await page.evaluate(async ({ ks }) => {
      const tm = window.__cuuVuc.textures, S = 3, PAD = 10, LABEL = 14, MAXW = 1800;
      const items = ks.map((k) => { const img = tm.get(k).getSourceImage(), m = Math.max(img.width, img.height), s = m > 200 ? 1 : m > 100 ? 2 : S; return { k, img, w: img.width * s, h: img.height * s }; }).filter((i) => i.w > 0 && i.h > 0);
      // shelf packing in key order
      let x = PAD, y = PAD, row = 0; const pos = [];
      for (const it of items) {
        const cw = Math.max(it.w, 90);
        if (x + cw > MAXW) { x = PAD; y += row + LABEL + PAD; row = 0; }
        pos.push([x, y]); x += cw + PAD; row = Math.max(row, it.h);
      }
      const H = y + row + LABEL + PAD, W = MAXW + PAD;
      const c = new OffscreenCanvas(W, H), g = c.getContext("2d");
      g.fillStyle = "#2a2f36"; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false;
      g.font = "11px monospace"; g.fillStyle = "#c9d1d9";
      items.forEach((it, i) => {
        const [px, py] = pos[i];
        g.fillStyle = "#353b44"; g.fillRect(px, py, Math.max(it.w, 90), it.h);
        g.drawImage(it.img, px, py, it.w, it.h);
        g.fillStyle = "#c9d1d9"; g.fillText(it.k, px, py + it.h + 11);
      });
      const blob = await c.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await blob.arrayBuffer());
      let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return "data:image/png;base64," + btoa(s);
    }, { ks });
    fs.writeFileSync(path.join(OUT, "sprites", `${g}.png`), b64(url));
    console.log(`sprites/${g}.png  ${ks.length} frames`);
  }

  // 2. backdrop
  const bgDir = path.join(ROOT, "public", "art", "bg"), draftDir = path.join(ROOT, "art", "draft", "out");
  for (const f of fs.readdirSync(bgDir)) fs.copyFileSync(path.join(bgDir, f), path.join(OUT, "backdrop", f));
  for (const f of ["preview_draft.png", "preview_pixel.png"]) if (fs.existsSync(path.join(draftDir, f))) fs.copyFileSync(path.join(draftDir, f), path.join(OUT, "backdrop", f));
  console.log("backdrop/  layers and previews");

  // 3. scenes
  for (const [name, stage] of SCENES) {
    const su = new URL(URL0);
    if (stage) { su.searchParams.set("quick", "1"); su.searchParams.set("stage", stage); }
    await page.goto(su.toString()); await page.waitForTimeout(3000);
    if (stage) { for (let i = 0; i < 12; i++) { await page.keyboard.down("KeyD"); await page.waitForTimeout(100); } await page.keyboard.up("KeyD"); await page.waitForTimeout(900); }
    await page.screenshot({ path: path.join(OUT, "scenes", `${name}.png`) });
    console.log(`scenes/${name}.png`);
  }
  await browser.close();
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
