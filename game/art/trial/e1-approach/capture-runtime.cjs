/**
 * E1 approach plate evidence (W1-4b): the approach plate (`&approach=e1a`) beside the E1 plate (`&arena=e1`) in the
 * Mộc Giác test arena, from the real build, at 1× (480×270) and 3× (1440×810), and the same without the approach plate
 * for comparison. Stills only (PNG), from the game as it runs (HUD and key hints included).
 *
 * Shots, per run, at camera scrollX 0, 100, 200 and 300:
 * - s0: the hero walking in from the start (x 60), the key held, before the herbs (x 120, 140): no debug help;
 * - s100, s200, s300: DEBUG-ASSISTED. The arena locks once the hero passes x 330 (the camera then keeps to x 300+), and
 *   walking over the herbs picks them up, so the hero is placed past the herbs (body.reset, short of x 330) and walks a
 *   few steps; then, with the scene paused, the camera stops following and is set to the exact scrollX. Framing only:
 *   nothing of the plates, actors or depths is touched.
 *
 * Files (OUT, default docs/06-art/review/e1-approach/runtime):
 * - stills/s<scrollX>.<e1a|e1>.1x.png: every shot at 1×, with and without the approach plate;
 * - the 3× stills are taken in every run but, to keep the evidence under ~3 MB (about 2 MB each), only written with
 *   ALL3X=1 (stills/s<scrollX>.<e1a|e1>.3x.png); by default only their crops are kept:
 * - crops/*.3x.png: native 3× pixels cut from the 3× stills, unscaled: the shrine and herbs on the painted ground
 *   (scrollX 0), the hero's feet (scrollX 0), the seam at x 300 full height (scrollX 200); `.line` variants draw the
 *   ground line (view y 214, magenta, 1 device px on its top row): DEBUG OVERLAY;
 * - capture.json: per shot the camera scrollX, the plates' world spans, hero x, shrine/herb positions; console errors.
 *
 *   GAME_URL=http://localhost:4197/ node art/trial/e1-approach/capture-runtime.cjs
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4197/";
const OUT = process.env.OUT || path.join(__dirname, "../../../../docs/06-art/review/e1-approach/runtime");
const ALL3X = process.env.ALL3X === "1";
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;
const errors = [], report = {};
const GROUND = 214, SCROLLS = [0, 100, 200, 300];
const crop = (src, dst, x, y, w, h, line) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-vf",
  `crop=${w}:${h}:${x}:${y}${line ? `,drawbox=x=0:y=${GROUND * 3 - y}:w=iw:h=1:color=magenta@1:t=fill` : ""}`, dst]);

(async () => {
  for (const d of ["stills", "crops"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "e1a-capture-"));
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: process.env.GPU === "0" ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=metal", "--ignore-gpu-blocklist"] });
  for (const [run, aq] of [["e1a", "&approach=e1a"], ["e1", ""]]) for (const [size, w, h, zoom] of [["1x", 480, 270, 1], ["3x", 1440, 810, 3]]) {
    for (const scroll of SCROLLS) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const tag = `s${scroll}.${run}.${size}`;
      page.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && m.text().includes("art trial"))) errors.push(`${tag}: ${m.text()}`); });
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&zoom=${zoom}&art=reset-c&arena=e1${aq}`));
      await page.waitForFunction(() => window.__cuuVuc?.scene.getScene("Stage")?.player, null, { timeout: 30000 });
      await page.waitForTimeout(600);
      const px = () => page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").player.x);
      let target;
      if (scroll === 0) target = 88; // walk in from x 60, stop short of the first herb's pick-up range (x 108)
      else {
        // DEBUG-ASSISTED: past the herbs, short of the arena lock (x 330)
        target = Math.min(scroll + 200, 318);
        await page.evaluate((x) => { const s = window.__cuuVuc.scene.getScene("Stage"); s.player.body.reset(x, s.player.y); }, target - 26);
        await page.waitForTimeout(400);
      }
      await page.keyboard.down("KeyD");
      for (let i = 0; i < 100 && (await px()) < target; i++) await page.waitForTimeout(16);
      await page.evaluate((sx) => {
        const s = window.__cuuVuc.scene.getScene("Stage"); window.__cuuVuc.scene.pause("Stage");
        if (sx !== null) { s.cameras.main.stopFollow(); s.cameras.main.setScroll(sx, s.cameras.main.scrollY); }
      }, scroll === 0 ? null : scroll);
      await page.keyboard.up("KeyD");
      await page.waitForTimeout(120);
      const f = path.join(ALL3X || size === "1x" ? path.join(OUT, "stills") : tmp, `${tag}.png`);
      await page.screenshot({ path: f });
      const geo = await page.evaluate(() => {
        const s = window.__cuuVuc.scene.getScene("Stage"), p = s.plate, span = (i) => i && [i.x, i.x + i.displayWidth];
        return { cam: Math.round(s.cameras.main.scrollX), e1: p ? span(p.img) : null, approach: p?.approach ? span(p.approach.img) : null,
          hero: Math.round(s.player.x), engaged: s.engaged, shrine: [s.shrine.x, s.shrine.y, s.shrine.depth], herbs: s.herbs.filter((h) => !h.taken).map((h) => h.img.x) };
      });
      report[tag] = { ...geo, debugAssisted: scroll !== 0 };
      if (size === "3x") {
        const v = (x) => (x - geo.cam) * 3;
        if (scroll === 0) {
          // the shrine (x 220, footprint ~188–252) and the herbs (x 120, 140) on the painted ground; the hero's feet
          crop(f, path.join(OUT, "crops", `shrine-herbs.${run}.3x.png`), v(100), 150 * 3, 160 * 3, 80 * 3);
          crop(f, path.join(OUT, "crops", `shrine-herbs.${run}.line.3x.png`), v(100), 150 * 3, 160 * 3, 80 * 3, true);
          crop(f, path.join(OUT, "crops", `hero-feet.${run}.line.3x.png`), Math.max(0, v(geo.hero - 40)), 170 * 3, 80 * 3, 60 * 3, true);
        }
        if (scroll === 200) crop(f, path.join(OUT, "crops", `seam-x300.${run}.line.3x.png`), v(270), 0, 60 * 3, 270 * 3, true);
      }
      await page.close();
      console.log(`${tag}: cam ${geo.cam}, hero ${geo.hero}, approach ${JSON.stringify(geo.approach)}, herbs ${geo.herbs.join("/")}${geo.engaged ? " ENGAGED" : ""}`);
    }
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, "capture.json"), JSON.stringify({ url: "quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&zoom=<1|3>&art=reset-c&arena=e1[&approach=e1a]", report, errors }, null, 1));
  console.log(errors.length ? `${errors.length} console errors / warnings:\n${errors.join("\n")}` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
