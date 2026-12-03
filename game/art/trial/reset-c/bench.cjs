/**
 * Reset C performance: what the arena plate costs, against the v0.9 arena, at each render zoom and plate resolution.
 * Each configuration runs in a fresh browser: load the Mộc Giác test arena, walk in, fight for `SECS` seconds (the same
 * scripted fight as capture.cjs, `seed=7`), and measure
 * - frame time: every requestAnimationFrame delta over the fight (p50, p95, p99, max, frames over 20 ms), and the
 *   Stage's own update time (its `frameMs`);
 * - memory: resident memory of the whole browser (every Chromium process, GPU process included) after the fight, the
 *   JS heap, and the decoded size of every texture (width × height × 4, the plate on its own);
 * - load: navigation to the stage being ready (the plate is fetched and decoded in Boot).
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/reset-c/bench.cjs > bench.json
 *
 * `UNCAPPED=1` lifts vsync and the frame-rate limit (frame time = the work, not the 60 Hz cadence).
 * `GPU=0` runs SwiftShader (as CI does) instead of the machine's GPU. Absolute numbers depend on the machine; compare
 * the rows with each other.
 */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const SECS = Number(process.env.SECS || 15);
const GPU = process.env.GPU !== "0";
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort();
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
// UNCAPPED=1: no vsync or frame-rate limit, so the frame time is the work itself (the headroom), not the 60 Hz cadence
const UNCAPPED = process.env.UNCAPPED === "1";
const ARGS = [...(GPU ? ["--use-angle=metal", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--enable-precise-memory-info",
  ...(UNCAPPED ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])];
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;

/** Resident memory (KB) of a process and all its descendants. */
function treeRss(pid) {
  const rows = execSync("ps -A -o pid=,ppid=,rss=").toString().trim().split("\n").map((l) => l.trim().split(/\s+/).map(Number));
  const kids = new Map();
  for (const [p, pp] of rows) { if (!kids.has(pp)) kids.set(pp, []); kids.get(pp).push(p); }
  const rss = new Map(rows.map(([p, , r]) => [p, r]));
  let total = 0; const todo = [pid];
  while (todo.length) { const p = todo.pop(); total += rss.get(p) || 0; todo.push(...(kids.get(p) || [])); }
  return total;
}
const pct = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];

async function run(zoom, res) {
  const [w, h] = [480 * zoom, 270 * zoom];
  // a tag on the command line finds this browser's process (and from it the whole tree) for the memory reading
  const tag = `--bench-tag=${process.pid}-${zoom}-${res}-${Date.now()}`;
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: [...ARGS, tag] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  const t0 = Date.now();
  await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&kit=kiem&zoom=${zoom}&seed=7${res ? `&art=reset-c&arenares=${res}` : ""}`));
  await page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 60000 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(800);
  const st = () => page.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage"), b = s.boss; return { engaged: s.engaged, state: b?.state, x: b?.x, px: s.player.x }; });
  for (let i = 0; i < 60 && !(await st()).engaged; i++) { await page.keyboard.down("KeyD"); await page.waitForTimeout(120); await page.keyboard.up("KeyD"); }
  // sample every frame from here on
  await page.evaluate(() => {
    const w = window; w.__bench = { d: [], stage: [] }; let last = performance.now();
    const tick = (t) => { w.__bench.d.push(t - last); last = t; w.__bench.stage.push(w.__cuuVuc.scene.getScene("Stage").frameMs); w.__benchRaf = requestAnimationFrame(tick); };
    w.__benchRaf = requestAnimationFrame(tick);
  });
  const end = Date.now() + SECS * 1000;
  while (Date.now() < end) {
    const b = await st();
    if (!b.state || b.state === "dormant") { await page.waitForTimeout(100); continue; }
    const d = b.x - b.px;
    if (b.state === "tell" && Math.abs(d) < 200) { await page.keyboard.press("ShiftLeft"); await page.waitForTimeout(120); continue; }
    if (Math.abs(d) > 90) { const k = d > 0 ? "KeyD" : "KeyA"; await page.keyboard.down(k); await page.waitForTimeout(160); await page.keyboard.up(k); continue; }
    for (let i = 0; i < 3; i++) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(170); }
  }
  const m = await page.evaluate(() => {
    const w = window; cancelAnimationFrame(w.__benchRaf);
    const g = w.__cuuVuc, s = g.scene.getScene("Stage");
    let tex = 0, plate = 0;
    for (const k of g.textures.getTextureKeys()) {
      const src = g.textures.get(k).getSourceImage(); if (!src || !src.width) continue;
      const b = src.width * src.height * 4; tex += b; if (k === "trial:arena") plate = b;
    }
    const gl = g.renderer.gl, dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
    return { d: w.__bench.d.slice(5), stage: w.__bench.stage.slice(5), heap: performance.memory?.usedJSHeapSize ?? null, tex, plate,
      plateOn: !!s.plate, canvas: [g.canvas.width, g.canvas.height], gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : String(g.renderer.type) };
  });
  const root = execSync("ps -A -o pid=,command=").toString().split("\n").find((l) => l.includes(tag) && !/--type=/.test(l));
  const rssKB = root ? treeRss(Number(root.trim().split(/\s+/)[0])) : NaN;
  await browser.close();
  const d = m.d.slice().sort((a, b) => a - b), stage = m.stage.slice().sort((a, b) => a - b);
  const r1 = (x) => Math.round(x * 100) / 100, MB = (b) => Math.round((b / 1048576) * 10) / 10;
  return {
    zoom, plate: res ? `${res}x` : "none (v0.9)", plateOn: m.plateOn, canvas: m.canvas.join("×"), frames: d.length,
    frameMs: { p50: r1(pct(d, 0.5)), p95: r1(pct(d, 0.95)), p99: r1(pct(d, 0.99)), max: r1(d[d.length - 1]), over20: d.filter((x) => x > 20).length },
    stageUpdateMs: { p50: r1(pct(stage, 0.5)), p95: r1(pct(stage, 0.95)) },
    memoryMB: { browserRss: MB(rssKB * 1024), jsHeap: m.heap ? MB(m.heap) : null, textures: MB(m.tex), plate: MB(m.plate) },
    loadMs, errors, gpu: m.gpu,
  };
}

(async () => {
  const configs = process.env.CONFIGS ? JSON.parse(process.env.CONFIGS)
    : [[1, 0], [1, 1], [1, 4], [2, 0], [2, 2], [3, 0], [3, 3], [3, 4], [4, 0], [4, 3], [4, 4]];
  const rows = [];
  for (const [zoom, res] of configs) {
    const r = await run(zoom, res); rows.push(r);
    console.error(`zoom ${zoom} plate ${r.plate.padEnd(11)} frame p50 ${r.frameMs.p50} p95 ${r.frameMs.p95} p99 ${r.frameMs.p99} max ${r.frameMs.max} >20ms ${r.frameMs.over20}/${r.frames} · rss ${r.memoryMB.browserRss} MB · tex ${r.memoryMB.textures} MB · load ${r.loadMs} ms`);
  }
  console.log(JSON.stringify({ gpu: GPU, uncapped: UNCAPPED, secs: SECS, at: new Date().toISOString(), rows }, null, 1));
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
