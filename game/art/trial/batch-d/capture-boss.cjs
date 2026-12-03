/**
 * Mộc Giác candidate evidence (issue #12), from the real build, in the Reset C arena:
 *   `?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=<d|d2>` (+ `&arena=wide` unless ARENA=screen).
 *
 * - status.json / status.md: per state, the candidate's frame (with the pack's label) or v0.9, and the moves using it;
 * - stills/: 1× (480×270) for every state reached, 3× (1440×810) as well; crops/ from each 3× still (antlers, head,
 *   torso and rune, legs, cut from the boss's on-screen bounds);
 * - overlay/: 1× stills of every state reached with the game's own debug overlay on (F1): the boss's hurtbox (grey)
 *   and its live attack rectangles (amber: parryable, red: not), as the engine computes them;
 * - boxes/: each state on the review page with the contract's hurtbox and hitbox (1×), and the 16-state sheet (3×);
 * - video/: 3× clips cut from a frame-accurate log of the boss's states and the camera, at **both ends of the camera's
 *   range**: idle and walk at the left end, walk, sweep and charge at the right end (the boss facing right), and
 *   sweep, charge, roots, bleed, stun, the phase-3 bow and down.
 *
 * DEBUG-ASSISTED steps (as in playtest/ci-smoke.cjs), labelled in status.json; each move then runs with its own timings
 * and hitboxes: after a free fight, each move is started once (and a parry stun); the hero is moved to the arena's right
 * end so the camera reaches it; the boss's HP is set to reach phase 2 (bleed) and phase 3 (bow), and a finishing hit
 * brings it down; the hero's HP is held at 60 so the arena stays locked.
 *
 *   GAME_URL=http://localhost:4173/ BOSS=d2 node art/trial/batch-d/capture-boss.cjs
 *
 * OUT=<dir> writes elsewhere (default docs/06-art/review/batch-<d|d2>). FIXTURE=1 serves a flat test atlas instead of
 * the delivered art, to check this script itself: its output is not evidence and is never committed.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");
const png = require("../../png.cjs");

const BOSS = process.env.BOSS || "d";
const SET = { d: "batch-d", d2: "batch-d2" }[BOSS];
if (!SET) { console.error(`BOSS=${BOSS}: d or d2`); process.exit(2); }
const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const OUT = process.env.OUT || path.join(__dirname, `../../../../docs/06-art/review/${SET}`);
const MANIFEST = path.join(__dirname, `../../../public/art/trial/${SET}/trial.json`);
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const ATLAS = manifest.atlases[0];
const WIDE = process.env.ARENA !== "screen";
const Q = `quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&art=reset-c&boss=${BOSS}${WIDE ? "&arena=wide" : ""}`;
const STATES = ["idle0", "idle1", "walk0", "walk1", "walk2", "walk3", "low", "sweep", "rear", "stomp", "charge", "bleed", "bow", "hurt", "stun", "down"];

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

/** FIXTURE=1: a flat 16-cell atlas (one block per cell), to exercise this script without the delivered art. */
async function serveFixture(ctx) {
  if (process.env.FIXTURE !== "1") return;
  const img = png.blank(400 * 16, 270), frames = {};
  STATES.forEach((k, i) => {
    for (let y = 60 + (i % 4) * 10; y < 270; y++) for (let x = 90; x < 300; x++) img.data.set([60 + i * 9, 150, 80 + i * 6, 255], (y * img.w + i * 400 + x) * 4);
    frames[`mg_${k}`] = { frame: { x: i * 400, y: 0, w: 400, h: 270 }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: 400, h: 270 }, sourceSize: { w: 400, h: 270 } };
  });
  const body = png.encode(img), json = JSON.stringify({ frames, meta: { image: `${ATLAS}.png`, size: { w: img.w, h: 270 }, scale: "1" } });
  await ctx.route(`**/art/trial/${SET}/${ATLAS}.png`, (r) => r.fulfill({ status: 200, contentType: "image/png", body }));
  await ctx.route(`**/art/trial/${SET}/${ATLAS}.json`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: json }));
}

