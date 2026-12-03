/**
 * Reset C evidence (issue #12), from the real build, in the Mộc Giác test arena (`?quick=1&stage=ch1-boss-mocGiac`):
 * - stills, **before** (v0.9 art), **after** (`&art=reset-c`) and **after-chars** (`&art=reset-c&chars=b`), at 1×
 *   (480×270, render zoom 1), 3× (1440×810, zoom 3) and 4× (1920×1080, zoom 4): the hero standing in the arena as it
 *   locks ("idle", the boss not yet awake), then the boss's first telegraph and active frames ("tell", "active");
 * - a recording of the fight for each variant at 3× (webm → mp4 with ffmpeg if installed), with the camera's range;
 * - the plate alone (review page 1) at each plate resolution against render zoom 3 and 4, with magnified crops;
 * - the review scene's pages (`?arttrial=reset-c`);
 * - the arena-wide plate (`&arena=wide`) at 1× and 3×, with the camera at each end of the locked arena (the right end is
 *   reached by moving the hero there directly: DEBUG-ASSISTED, for framing only).
 *
 *   npm run build && npx vite preview --port 4173 &
 *   GAME_URL=http://localhost:4173/ node art/trial/reset-c/capture.cjs        (ONLY=stills|video|res|review|wide: one part)
 *
 * Runs Chromium on the machine's GPU (`GPU=0`: SwiftShader, as in CI). Kiếm Khách in every run.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const OUT = path.join(__dirname, "../../../../docs/06-art/review/reset-c");
const VARIANTS = { before: "", after: "&art=reset-c", "after-chars": "&art=reset-c&chars=b" };
const SIZES = { "1x": [480, 270, 1], "3x": [1440, 810, 3], "4x": [1920, 1080, 4] };
const only = process.env.ONLY;
const part = (p) => !only || only === p;

function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const GPU_ARGS = process.env.GPU === "0" ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=metal", "--ignore-gpu-blocklist"];
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;
const errors = [];
const watch = (page, label) => {
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${label}: ${m.text()}`); });
};
const ready = (page) => page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
const state = (page) => page.evaluate(() => {
  const s = window.__cuuVuc.scene.getScene("Stage"), b = s.boss, p = s.player;
  return { state: b?.state, x: b?.x, px: p.x, frame: b?.texture.key, engaged: s.engaged, cam: Math.round(s.cameras.main.scrollX), plate: !!s.plate };
});
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };

/** Walk in until the arena locks; returns once engaged. */
async function enter(page) {
  for (let i = 0; i < 60 && !(await state(page)).engaged; i++) await hold(page, "KeyD", 120);
}

/** Fight: close in, three light attacks, back off; dodge when the boss telegraphs. `onState` sees every poll. */
async function fight(page, ms, onState) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const b = await state(page);
    if (onState && (await onState(b)) === "stop") return;
    if (!b.state || b.state === "dormant") { await page.waitForTimeout(100); continue; }
    const d = b.x - b.px;
    if (b.state === "tell" && Math.abs(d) < 200) { await page.keyboard.press("ShiftLeft"); await page.waitForTimeout(120); continue; }
    if (Math.abs(d) > 90) { await hold(page, d > 0 ? "KeyD" : "KeyA", 160); continue; }
    for (let i = 0; i < 3; i++) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(170); }
    await page.waitForTimeout(120);
  }
}

