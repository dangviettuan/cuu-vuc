/**
 * Environment E1 evidence (issue #12): the E1 plate in world space over the Mộc Giác arena (`&arena=e1`), from the real
 * build, at 1× (480×270) and 3× (1440×810), with the Batch D2 boss (`&boss=d2`) and with the v0.9 boss. Stills only.
 *
 * - approach: before the arena locks, the camera short of x 300, so the plate's left edge (where the v0.9 backdrop
 *   still shows) is in view;
 * - left-end / right-end: the locked camera at scrollX 300 and 480 (the right end reached by moving the hero there:
 *   DEBUG-ASSISTED, framing only);
 * - defeat: after a finishing hit (DEBUG-ASSISTED) the arena unlocks and the camera reaches scrollX 500: the plate's
 *   right edge, x 980, is the stage's end;
 * - feet: magnified crops of the hero's and the boss's feet on the painted floor (3×);
 * - floor: the review page with the y 214 ground line over the plate, at both ends.
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/environment-e1/capture-env.cjs
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const OUT = process.env.OUT || path.join(__dirname, "../../../../docs/06-art/review/environment-e1");
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;
const errors = [], report = {};

(async () => {
  for (const d of ["stills", "feet", "floor"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: process.env.GPU === "0" ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=metal", "--ignore-gpu-blocklist"] });
  for (const [boss, bq] of [["d2", "&boss=d2"], ["v09", ""]]) for (const [size, w, h, zoom] of [["1x", 480, 270, 1], ["3x", 1440, 810, 3]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on("pageerror", (e) => errors.push(`${boss}-${size}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && m.text().includes("art trial"))) errors.push(`${boss}-${size}: ${m.text()}`); });
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&zoom=${zoom}&art=reset-c&arena=e1${bq}`));
    await page.waitForFunction(() => window.__cuuVuc?.scene.getScene("Stage")?.player, null, { timeout: 30000 });
    await page.waitForTimeout(600);
    const cam = () => page.evaluate(() => Math.round(window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX));
    const still = async (name) => {
      await page.evaluate(() => window.__cuuVuc.scene.pause("Stage")); await page.waitForTimeout(60);
      const f = path.join(OUT, "stills", `${name}.${boss}.${size}.png`); await page.screenshot({ path: f });
      const geo = await page.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage"), p = s.plate; return { cam: Math.round(s.cameras.main.scrollX), plate: p ? [p.img.x, p.img.x + p.img.displayWidth] : null, hero: Math.round(s.player.x), boss: Math.round(s.boss.x) }; });
      await page.evaluate(() => window.__cuuVuc.scene.resume("Stage"));
      report[`${name}.${boss}.${size}`] = geo; return { f, geo };
    };
    // approach: walk until the plate's left edge (world 300) is about a third into the view
    for (let i = 0; i < 40 && (await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").player.x)) < 260; i++) { await page.keyboard.down("KeyD"); await page.waitForTimeout(100); await page.keyboard.up("KeyD"); }
    await still("approach");
    for (let i = 0; i < 60 && !(await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").engaged)); i++) { await page.keyboard.down("KeyD"); await page.waitForTimeout(120); await page.keyboard.up("KeyD"); }
    await page.waitForTimeout(900);
    const left = await still("left-end");
    if (zoom === 3) {
      // feet: the hero's on the painted floor (view x ±40 around him, the ground line ±20)
      const hx = (left.geo.hero - left.geo.cam) * 3;
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", left.f, "-vf", `crop=240:120:${Math.max(0, hx - 120)}:${214 * 3 - 70},scale=720:360:flags=neighbor`, path.join(OUT, "feet", `hero.left-end.${boss}.png`)]);
    }
    await page.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage"); s.player.body.reset(930, s.player.y); s.player.facing = -1; s.player.hp = Math.max(s.player.hp, 60); });
    await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX >= 479, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const right = await still("right-end");
    if (zoom === 3) {
      const bx = (right.geo.boss - right.geo.cam) * 3;
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", right.f, "-vf", `crop=420:120:${Math.max(0, Math.min(1440 - 420, bx - 210))}:${214 * 3 - 70},scale=1260:360:flags=neighbor`, path.join(OUT, "feet", `boss.right-end.${boss}.png`)]);
    }
    // defeat: the arena unlocks, the camera goes to the stage's end
    await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").boss.takeHit({ id: 99001, rect: null, damage: 99999, guardBreak: false, poise: 0, direction: 1 }));
    await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX >= 499, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(500);
    await still("defeat");
    console.log(`${boss} ${size}: approach cam ${report[`approach.${boss}.${size}`].cam}, left ${report[`left-end.${boss}.${size}`].cam}, right ${report[`right-end.${boss}.${size}`].cam}, defeat ${report[`defeat.${boss}.${size}`].cam}`);
    await page.close();
  }
  // the floor line over the plate (review page, y 214 in magenta), at both ends
  for (const pan of ["left", "right"]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
    await page.goto(url(`arttrial=reset-c&arena=e1&page=2&ground=1&pan=${pan}&zoom=3`));
    await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, "floor", `ground-line.${pan}.3x.png`) });
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "capture.json"), JSON.stringify({ report, errors }, null, 1));
  console.log(errors.length ? `${errors.length} console errors / warnings:\n${errors.join("\n")}` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