const watch = (page, label) => {
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && m.text().includes("art trial"))) errors.push(`${label}: ${m.text()}`); });
};
const ready = (page) => page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
const state = (page) => page.evaluate(() => {
  const s = window.__cuuVuc.scene.getScene("Stage"), b = s.boss, p = s.player;
  return { state: b?.state, x: b?.x, px: p.x, frame: b?.texture.key, engaged: s.engaged, cam: Math.round(s.cameras.main.scrollX) };
});
async function enter(page) { for (let i = 0; i < 60 && !(await state(page)).engaged; i++) await hold(page, "KeyD", 120); }

/** The boss's opaque bounds on screen, in canvas pixels (from its current frame, flip and camera). */
const bossBox = (page) => page.evaluate(() => {
  const g = window.__cuuVuc, s = g.scene.getScene("Stage"), b = s.boss, cam = s.cameras.main, z = cam.zoomX;
  const fr = b.frame, src = fr.source.image, c = document.createElement("canvas"); c.width = fr.cutWidth; c.height = fr.cutHeight;
  const ctx = c.getContext("2d"); ctx.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
  const d = ctx.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  if (b.flipX) [x0, x1] = [c.width - 1 - x1, c.width - 1 - x0];
  const left = b.x - b.displayOriginX - cam.scrollX, top = b.y - b.displayOriginY - cam.scrollY;
  const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
  const X0 = clamp(Math.floor((left + x0) * z), g.canvas.width), X1 = clamp(Math.ceil((left + x1 + 1) * z), g.canvas.width);
  const Y0 = clamp(Math.floor((top + y0) * z), g.canvas.height), Y1 = clamp(Math.ceil((top + y1 + 1) * z), g.canvas.height);
  return { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0, facingLeft: b.flipX };
});

/** Antlers, head, torso (rune) and legs, from the on-screen box. The head is at the front (the side it faces). */
function crops(file, box, tag) {
  if (!box || box.w < 8 || box.h < 8) return [];
  const { x, y, w, h } = box, front = (fw) => (box.facingLeft ? x : x + w - fw);
  const parts = {
    antlers: [x, y, w, Math.round(h * 0.38)],
    head: [front(Math.round(w * 0.42)), y + Math.round(h * 0.12), Math.round(w * 0.42), Math.round(h * 0.45)],
    torso: [x + Math.round(w * 0.22), y + Math.round(h * 0.35), Math.round(w * 0.56), Math.round(h * 0.35)],
    legs: [x, y + Math.round(h * 0.65), w, h - Math.round(h * 0.65)],
  };
  const out = [];
  for (const [name, [cx, cy, cw, ch]] of Object.entries(parts)) {
    const f = path.join(OUT, "crops", `${tag}.${name}.png`);
    try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-vf", `crop=${cw}:${ch}:${cx}:${cy}`, f]); out.push(path.basename(f)); } catch { /* ffmpeg missing */ }
  }
  return out;
}

/** Fight: close in, three light attacks, back off; dodge when it telegraphs. `onState` sees every poll. */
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

/**
 * One scripted session. `kind`: "stills" (1× or 3×, with crops at 3×), "record" (3×, video), "overlay" (1×, F1 on).
 * Returns the frame-by-frame log of the boss (state, frame, move, phase, camera) and the wall-clock start.
 */
