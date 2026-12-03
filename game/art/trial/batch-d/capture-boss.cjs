/**
 * Batch D evidence (issue #12): the Mộc Giác candidate in the Reset C arena, from the real build
 * (`?quick=1&stage=ch1-boss-mocGiac&kit=kiem&art=reset-c&boss=d`, plus `&arena=wide` with ARENA=wide).
 *
 * - status.json / status.md: for each of the 16 `mg_*` states, whether the frame is the candidate's (and how the pack
 *   labels it: drawn, derived, placeholder) or the v0.9 one, and which moves use it;
 * - stills at 1× (480×270) and 3× (1440×810): the boss idle as the arena locks, then its first telegraph and active
 *   frame, and the first frame of every other state it reaches in the fight;
 * - close-up crops of each still (3×), from the frame's opaque bounds as drawn on screen: antlers (top band), head
 *   (front of the top half), torso and rune (middle), legs (bottom band);
 * - a recorded 3× session cut into clips from a frame-accurate log of the boss's states: idle, walk, sweep, charge,
 *   roots (rear and stomp), bleed, the phase-3 bow, down; and the whole session. Needs ffmpeg. Three DEBUG-ASSISTED
 *   steps set the boss's HP to reach phase 2, phase 3 and the defeat (see below).
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/batch-d/capture-boss.cjs
 *
 * OUT=<dir> writes elsewhere (default docs/06-art/review/batch-d). FIXTURE=1 serves a flat test atlas instead of the
 * delivered art, to check this script itself: its output is not evidence and is never committed.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");
const png = require("../../png.cjs");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const OUT = process.env.OUT || path.join(__dirname, "../../../../docs/06-art/review/batch-d");
const MANIFEST = path.join(__dirname, "../../../public/art/trial/batch-d/trial.json");
const Q = `quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&art=reset-c&boss=d${process.env.ARENA === "wide" ? "&arena=wide" : ""}`;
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

/** FIXTURE=1: a flat 16-cell atlas (one block per cell), to exercise this script before the art exists. */
async function serveFixture(ctx) {
  if (process.env.FIXTURE !== "1") return;
  const img = png.blank(400 * 16, 270), frames = {};
  STATES.forEach((k, i) => {
    for (let y = 60 + (i % 4) * 10; y < 270; y++) for (let x = 90; x < 300; x++) img.data.set([60 + i * 9, 150, 80 + i * 6, 255], (y * img.w + i * 400 + x) * 4);
    frames[`mg_${k}`] = { frame: { x: i * 400, y: 0, w: 400, h: 270 }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: 400, h: 270 }, sourceSize: { w: 400, h: 270 } };
  });
  const body = png.encode(img), json = JSON.stringify({ frames, meta: { image: "mocgiac-batch-d.png", size: { w: img.w, h: 270 }, scale: "1" } });
  await ctx.route("**/art/trial/batch-d/mocgiac-batch-d.png", (r) => r.fulfill({ status: 200, contentType: "image/png", body }));
  await ctx.route("**/art/trial/batch-d/mocgiac-batch-d.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: json }));
}

