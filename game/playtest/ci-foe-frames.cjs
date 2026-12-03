/**
 * The boss shows the right frame the moment its state changes (presentation only), and its timings and hits are what
 * they were. Deterministic: the Stage is paused and Mộc Giác's tick() is driven by hand at chosen times.
 *
 * For the sweep, the charge and the roots (stomp), and a parry stun:
 * - begin(): the tell frame at once (not the idle/walk frame it was in);
 * - the tick that ends the tell: the active frame on that very tick (it used to stay on the tell frame until the next
 *   tick that ran, by a frame or a whole hit-stop);
 * - the tick that ends the active window: the recovery frame;
 * - the same tick repeated changes nothing; one large skipped-frames jump goes tell → active, then active → recover;
 * - timings: the tell ends, and the active window ends, at the same instants as before (TIMINGS=<file> from a run of
 *   another build compares them exactly), and the hit rectangle and damage on the first active tick are the same.
 *
 *   GAME_URL=http://localhost:4173/ node playtest/ci-foe-frames.cjs                 (exit code 1 on any failure)
 *   GAME_URL=…/?art=reset-c&boss=d2 OUT=d2.json TIMINGS=main.json node playtest/ci-foe-frames.cjs
 *   NO_WEBGL=1 for the Canvas renderer.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const withQ = (u, q) => `${u}${u.includes("?") ? "&" : "?"}${q}`;

(async () => {
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(withQ(URL0, `quick=1&stage=ch1-boss-mocGiac&kit=kiem&seed=7&zoom=1${process.env.NO_WEBGL ? "&renderer=canvas" : ""}`));
  await page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
  // walk in until the arena locks, then hold the stage still: from here on only this script ticks the boss
  for (let i = 0; i < 60 && !(await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").engaged)); i++) {
    await page.keyboard.down("KeyD"); await page.waitForTimeout(120); await page.keyboard.up("KeyD");
  }
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const g = window.__cuuVuc, s = g.scene.getScene("Stage"), b = s.boss;
    g.scene.pause("Stage");
    const px = b.x - 120, view = { x: px, guarding: false }, out = { checks: [], timings: {} };
    const check = (name, ok, info) => out.checks.push({ name, ok, info });
    const key = () => b.texture.key;
    let now = b.now + 10000;
    const tick = (t, dt = 16) => { now = t; b.tick(now, dt, px, view); };
    const ready = () => { b.move = null; b.state = "idle"; b.now = now; b.stateAt = now; b.anim.play(b.clips.idle, true, true); };
    for (const id of ["sweep", "charge", "roots"]) {
      const m = b.def.moves.find((x) => x.id === id), f = m.frames;
      // begin: the tell frame at once
      now += 5000; ready(); tick(now); // one idle tick (it may walk: an idle/walk frame)
      b.now = now; b.begin(m);
      check(`${id}: begin shows the tell frame at once`, key() === f.tell, key());
      const t0 = now;
      // find the tick that ends the tell (1 ms steps from 1 ms after begin), checking the frame after every tick
      let t = t0, tellFrameOk = true;
      while (b.state === "tell" && t < t0 + 10000) { t += 1; tick(t, 1); if (b.state === "tell" && key() !== f.tell) tellFrameOk = false; }
      const tellEnd = t - t0;
      check(`${id}: the tell frame for the whole tell`, tellFrameOk);
      check(`${id}: the tick that ends the tell shows the active frame on that tick`, b.state === "active" && key() === f.active, `${b.state} ${key()}`);
      const hit = b.hits()[0]; // none for a move without a box (the roots strike through their spikes)
      const hitAt = hit ? [Math.round(hit.rect.x - b.x), Math.round(hit.rect.y - b.y), hit.rect.width, hit.rect.height, hit.damage, hit.parryable] : null;
      // repeated tick at the same instant: nothing changes
      const before = [b.state, key()]; tick(t, 0); tick(t, 0);
      check(`${id}: a repeated tick at the same instant changes nothing`, b.state === before[0] && key() === before[1], `${b.state} ${key()}`);
      // the active window: 1 ms steps until it ends
      const a0 = t; let activeFrameOk = true;
      while (b.state === "active" && t < a0 + 10000) { t += 1; tick(t, 1); if (b.state === "active" && key() !== f.active) activeFrameOk = false; }
      const activeEnd = t - a0;
      check(`${id}: the active frame for the whole active window`, activeFrameOk);
      check(`${id}: the tick that ends the active window shows the recovery frame`, b.state === "recover" && key() === f.recovery, `${b.state} ${key()}`);
      // skipped frames: one big jump from the start of a fresh tell past both the tell and the active window
      now = t + 5000; ready(); b.now = now; b.begin(m);
      const s0 = now; tick(s0 + tellEnd + activeEnd + 400, tellEnd + activeEnd + 400);
      const afterOne = [b.state, key()];
      tick(s0 + tellEnd + activeEnd + 400 + activeEnd + 400, activeEnd + 400); // the active window starts at the late tick
      const afterTwo = [b.state, key()];
      check(`${id}: skipped frames: the first late tick is the active frame, the next the recovery frame`,
        afterOne[0] === "active" && afterOne[1] === f.active && afterTwo[0] === "recover" && afterTwo[1] === f.recovery, `${afterOne} → ${afterTwo}`);
      out.timings[id] = { tellEndsAfterMs: tellEnd, activeEndsAfterMs: activeEnd, firstActiveHit: hitAt };
      now = t + 10000;
    }
    // a parry stun: the stun frame at once
    now += 5000; ready(); b.now = now; b.parried();
    check("parried: the stun frame at once", b.state === "stun" && key() === b.def.frames.stun, `${b.state} ${key()}`);
    out.frames = { tell: b.def.moves.map((m) => m.frames.tell) };
    g.scene.resume("Stage");
    return out;
  });
  let fails = 0;
  for (const c of r.checks) { console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.info ? ` (${c.info})` : ""}`); if (!c.ok) fails++; }
  console.log("timings", JSON.stringify(r.timings));
  if (process.env.TIMINGS) {
    const ref = JSON.parse(fs.readFileSync(process.env.TIMINGS, "utf8")).timings;
    const same = JSON.stringify(ref) === JSON.stringify(r.timings);
    console.log(`${same ? "PASS" : "FAIL"} timings and first active hit identical to ${process.env.TIMINGS}${same ? "" : `: ${JSON.stringify(ref)}`}`);
    if (!same) fails++;
  }
  const ok = errors.length === 0; console.log(`${ok ? "PASS" : "FAIL"} no page errors${ok ? "" : `: ${errors.slice(0, 3).join(" | ")}`}`); if (!ok) fails++;
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(r, null, 1));
  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