async function session(browser, kind, w, h, zoom, report) {
  const tmp = path.join(OUT, "video", "tmp"), record = kind === "record";
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(record ? { recordVideo: { dir: tmp, size: { width: w, height: h } } } : {}) });
  await serveFixture(ctx);
  const page = await ctx.newPage(); watch(page, `${kind}-${zoom}x`);
  const t0 = Date.now();
  await page.goto(url(`${Q}&zoom=${zoom}`)); await ready(page); await page.waitForTimeout(800);
  await page.evaluate(() => {
    const w = window; w.__bl = []; let last = "";
    const tick = () => {
      const s = w.__cuuVuc.scene.getScene("Stage"), b = s?.boss;
      if (b) { const k = `${b.state}|${b.texture.key}|${b.move?.id ?? ""}`; if (k !== last) { w.__bl.push({ t: Date.now(), state: b.state, frame: b.texture.key, move: b.move?.id ?? null, phase: b.phase, cam: Math.round(s.cameras.main.scrollX), flip: b.flipX }); last = k; } }
      // DEBUG-ASSISTED: the hero never falls (hits, knockback and hurt still play), so the arena stays locked
      const p = s?.player; if (p && p.hp < 60) p.hp = 60;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (kind === "overlay") { await page.keyboard.press("F1"); await page.waitForTimeout(100); }
  const dir = kind === "overlay" ? "overlay" : "stills", size = `${zoom}x`, seen = new Set();
  const shoot = async (tag) => {
    const f = path.join(OUT, dir, `${tag}.${size}.png`);
    await page.evaluate(() => window.__cuuVuc.scene.pause("Stage"));
    await page.waitForTimeout(50);
    const box = zoom === 3 ? await bossBox(page) : null;
    await page.screenshot({ path: f });
    await page.evaluate(() => window.__cuuVuc.scene.resume("Stage"));
    if (kind === "stills") report.stills[`${tag}.${size}`] = zoom === 3 ? crops(f, box, `${tag}.${size}`) : [];
  };
  const onState = async (b) => {
    if (record) return;
    // a move started on purpose shows one frame of its tell before its own frame comes up: not a still
    if ((b.state === "tell" || b.state === "active") && /mg_(idle|walk)/.test(b.frame ?? "")) return;
    const right = b.cam >= 470;
    const tag = `${b.state === "tell" || b.state === "active" ? `${b.state}-` : ""}${b.frame}${right ? ".right-end" : ""}`;
    if (b.frame?.startsWith("mg_") && !seen.has(tag)) { seen.add(tag); await shoot(tag); }
  };
  const debug = (fn, arg) => page.evaluate(fn, arg);
  const showcase = async (id) => {
    await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").boss?.state === "idle", null, { timeout: 8000, polling: 16 }).catch(() => {});
    await debug((m) => { const b = window.__cuuVuc.scene.getScene("Stage").boss; if (m === "stun") b.parried(); else b.begin(b.def.moves.find((x) => x.id === m)); }, id);
    for (let i = 0; i < 40; i++) { const b = await state(page); await onState(b); if (b.state === "idle" && i > 4) break; await page.waitForTimeout(80); }
    await page.waitForTimeout(600);
  };
  const watchFor = async (ms) => { const end = Date.now() + ms; while (Date.now() < end) { await onState(await state(page)); await page.waitForTimeout(100); } };

  // left end: the arena locks, the boss idles, the hero backs off and it walks after him; a free fight; each move
  await enter(page); await page.waitForTimeout(300); if (!record) await shoot("arena-locks");
  await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").boss?.state === "idle", null, { timeout: 15000 }).catch(() => {});
  await watchFor(2500);
  await hold(page, "KeyA", 1800); await watchFor(1500);
  await fight(page, 12000, onState);
  await hold(page, "KeyA", 900);
  for (const id of ["sweep", "charge", "roots", "stun"]) await showcase(id);
  // right end (DEBUG-ASSISTED): the hero moved past the boss to the arena's right end; it turns, walks and attacks right
  await debug(() => { const s = window.__cuuVuc.scene.getScene("Stage"); s.player.body.reset(930, s.player.y); s.player.facing = -1; });
  await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").cameras.main.scrollX >= 479, null, { timeout: 8000 }).catch(() => {});
  if (!record) await shoot("camera-right-end");
  await watchFor(4000);
  for (const id of ["sweep", "charge"]) await showcase(id);
  await fight(page, 5000, onState);
  // phase 2 (DEBUG-ASSISTED): bleed; phase 3: the bow; down
  await debug(() => { const b = window.__cuuVuc.scene.getScene("Stage").boss; b.hp = Math.round(b.maxHp * 0.55); });
  await fight(page, 4000, onState);
  await showcase("bleed");
  await debug(() => { const b = window.__cuuVuc.scene.getScene("Stage").boss; b.hp = Math.round(b.maxHp * 0.28); });
  await fight(page, 6000, onState);
  await debug(() => window.__cuuVuc.scene.getScene("Stage").boss.takeHit({ id: 99001, rect: null, damage: 99999, guardBreak: false, poise: 0, direction: 1 }));
  await watchFor(2200);
  const log = await page.evaluate(() => window.__bl);
  console.log(`${kind} ${size}: ${[...seen].join(", ") || "(recording)"}`);
  const video = record ? page.video() : null;
  await ctx.close();
  return { log, t0, webm: video ? await video.path() : null, tmp };
}

(async () => {
  for (const d of ["stills", "crops", "video", "overlay", "boxes"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: GPU_ARGS });
  const report = { set: SET, url: Q, fixture: process.env.FIXTURE === "1", debugAssisted: ["each move started once after a free fight", "hero moved to the arena's right end", "boss HP set to 55% and 28%", "finishing hit", "hero HP held at 60"], installed: null, states: {}, stills: {}, clips: {} };

  // 1. which states are the candidate's: each mg_* texture against the v0.9 generator's frame
  {
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }); await serveFixture(ctx);
    const page = await ctx.newPage(); watch(page, "status");
    const hashes = () => page.evaluate((keys) => {
      const tm = window.__cuuVuc.textures, out = {};
      for (const k of keys) {
        if (!tm.exists(k)) { out[k] = null; continue; }
        const src = tm.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
        const g = c.getContext("2d"); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
        for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } out[k] = h >>> 0;
      }
      return out;
    }, STATES.map((s) => `mg_${s}`));
    await page.goto(url(Q.replace(`&boss=${BOSS}`, "") + "&zoom=1")); await ready(page);
    const v09 = await hashes();
    await page.goto(url(`${Q}&zoom=1`)); await ready(page);
    const now = await hashes();
    const uses = {};
    for (const m of [["idle", ["idle0", "idle1"]], ["walk", ["walk0", "walk1", "walk2", "walk3"]], ["sweep / fury: tell, active, recovery", ["low", "sweep", "low"]],
      ["charge: tell, active", ["low", "charge"]], ["roots: tell, active", ["rear", "stomp"]], ["bleed (phase 2)", ["bleed"]], ["recognition beat (phase 3)", ["bow"]],
      ["hurt", ["hurt"]], ["stun / stagger", ["stun"]], ["defeat", ["down"]]]) for (const st of m[1]) (uses[st] ??= new Set()).add(m[0]);
    for (const st of STATES) {
      const k = `mg_${st}`, cand = now[k] !== v09[k], label = manifest.frames[k]?.kind;
      report.states[k] = { source: cand ? `candidate${label ? ` (${label})` : ""}` : "v0.9 placeholder", usedBy: [...(uses[st] ?? [])] };
    }
    report.installed = Object.values(report.states).every((s) => s.source.startsWith("candidate"));
    await ctx.close();
  }

  // 2. sessions: stills 1× and 3× (crops), the engine overlay at 1×, and a 3× recording cut into clips
  await session(browser, "stills", 480, 270, 1, report);
  await session(browser, "stills", 1440, 810, 3, report);
  await session(browser, "overlay", 480, 270, 1, report);
  const rec = await session(browser, "record", 1440, 810, 3, report);
  {
    const { log, t0, webm, tmp } = rec, sec = (t) => Math.max(0, (t - t0) / 1000);
    const atEnd = (e, end) => (end === "right" ? e.cam >= 470 : end === "left" ? e.cam <= 310 : true);
    // the longest run that starts where `start` holds and lasts while `keep` holds, at the given end of the camera
    const longest = (start, keep, end, pad = 0.4, max = 5) => {
      let best = null;
      log.forEach((e, k) => {
        if (!start(e) || !atEnd(e, end) || (k > 0 && start(log[k - 1]) && keep(log[k - 1]))) return;
        let j = k + 1; while (j < log.length && keep(log[j])) j++;
        const a = sec(e.t) - pad, b = Math.min(a + max, (j < log.length ? sec(log[j].t) : sec(e.t) + 2) + pad);
        if (!best || b - a > best[1] - best[0]) best = [a, b];
      });
      return best;
    };
    const move = (id, end) => longest((e) => e.move === id && e.state === "tell", (e) => e.move === id, end);
    const clips = {
      "idle.left-end": longest((e) => e.state === "idle", (e) => e.state === "idle", "left", 0, 3),
      "walk.left-end": longest((e) => e.frame.startsWith("mg_walk"), (e) => e.frame.startsWith("mg_walk"), "left", 0.2),
      "walk.right-end": longest((e) => e.frame.startsWith("mg_walk"), (e) => e.frame.startsWith("mg_walk"), "right", 0.2),
      "sweep.left-end": move("sweep", "left"), "sweep.right-end": move("sweep", "right"),
      "charge.left-end": move("charge", "left"), "charge.right-end": move("charge", "right"),
      roots: move("roots", "any") ?? move("roots2", "any"), bleed: move("bleed", "any"),
      stun: longest((e) => e.state === "stun", (e) => e.state === "stun", "any"),
      bow: longest((e) => e.frame === "mg_bow", (e) => e.frame === "mg_bow", "any"),
      down: (() => { const e = log.find((x) => x.state === "down"); return e ? [sec(e.t) - 0.4, sec(e.t) + 2.2] : null; })(),
    };
    for (const [name, c] of Object.entries(clips)) {
      if (!c) { report.clips[name] = "not reached"; continue; }
      const mp4 = path.join(OUT, "video", `mocGiac.${name}.mp4`);
      try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", c[0].toFixed(2), "-i", webm, "-t", (c[1] - c[0]).toFixed(2), "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-an", mp4]); report.clips[name] = c.map((v) => +v.toFixed(2)); }
      catch (e) { report.clips[name] = `ffmpeg failed: ${e.message.split("\n")[0]}`; }
    }
    report.log = log.map((e) => ({ ...e, t: +sec(e.t).toFixed(2) }));
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // 3. the review pages: each state on the plate with the contract's boxes (1×), and the 16-state sheet (3×)
  {
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }); await serveFixture(ctx);
    const page = await ctx.newPage(); watch(page, "review");
    for (const st of STATES) {
      await page.goto(url(`arttrial=reset-c&boss=${BOSS}&page=8&state=${st}&zoom=1`));
      await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, "boxes", `mg_${st}.png`) });
    }
    await ctx.close();
    const ctx3 = await browser.newContext({ viewport: { width: 1440, height: 810 } }); await serveFixture(ctx3);
    const p3 = await ctx3.newPage(); watch(p3, "review-3x");
    await p3.goto(url(`arttrial=reset-c&boss=${BOSS}&page=9&zoom=3`));
    await p3.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await p3.waitForTimeout(300);
    await p3.screenshot({ path: path.join(OUT, "boxes", "contact-sheet.3x.png") });
    await ctx3.close();
  }

  await browser.close();
  report.errors = errors;
  fs.writeFileSync(path.join(OUT, "status.json"), JSON.stringify(report, null, 1));
  const md = ["| State | Frame source | Used by |", "|---|---|---|", ...STATES.map((s) => `| \`mg_${s}\` | ${report.states[`mg_${s}`].source} | ${report.states[`mg_${s}`].usedBy.join("; ")} |`)];
  fs.writeFileSync(path.join(OUT, "status.md"), md.join("\n") + "\n");
  console.log(`installed: ${report.installed}; clips: ${Object.entries(report.clips).map(([k, v]) => `${k}${Array.isArray(v) ? "" : ` (${v})`}`).join(", ")}`);
  console.log(errors.length ? `${errors.length} console errors / warnings:\n${errors.slice(0, 10).join("\n")}` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