const watch = (page, label) => {
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && m.text().includes("batch-d"))) errors.push(`${label}: ${m.text()}`); });
};
const ready = (page) => page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
const state = (page) => page.evaluate(() => {
  const s = window.__cuuVuc.scene.getScene("Stage"), b = s.boss, p = s.player;
  return { state: b?.state, x: b?.x, px: p.x, frame: b?.texture.key, engaged: s.engaged };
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
  const canvasW = g.canvas.width, canvasH = g.canvas.height;
  const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
  const X0 = clamp(Math.floor((left + x0) * z), canvasW), X1 = clamp(Math.ceil((left + x1 + 1) * z), canvasW);
  const Y0 = clamp(Math.floor((top + y0) * z), canvasH), Y1 = clamp(Math.ceil((top + y1 + 1) * z), canvasH);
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

(async () => {
  for (const d of ["stills", "crops", "video"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: GPU_ARGS });
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const report = { url: Q, fixture: process.env.FIXTURE === "1", installed: null, states: {}, stills: {}, clips: {} };

  // 1. which states are the candidate's: compare each mg_* texture with the v0.9 generator's frame
  {
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }); await serveFixture(ctx);
    const page = await ctx.newPage(); watch(page, "status");
    const hashes = async () => page.evaluate((keys) => {
      const tm = window.__cuuVuc.textures, out = {};
      for (const k of keys) {
        if (!tm.exists(k)) { out[k] = null; continue; }
        const src = tm.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
        const g = c.getContext("2d"); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
        for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } out[k] = h >>> 0;
      }
      return out;
    }, STATES.map((s) => `mg_${s}`));
    await page.goto(url(Q.replace("&boss=d", "") + "&zoom=1")); await ready(page);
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
    report.installed = Object.values(report.states).some((s) => s.source.startsWith("candidate"));
    await ctx.close();
  }

  // 2. one scripted session per size: stills of the first frame of every state it reaches (3×: with crops), and at 3×
  //    a recording cut into clips. The fight is played with the keyboard. DEBUG-ASSISTED steps (as in
  //    playtest/ci-smoke.cjs) reach what a short random fight may not: after the free fight, each move is started once
  //    on purpose (sweep, charge, roots; a parry stun), the boss's HP is set to 55% (phase 2) and its bleed started,
  //    then 28% (phase 3: the bow), then a finishing hit (down). The hero never falls (HP held at 60). Each move then
  //    runs with its own timings and hitboxes; only which move comes next is chosen.
  for (const [size, w, h, zoom] of [["1x", 480, 270, 1], ["3x", 1440, 810, 3]]) {
    const record = zoom === 3, tmp = path.join(OUT, "video", "tmp");
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(record ? { recordVideo: { dir: tmp, size: { width: w, height: h } } } : {}) });
    await serveFixture(ctx);
    const page = await ctx.newPage(); watch(page, `session-${size}`);
    const tVideo0 = Date.now();
    await page.goto(url(`${Q}&zoom=${zoom}`)); await ready(page); await page.waitForTimeout(800);
    // every change of the boss's state, frame or move, stamped with the wall clock (the video's clock)
    await page.evaluate(() => {
      const w = window; w.__bl = []; let last = "";
      const tick = () => {
        const b = w.__cuuVuc.scene.getScene("Stage")?.boss;
        if (b) { const k = `${b.state}|${b.texture.key}|${b.move?.id ?? ""}`; if (k !== last) { w.__bl.push({ t: Date.now(), state: b.state, frame: b.texture.key, move: b.move?.id ?? null, phase: b.phase }); last = k; } }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const seen = new Set();
    const shoot = async (tag) => {
      const f = path.join(OUT, "stills", `${tag}.${size}.png`);
      await page.evaluate(() => window.__cuuVuc.scene.pause("Stage"));
      await page.waitForTimeout(50);
      const box = await bossBox(page);
      await page.screenshot({ path: f });
      await page.evaluate(() => window.__cuuVuc.scene.resume("Stage"));
      report.stills[`${tag}.${size}`] = zoom === 3 ? crops(f, box, `${tag}.${size}`) : [];
    };
    const onState = async (b) => {
      const tag = b.state === "tell" || b.state === "active" ? `${b.state}-${b.frame}` : b.frame;
      // a move started on purpose shows one frame of its tell before its own frame comes up: not a still
      if ((b.state === "tell" || b.state === "active") && /mg_(idle|walk)/.test(b.frame ?? "")) return;
      if (b.frame?.startsWith("mg_") && !seen.has(tag)) { seen.add(tag); await shoot(tag); }
    };
    // DEBUG-ASSISTED: the hero never falls (HP held at 60 or more every frame; hits, knockback and hurt still play), so
    // the arena stays locked and every move is shown in the fight it belongs to
    await page.evaluate(() => { const keep = () => { const p = window.__cuuVuc.scene.getScene("Stage")?.player; if (p && p.hp < 60) p.hp = 60; requestAnimationFrame(keep); }; requestAnimationFrame(keep); });
    const heal = async () => {};
    const debug = (expr, arg) => page.evaluate(expr, arg);
    await enter(page); await page.waitForTimeout(300); await shoot("arena-locks");
    // idle: stand once it is awake; then back off so it walks after him
    await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").boss?.state === "idle", null, { timeout: 15000 }).catch(() => {});
    await onState(await state(page)); await page.waitForTimeout(2500);
    await hold(page, "KeyA", 1800); for (let i = 0; i < 12; i++) { await onState(await state(page)); await page.waitForTimeout(120); }
    // DEBUG-ASSISTED: start one move now (once the boss is free to act), let it play out with its own timings
    const showcase = async (id) => {
      await page.waitForFunction(() => ["idle", "walk"].includes(window.__cuuVuc.scene.getScene("Stage").boss?.state) || window.__cuuVuc.scene.getScene("Stage").boss?.state === "recover", null, { timeout: 8000, polling: 50 }).catch(() => {});
      await page.waitForFunction(() => window.__cuuVuc.scene.getScene("Stage").boss?.state === "idle", null, { timeout: 8000, polling: 16 }).catch(() => {});
      await debug((m) => { const b = window.__cuuVuc.scene.getScene("Stage").boss; if (m === "stun") b.parried(); else b.begin(b.def.moves.find((x) => x.id === m)); }, id);
      for (let i = 0; i < 40; i++) { const b = await state(page); await onState(b); if (b.state === "idle" && i > 4) break; await page.waitForTimeout(80); }
      await heal(); await page.waitForTimeout(600);
    };
    // phase 1: a free fight, then each move on purpose
    for (let i = 0; i < 2; i++) { await fight(page, 7000, onState); await heal(); }
    await hold(page, "KeyA", 900);
    for (const id of ["sweep", "charge", "roots", "stun"]) await showcase(id);
    // phase 2 (DEBUG-ASSISTED): bleed
    await debug(() => { const b = window.__cuuVuc.scene.getScene("Stage").boss; b.hp = Math.round(b.maxHp * 0.55); });
    await fight(page, 5000, onState); await heal();
    await showcase("bleed");
    // phase 3: the recognition beat (DEBUG-ASSISTED)
    await debug(() => { const b = window.__cuuVuc.scene.getScene("Stage").boss; b.hp = Math.round(b.maxHp * 0.28); });
    await fight(page, 6000, onState); await heal();
    // down (DEBUG-ASSISTED finishing hit)
    await debug(() => window.__cuuVuc.scene.getScene("Stage").boss.takeHit({ id: 99001, rect: null, damage: 99999, guardBreak: false, poise: 0, direction: 1 }));
    for (let i = 0; i < 14; i++) { await onState(await state(page)); await page.waitForTimeout(150); }
    const log = await page.evaluate(() => window.__bl);
    console.log(`session ${size}: ${[...seen].join(", ")}`);
    const video = record ? page.video() : null; await ctx.close();
    if (!video) continue;
    // clips: each from the log, padded; the video's clock starts at the context's first page
    const sec = (t) => Math.max(0, (t - tVideo0) / 1000);
    const first = (pred) => log.findIndex(pred);
    // from the entry i0 to the first entry after it matching `pred`, padded, at most `max` seconds
    const span = (i0, pred, pad = 0.4, max = 5) => { if (i0 < 0) return null; let i1 = log.findIndex((e, i) => i > i0 && pred(e)); if (i1 < 0) i1 = log.length - 1; const a = sec(log[i0].t) - pad; return [a, Math.min(a + max, sec(log[i1].t) + pad)]; };
    // the longest time the move played out (a phase change can cut one short)
    const moveClip = (id) => {
      let best = null;
      log.forEach((e, k) => {
        if (e.move !== id || e.state !== "tell" || (k > 0 && log[k - 1].move === id)) return;
        const c = span(k, (x) => x.move !== id);
        if (c && (!best || c[1] - c[0] > best[1] - best[0])) best = c;
      });
      return best;
    };
    const clips = {
      idle: (() => { const i = first((e) => e.state === "idle"); return i < 0 ? null : [sec(log[i].t), sec(log[i].t) + 2.5]; })(),
      walk: (() => { const i = first((e) => e.frame.startsWith("mg_walk")); return span(i, (e) => !e.frame.startsWith("mg_walk"), 0.2); })(),
      sweep: moveClip("sweep") ?? moveClip("fury"), charge: moveClip("charge"), roots: moveClip("roots") ?? moveClip("roots2"),
      bleed: moveClip("bleed"),
      stun: (() => { const i = first((e) => e.state === "stun"); return span(i, (e) => e.state !== "stun"); })(),
      bow: (() => { const i = first((e) => e.frame === "mg_bow"); return span(i, (e) => e.frame !== "mg_bow"); })(),
      down: (() => { const i = first((e) => e.state === "down"); return i < 0 ? null : [sec(log[i].t) - 0.4, sec(log[i].t) + 2.5]; })(),
    };
    const webm = await video.path();
    for (const [name, c] of Object.entries(clips)) {
      if (!c) { report.clips[name] = "not reached"; continue; }
      const mp4 = path.join(OUT, "video", `mocGiac.${name}.mp4`);
      try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", c[0].toFixed(2), "-i", webm, "-t", (c[1] - c[0]).toFixed(2), "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-an", mp4]); report.clips[name] = c.map((v) => +v.toFixed(2)); }
      catch (e) { report.clips[name] = `ffmpeg failed: ${e.message.split("\n")[0]}`; }
    }
    // the whole session too
    try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "32", "-an", path.join(OUT, "video", "mocGiac.session.mp4")]); } catch { /* ffmpeg missing */ }
    report.log = log.map((e) => ({ ...e, t: +sec(e.t).toFixed(2) }));
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // 3. the review pages: each state on the plate with its hurtbox (and hitbox when active), and the 16-state sheet
  {
    fs.mkdirSync(path.join(OUT, "boxes"), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }); await serveFixture(ctx);
    const page = await ctx.newPage(); watch(page, "review");
    for (const st of STATES) {
      await page.goto(url(`arttrial=reset-c&boss=d&page=8&state=${st}&zoom=1`));
      await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, "boxes", `mg_${st}.png`) });
    }
    await ctx.close();
    const ctx3 = await browser.newContext({ viewport: { width: 1440, height: 810 } }); await serveFixture(ctx3);
    const p3 = await ctx3.newPage(); watch(p3, "review-3x");
    await p3.goto(url("arttrial=reset-c&boss=d&page=9&zoom=3"));
    await p3.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 }); await p3.waitForTimeout(300);
    await p3.screenshot({ path: path.join(OUT, "boxes", "contact-sheet.3x.png") });
    await ctx3.close();
  }

  await browser.close();
  report.errors = errors;
  fs.writeFileSync(path.join(OUT, "status.json"), JSON.stringify(report, null, 1));
  const md = ["| State | Frame source | Used by |", "|---|---|---|", ...STATES.map((s) => `| \`mg_${s}\` | ${report.states[`mg_${s}`].source} | ${report.states[`mg_${s}`].usedBy.join("; ")} |`)];
  fs.writeFileSync(path.join(OUT, "status.md"), md.join("\n") + "\n");
  console.log(`installed: ${report.installed}; clips: ${Object.keys(report.clips).join(", ")}`);
  console.log(errors.length ? `${errors.length} console errors / warnings:\n${errors.slice(0, 10).join("\n")}` : "no console errors");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
