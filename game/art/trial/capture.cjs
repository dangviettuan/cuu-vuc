/**
 * Before/after evidence for an art trial (issue #12), from the real build:
 * - the scenes of the issue #12 review (+ Diệp's training and the trail), each **before** (`?kit=kiem`) and
 *   **after** (`?kit=kiem&art=trial`), at 1440×810 (render zoom 3, an integer scale) and at native 480×270 (zoom 1);
 *   a few also **after-bg** (`&artbg=1`, the experimental backdrop);
 * - Mộc Giác in combat: stills taken while the boss is telegraphing and while its attack is active, and a recording
 *   of the fight (webm → mp4 with ffmpeg if it is installed), before and after;
 * - the review scene's pages (`?arttrial=1`) in day, night and deep-forest light.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   GAME_URL=http://localhost:4173/ node art/trial/capture.cjs
 *
 * The kit is Kiếm Khách in both runs, because the candidate hero carries a sword: the other classes keep their art.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const OUT = path.join(__dirname, "../../../docs/06-art/review/batch-a");
const SCENES = [
  ["prologue-s1", "prologue-s1"], ["prologue-s4-afternoon", "prologue-s4"], ["prologue-s7-night", "prologue-s7"],
  ["ch1-mocthanh-village", "ch1-mocthanh"], ["ch1-training-diep", "ch1-training"], ["ch1-trail", "ch1-trail"], ["ch1-deep", "ch1-deep"],
  ["ch1-boss-docDang", "ch1-boss-docDang"], ["ch1-boss-mocGiac", "ch1-boss-mocGiac"], ["ch1-boss-hung", "ch1-boss-hung"],
];
const WITH_BG = new Set(["prologue-s1", "ch1-deep", "ch1-boss-mocGiac"]);
const VARIANTS = { before: "", after: "&art=trial", "after-bg": "&art=trial&artbg=1" };

function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;
const errors = [];
const watch = (page, label) => {
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${label}: ${m.text()}`); });
};
const ready = (page) => page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
const walk = async (page, ms) => { await page.keyboard.down("KeyD"); await page.waitForTimeout(ms); await page.keyboard.up("KeyD"); };
const boss = (page) => page.evaluate(() => {
  const s = window.__cuuVuc.scene.getScene("Stage"), b = s.boss, p = s.player;
  return b ? { state: b.state, x: b.x, px: p.x, hp: b.hp, frame: b.texture.key, pframe: p.texture.key } : null;
});

/** Walk into the arena and fight: close in, three light attacks, back off; dodge when the boss telegraphs. */
async function fight(page, ms, onState) {
  const end = Date.now() + ms;
  let held = 0;
  while (Date.now() < end) {
    const b = await boss(page);
    if (!b) { await walk(page, 200); continue; }
    if (onState) await onState(b);
    // once it is awake, stand off for a few seconds first, so it idles (its idle is the only candidate frame)
    if (b.state !== "dormant" && held < 25) { held++; await page.waitForTimeout(200); continue; }
    const d = b.x - b.px;
    if (b.state === "tell" && Math.abs(d) < 200) { await page.keyboard.press("ShiftLeft"); await page.waitForTimeout(120); continue; }
    if (Math.abs(d) > 90) { const k = d > 0 ? "KeyD" : "KeyA"; await page.keyboard.down(k); await page.waitForTimeout(160); await page.keyboard.up(k); continue; }
    for (let i = 0; i < 3; i++) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(170); }
    await page.waitForTimeout(120);
  }
}

(async () => {
  for (const d of ["scenes", "native", "boss", "review"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

  const only = process.env.ONLY; // "scenes", "boss" or "review": one part only
  // 1. scenes, before / after, at 1440×810 (zoom 3) and 480×270 (zoom 1)
  for (const [vw, vh, zoom, dir] of only && only !== "scenes" ? [] : [[1440, 810, 3, "scenes"], [480, 270, 1, "native"]]) {
    const page = await browser.newPage({ viewport: { width: vw, height: vh } }); watch(page, dir);
    for (const [name, stage] of SCENES) for (const [v, q] of Object.entries(VARIANTS)) {
      if (v === "after-bg" && !WITH_BG.has(name)) continue;
      await page.goto(url(`quick=1&stage=${stage}&kit=kiem&zoom=${zoom}${q}`)); await ready(page); await page.waitForTimeout(1500);
      await walk(page, 1200); await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(OUT, dir, `${name}.${v}.png`) });
      console.log(`${dir}/${name}.${v}.png`);
    }
    await page.close();
  }

  // 2. Mộc Giác in combat: stills on tell / active (first of each move), and a recording
  for (const v of only && only !== "boss" ? [] : ["before", "after"]) {
    for (const f of fs.readdirSync(path.join(OUT, "boss"))) if (f.startsWith(`${v}.`)) fs.unlinkSync(path.join(OUT, "boss", f));
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir: path.join(OUT, "boss", "tmp"), size: { width: 960, height: 540 } } });
    const page = await ctx.newPage(); watch(page, `boss-${v}`);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&zoom=2${VARIANTS[v]}`)); await ready(page); await page.waitForTimeout(1200);
    // the boss's own idle, in the arena: walk in until it wakes, then wait (checked every frame) for an idle frame
    for (let i = 0; i < 40 && (await boss(page))?.state !== "idle"; i++) await walk(page, 150);
    const idle = await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").boss?.texture.key.startsWith("mg_idle"), null, { timeout: 30000, polling: "raf" }).then(() => true, () => false);
    if (idle) await page.screenshot({ path: path.join(OUT, "boss", `${v}.idle.mg_idle.png`) });
    const seen = new Set();
    await fight(page, 40000, async (b) => {
      // one walking frame, then each move's tell and active frames
      if (!(["tell", "active"].includes(b.state) || b.frame === "mg_walk0")) return;
      const tag = `${b.state}-${b.frame}`;
      if (seen.has(tag)) return; seen.add(tag);
      await page.screenshot({ path: path.join(OUT, "boss", `${v}.${b.state}.${b.frame}.png`) });
    });
    const video = page.video(); await ctx.close();
    const webm = await video.path(), mp4 = path.join(OUT, "boss", `mocGiac-fight.${v}.mp4`);
    try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "36", "-an", mp4]); fs.unlinkSync(webm); }
    catch { fs.renameSync(webm, mp4.replace(/\.mp4$/, ".webm")); }
    console.log(`boss/${v}: ${[...seen].join(", ")}`);
  }
  fs.rmSync(path.join(OUT, "boss", "tmp"), { recursive: true, force: true });

  // 3. the review scene
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); watch(page, "review");
  for (const light of only && only !== "review" ? [] : ["day", "night", "deep"]) for (let n = 1; n <= 9; n++) {
    if (light !== "day" && ![1, 2, 3, 5, 9].includes(n)) continue;
    await page.goto(url(`arttrial=1&page=${n}&light=${light}&zoom=2`));
    await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(n === 9 ? 1500 : 300);
    await page.screenshot({ path: path.join(OUT, "review", `page${n}.${light}.png`) });
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "capture-errors.json"), JSON.stringify(errors, null, 1));
  console.log(errors.length ? `${errors.length} console errors (capture-errors.json)` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