(async () => {
  for (const d of ["stills", "video", "res", "review"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: GPU_ARGS });
  const report = { gpu: process.env.GPU !== "0", stills: {}, video: {} };

  // 1. stills: idle as the arena locks, then the first tell and active frames of the boss
  for (const [size, [w, h, zoom]] of part("stills") ? Object.entries(SIZES) : []) for (const [v, q] of Object.entries(VARIANTS)) {
    const page = await browser.newPage({ viewport: { width: w, height: h } }); watch(page, `${v}-${size}`);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&zoom=${zoom}&seed=7${q}`)); await ready(page); await page.waitForTimeout(800);
    await enter(page); await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, "stills", `${v}.${size}.idle.png`) });
    const got = [];
    await fight(page, 25000, async (b) => {
      if ((b.state === "tell" || b.state === "active") && !got.includes(b.state)) {
        got.push(b.state);
        await page.screenshot({ path: path.join(OUT, "stills", `${v}.${size}.${b.state}.png`) });
      }
      return got.length === 2 ? "stop" : undefined;
    });
    report.stills[`${v}.${size}`] = { plate: (await state(page)).plate, frames: got };
    console.log(`stills ${v}.${size}: ${got.join(", ")}`);
    await page.close();
  }

  // 2. recordings at 3×, with the camera's horizontal range over the fight
  for (const [v, q] of part("video") ? Object.entries(VARIANTS) : []) {
    const tmp = path.join(OUT, "video", "tmp");
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, recordVideo: { dir: tmp, size: { width: 1440, height: 810 } } });
    const page = await ctx.newPage(); watch(page, `video-${v}`);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&zoom=3&seed=7${q}`)); await ready(page); await page.waitForTimeout(800);
    await enter(page);
    const cams = [], states = new Set();
    await fight(page, 35000, async (b) => { cams.push(b.cam); if (b.state) states.add(b.state); });
    const video = page.video(); await ctx.close();
    const webm = await video.path(), mp4 = path.join(OUT, "video", `mocGiac-fight.${v}.mp4`);
    try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "30", "-an", mp4]); fs.unlinkSync(webm); }
    catch { fs.renameSync(webm, mp4.replace(/\.mp4$/, ".webm")); }
    fs.rmSync(tmp, { recursive: true, force: true });
    report.video[v] = { camScrollX: [Math.min(...cams), Math.max(...cams)], states: [...states] };
    console.log(`video ${v}: camera scrollX ${Math.min(...cams)}…${Math.max(...cams)}, states ${[...states].join(" ")}`);
  }

  // 3. the plate at each resolution, against render zoom 3 and 4 (review page 1: no characters, nothing moves)
  for (const [zoom, w, h] of part("res") ? [[3, 1440, 810], [4, 1920, 1080]] : []) {
    const page = await browser.newPage({ viewport: { width: w, height: h } }); watch(page, `res-z${zoom}`);
    for (const res of [1, 2, 3, 4]) {
      await page.goto(url(`arttrial=reset-c&page=1&zoom=${zoom}&arenares=${res}`));
      await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(300);
      const full = path.join(OUT, "res", `zoom${zoom}.plate${res}x.png`);
      await page.screenshot({ path: full });
      // the treehouse and lanterns (view x 40…160, y 60…150), magnified to 960 px wide, nearest
      try {
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", full, "-vf", `crop=${120 * zoom}:${90 * zoom}:${40 * zoom}:${60 * zoom},scale=960:720:flags=neighbor`, path.join(OUT, "res", `zoom${zoom}.plate${res}x.crop.png`)]);
      } catch { /* ffmpeg missing: full frames only */ }
    }
    await page.close();
  }

  // 4. the review scene
  for (const [n, light] of part("review") ? [[1, "day"], [2, "day"], [3, "day"], [4, "day"], [5, "day"], [6, "day"], [7, "day"], [2, "night"], [3, "night"], [3, "deep"]] : []) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } }); watch(page, "review");
    await page.goto(url(`arttrial=reset-c&page=${n}&light=${light}&zoom=3`));
    await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, "review", `page${n}.${light}.png`) });
    await page.close();
  }

  // 5. the arena-wide plate, the camera at each end of the arena
  for (const [size, [w, h, zoom]] of part("wide") ? Object.entries(SIZES).filter(([k]) => k !== "4x") : []) {
    fs.mkdirSync(path.join(OUT, "wide"), { recursive: true });
    const page = await browser.newPage({ viewport: { width: w, height: h } }); watch(page, `wide-${size}`);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&zoom=${zoom}&seed=7&art=reset-c&arena=wide`)); await ready(page); await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, "wide", `approach.${size}.png`) }); // before the arena: the plate's left edge
    await enter(page); await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, "wide", `left-end.${size}.png`) });
    // DEBUG-ASSISTED: the hero moved to the arena's right end so the camera reaches it (framing only)
    await page.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage"); s.player.body.reset(930, s.player.y); s.player.facing = -1; });
    await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX >= 479, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(300);
    const cam = await page.evaluate(() => Math.round(window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX));
    await page.screenshot({ path: path.join(OUT, "wide", `right-end.${size}.png`) });
    console.log(`wide ${size}: right end at scrollX ${cam}`);
    await page.close();
  }

  await browser.close();
  if (!only) fs.writeFileSync(path.join(OUT, "capture.json"), JSON.stringify({ ...report, errors }, null, 1));
  console.log(errors.length ? `${errors.length} console errors:\n${errors.join("\n")}` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
