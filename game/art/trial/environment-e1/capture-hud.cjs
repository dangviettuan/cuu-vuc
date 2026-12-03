/**
 * HUD prototype evidence (issue #12): the default HUD and `&hud=compact` / `&hud=fade` (art trial only) with the Batch D2
 * boss standing at the view's left, where its crown meets the counters; and `compact` for all five kits at 1× (the
 * class pips, the Ngự Linh debt bar, the Cơ Sư parts, the Mạch Ấn icon). DEBUG-ASSISTED, framing only: the boss and the
 * hero are placed, then the stage is paused.
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/environment-e1/capture-hud.cjs
 */
const { chromium } = require("playwright-core");
const fs = require("fs"), path = require("path");
const OUT = process.env.OUT || path.join(__dirname, "../../../../docs/06-art/review/environment-e1/hud");
const URL0 = process.env.GAME_URL || "http://localhost:4173/";
function chromiumPath() { const base = path.join(process.env.HOME, "Library/Caches/ms-playwright"); const dirs = fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort(); const d = path.join(base, dirs[dirs.length - 1]); return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell"); }
(async () => {
  const b = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
  const shot = async (name, q, w, h, zoom, kit = "kiem") => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${URL0}${URL0.includes("?") ? "&" : "?"}quick=1&stage=ch1-boss-mocGiac&kit=${kit}&seed=7&zoom=${zoom}&art=reset-c&boss=d2&arena=e1${q}`);
    await p.waitForFunction(() => window.__cuuVuc?.scene.getScene("Stage")?.player, null, { timeout: 30000 });
    for (let i = 0; i < 60 && !(await p.evaluate(() => window.__cuuVuc.scene.getScene("Stage").engaged)); i++) { await p.keyboard.down("KeyD"); await p.waitForTimeout(120); await p.keyboard.up("KeyD"); }
    await p.waitForTimeout(1500);
    // DEBUG-ASSISTED, for the framing only: the boss stood at the view's left edge, idle, the hero to its right
    await p.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage"), bo = s.boss, cam = s.cameras.main;
      s.player.body.reset(cam.scrollX + 330, s.player.y); bo.body.reset(cam.scrollX + 120, bo.y); bo.facing = 1; });
    await p.waitForTimeout(700);
    await p.evaluate(() => window.__cuuVuc.scene.pause("Stage"));
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${OUT}/${name}.png` });
    console.log(name, errs.length ? errs : "ok");
    await p.close();
  };
  for (const [m, q] of [["default", ""], ["compact", "&hud=compact"], ["fade", "&hud=fade"]]) await shot(`${m}.3x`, q, 1440, 810, 3);
  for (const kit of ["prologue", "kiem", "anh", "linh", "co"]) await shot(`compact.${kit}.1x`, "&hud=compact", 480, 270, 1, kit);
  await shot("default.kiem.1x", "", 480, 270, 1);
  await b.close();
})();
