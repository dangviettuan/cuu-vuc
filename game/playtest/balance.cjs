/**
 * Balance bot (Phase 4, M4): each class fights each Chapter I boss many times, in its test arena (Diệp beside him,
 * two herbs, two antidotes), driven by a scripted player that sees what a player sees (the boss's tell, its move,
 * spikes rising, shots in the air) and reacts with a human delay and timing error. It is not a human: it is a fixed
 * yardstick, so the classes can be compared with each other and a change can be compared with the last one.
 *
 * Usage: GAME_URL=http://localhost:4173/ node playtest/balance.cjs [--classes kiem,anh,linh,co] [--bosses docDang,mocGiac,hung]
 *          [--runs 6] [--profile steady|skilled] [--workers 4] [--cap 240] [--out file.json]
 * Prints a table: win rate, median fight time (wins), boss HP left (losses), damage taken, defences landed.
 */
const { launch } = require("./harness.cjs");
const fs = require("fs");

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = process.env.GAME_URL || "http://localhost:5173/";
const CLASSES = arg("classes", "kiem,anh,linh,co").split(",");
const BOSSES = arg("bosses", "docDang,mocGiac,hung").split(",");
const RUNS = +arg("runs", 6), WORKERS = +arg("workers", 4), CAP = +arg("cap", 240) * 1000;
const PROFILES = {
  // reaction to a tell (ms, mean ± sd), timing error on a press (sd, ms), how often he pokes an idle boss, heal under this HP
  steady: { react: 300, reactSd: 60, sd: 45, greed: 0.25, healAt: 45 },
  skilled: { react: 210, reactSd: 40, sd: 25, greed: 0.45, healAt: 40 },
};
const PROFILE = arg("profile", "steady");

/* ------------------------------------------------------------------------------------------------------------------ */
/* The bot, installed in the page. Everything here runs in the browser.                                              */
/* ------------------------------------------------------------------------------------------------------------------ */
function installBot(cfg) {
  const G = window.__cuuVuc, st = G.scene.getScene("Stage"), p = st.player;
  const K = { left: "KeyA", right: "KeyD", jump: "Space", light: "KeyJ", heavy: "KeyK", dodge: "ShiftLeft", parry: "KeyI", herb: "KeyQ" };
  const held = new Set();
  const kd = (c) => { if (!held.has(c)) { held.add(c); window.dispatchEvent(new KeyboardEvent("keydown", { code: c })); } };
  const ku = (c) => { if (held.has(c)) { held.delete(c); window.dispatchEvent(new KeyboardEvent("keyup", { code: c })); } };
  let seed = cfg.seed * 9301 + 49297;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = (sd) => { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sd; };
  const react = () => Math.max(120, cfg.react + gauss(cfg.reactSd));

  // scheduled key actions in sim time
  let queue = [];
  const at = (t, fn) => queue.push({ t, fn });
  const tap = (code, t, len = 60) => { at(t, () => kd(code)); at(t + len, () => ku(code)); };
  let moveDir = 0;
  const setMove = (d) => {
    if (d === moveDir) return;
    if (moveDir < 0) ku(K.left); if (moveDir > 0) ku(K.right);
    moveDir = d;
    if (d < 0) kd(K.left); if (d > 0) kd(K.right);
  };

  const R = (window.__bal = {
    cls: cfg.cls, boss: cfg.boss, start: null, end: null, win: null, hp0: p.hp, dmgTaken: 0, herbs: 0, antidotes: 0,
    hurt: 0, ev: {}, log: [], bossHpLeft: null, phase: 1, maxDebt: 0, partsUsed: 0, poisoned: 0,
  });
  p.herbCap = 2; p.herbs = 2; p.antidoteCap = 2; p.antidotes = 2;
  const onEv = p.onEvent;
  p.onEvent = (k, d) => {
    R.ev[k] = (R.ev[k] || 0) + 1; if (k === "hurt") R.hurt++;
    if (cfg.debug && ["parry", "ward", "wardUp", "perfectDodge", "hurt", "dodge", "block", "guardBreak", "trap", "trapSet"].includes(k)) R.log.push({ at: Math.round(st.sim - R.start), ev: k, bs: st.boss && st.boss.state, bm: st.boss && st.boss.move && st.boss.move.id, bt: st.boss && Math.round(st.boss.now - st.boss.stateAt) });
    return onEv.call(p, k, d);
  };
  let lastHp = p.hp;
  // Rễ Giữ comes from Mộc Giác (I-5): in the story he has it against Hùng (I-6), not before
  st.reGiu = cfg.boss === "hung";
  { const f = st.onPlayerEvent.bind(st); st.onPlayerEvent = (k, d) => { if (k === "trap") R.ev.trap = (R.ev.trap || 0) + 1; return f(k, d); }; }
  let wrapped = null, lastPH = null, lastAH = null;
  { const f = p.currentHit.bind(p); p.currentHit = (...a) => { const h = f(...a); if (h) lastPH = h; return h; }; }
  function wrapAlly() { const a = st.ally; if (!a || a.__w) return; a.__w = true; const f = a.currentHit.bind(a); a.currentHit = (...x) => { const h = f(...x); if (h) lastAH = h; return h; }; }
  function wrapBoss(b) {
    if (wrapped === b) return; wrapped = b;
    const th = b.takeHit.bind(b);
    R.dealt = { player: 0, ally: 0, bolt: 0, other: 0 };
    b.takeHit = (hit) => {
      const h0 = b.hp; th(hit); const d = h0 - b.hp; if (d <= 0) return;
      const src = hit.id >= 5000000 && hit.id < 6000000 ? "bolt" : hit === lastAH ? "ally" : hit === lastPH ? "player" : "other";
      R.dealt[src] = (R.dealt[src] || 0) + d;
      if (cfg.debug && R.log.length < 400) R.log.push({ at: Math.round(st.sim - R.start), hit: hit.id, dmg: d, open: b.open, bound: b.bound, bs: b.state, ps: p.state });
    };
  }

  let busyUntil = 0; // a multi-key action in progress (a heal, a cast, a charge, a trap)
  let defendAt = -1; // a planned defence, sim time of the press
  let tellKey = null, noticeAt = 0, planned = false, replanned = false, lastFeint = false;
  const shotSeen = new WeakSet(), rootSeen = new WeakMap();
  let rootsEscape = null;
  let nextJ = 0, nextPoke = 0;

  const kit = cfg.cls;
  const parryWin = { kiem: 200, anh: 133, linh: 167, co: 0 }[kit];

  function edgeGap(b) {
    const pb = p.body, bb = b.b;
    return b.x > p.x ? bb.x - pb.right : pb.x - bb.right;
  }
  /** How far (px past his body's edge) the move's box reaches, counting its lunge. */
  function reachOf(m) {
    if (!m.box) return -1;
    const [ox, w] = m.box;
    const travel = m.motion && m.motion.during === "active" ? m.motion.vx * m.active / 1000 : 0;
    return ox + w + travel;
  }
  function vulnerable(b) {
    const t = b.now - b.stateAt, d = b.def;
    if (b.state === "recover") { const m = b.move; return Math.max(0, (m ? m.recovery : 300) * b.speedK() - t); }
    if (b.state === "stun") return Math.max(0, (b.stunFor || d.stunMs) - t);
    if (b.state === "stagger") return Math.max(0, (d.staggerMs || 1200) - t);
    if (b.state === "beat") return 1500;
    if (b.bound) return b.boundUntil - b.now;
    return 0;
  }

  function face(dir) { if (p.facing !== dir && moveDir === 0) tap(dir > 0 ? K.right : K.left, st.sim, 34); }

  function step() {
    const now = st.sim, b = st.boss;
    queue = queue.filter((q) => { if (q.t <= now) { q.fn(); return false; } return true; });
    if (!b || R.win !== null) return;
    wrapBoss(b); wrapAlly();
    if (p.hp < lastHp) R.dmgTaken += lastHp - p.hp;
    lastHp = p.hp;
    if (p.poisoned) R.poisoned++;
    if (kit === "linh") R.maxDebt = Math.max(R.maxDebt, p.linh);
    // the end
    const bossDone = !b.isAlive() || ["down", "dead", "leave", "flee"].includes(b.state) || b.hp <= 0;
    if (bossDone || p.state === "dead" || (R.start !== null && now - R.start > cfg.cap)) {
      R.win = bossDone; R.end = now; R.herbs = R.ev.heal || 0; R.bossHpLeft = Math.max(0, Math.round(100 * b.hp / b.maxHp)); R.phase = b.phase;
      for (const c of [...held]) ku(c);
      return;
    }
    if (b.state === "dormant" || st.cutscene || st.frozen) { setMove(0); return; }
    if (R.start === null) R.start = now;
    if (cfg.debug && (!R.lastTrace || now - R.lastTrace > 250)) { R.lastTrace = now; R.log.push({ at: Math.round(now - R.start), bx: Math.round(b.x), px: Math.round(p.x), gap: Math.round(edgeGap(b)), bs: b.state, bm: b.move && b.move.id, kb: Math.round(b.kb), hp: b.hp }); }
    R.phase = Math.max(R.phase, b.phase);

    const dir = b.x > p.x ? 1 : -1, gap = edgeGap(b), m = b.move, t = b.now - b.stateAt;
    const busy = now < busyUntil;

    /* ---- 1. a strike coming: notice it, then plan the class's defence ---- */
    if (b.state === "tell" && m) {
      const key = m.id + ":" + Math.round(b.stateAt - (b.feinted ? 0 : 0));
      // a chained follow-up is expected (he has seen the string before): only a short reaction
      if (key !== tellKey) { tellKey = key; noticeAt = now + (m.chainOnly ? 0.35 : 1) * react(); planned = false; replanned = false; lastFeint = false; }
      if (b.feinted && !lastFeint) { lastFeint = true; if (planned && !replanned) { planned = false; replanned = true; noticeAt = now + react(); } }
      const len = m.tell * b.speedK() + (b.feinted ? (m.feintOnGuard || 0) : 0), tau = len - t;
      if (!planned && now >= noticeAt) {
        planned = true;
        const reach = reachOf(m);
        if (cfg.debug) R.log.push({ at: Math.round(now - R.start), move: m.id, gap: Math.round(gap), reach: Math.round(reach), tau: Math.round(tau), feinted: !!b.feinted });
        if (reach > 0 && gap < reach + 14) planDefence(m, now + tau, dir);
        else if (m.burst && gap < 130 && kit !== "co") { busyUntil = now + 500; setMove(-dir); at(now + 500, () => setMove(0)); }
      }
    } else if (b.state !== "tell") { tellKey = null; }

    /* ---- 2. roots rising under him ---- */
    for (const r of st.roots) {
      if (r.done || rootSeen.has(r)) continue;
      rootSeen.set(r, now + react());
    }
    const rising = st.roots.filter((r) => !r.done && now >= rootSeen.get(r) && r.bornAt + r.warn > now);
    if (rising.length && defendAt < now && !busy) {
      const near = rising.filter((r) => Math.abs(r.x - p.x) < 26);
      if (near.length) {
        const first = Math.min(...near.map((r) => r.bornAt + r.warn));
        const mean = rising.reduce((s, r) => s + r.x, 0) / rising.length;
        const away = p.x >= mean ? 1 : -1;
        if (kit === "linh") { defendAt = first - parryWin / 2 + gauss(cfg.sd); tap(K.parry, defendAt, 70); busyUntil = defendAt + 200; }
        else if (first - now < 260) { defendAt = Math.max(now, first - 90 + gauss(cfg.sd)); setMove(away); tap(K.dodge, defendAt, 50); at(defendAt + 260, () => setMove(0)); busyUntil = defendAt + 260; }
        else { rootsEscape = { until: first + 100, dir: away }; }
      }
    }
    if (rootsEscape) { if (now > rootsEscape.until) { rootsEscape = null; setMove(0); } else { setMove(rootsEscape.dir); return; } }

    /* ---- 3. shots in the air (spores, nets) ---- */
    for (const s of st.shots) {
      if (s.done || s.landedAt !== null || shotSeen.has(s)) continue;
      const vx = s.vx || 0, toward = (p.x - s.x) * vx > 0, eta = toward ? Math.abs(p.x - s.x) / Math.abs(vx) * 1000 : 1e9;
      if (eta < 200 + gauss(cfg.sd) && !busy && defendAt < now) {
        shotSeen.add(s);
        if (kit === "linh" && p.linh <= 60) { // Phong Linh blows them away
          kd(K.parry); at(now + 190, () => tap(K.light, now + 190, 50)); at(now + 420, () => ku(K.parry)); busyUntil = now + 700; defendAt = now + 200;
        } else if (kit === "linh") { defendAt = now + Math.max(0, eta - 80); tap(K.parry, defendAt, 70); busyUntil = defendAt + 200; }
        else { // dodge through it: toward a rooted boss (backing off only draws more spores), away from a walking one
          const way = b.def.anchored && kit !== "co" ? dir : -dir;
          defendAt = now + Math.max(0, eta - 90); setMove(way); tap(K.dodge, defendAt, 50); at(defendAt + 240, () => setMove(0)); busyUntil = defendAt + 240;
        }
      }
    }

    if (busy || (defendAt > now && defendAt - now < 300)) return;

    /* ---- 4. heal, cure ---- */
    const window = vulnerable(b), threat = b.state === "tell" && gap < 200;
    const safe = !threat && (gap > 140 || window > 500);
    if (safe && p.poisoned && p.antidotes > 0) { setMove(0); tap(K.herb, now, 60); busyUntil = now + 520; R.antidotes++; return; }
    if (safe && p.hp < cfg.healAt && p.herbs > 0) { setMove(0); tap(K.herb, now, 60); busyUntil = now + 520; return; }

    /* ---- 5. stay out of poison mist ---- */
    const mist = st.mists.find((mm) => p.x > mm.x && p.x < mm.x + mm.w && (!mm.until || mm.until > now));
    if (mist && window < 400 && kit !== "co") { setMove(p.x - mist.x < mist.x + mist.w - p.x ? -1 : 1); return; }

    /* ---- 6. attack and position ---- */
    if (kit === "co") return crossbow(b, now, dir, gap, window);
    return melee(b, now, dir, gap, window);
  }

  function planDefence(m, hitAt, dir) {
    const now = st.sim;
    const sd = gauss(cfg.sd);
    let press;
    if (kit === "kiem" && m.parryable) {
      press = hitAt - parryWin / 2 + sd; tap(K.parry, Math.max(now, press), 70);
    } else if (kit === "linh") {
      press = hitAt - parryWin / 2 + sd; tap(K.parry, Math.max(now, press), 70);
    } else if (m.id === "low" && kit !== "anh") {
      press = hitAt - 140 + sd; tap(K.jump, Math.max(now, press), 200);
    } else {
      // dodge: Ảnh Vệ aims for the perfect dodge (into the hit); the others dodge away
      press = hitAt - (kit === "anh" ? 50 : 80) + sd;
      const away = kit === "anh" ? dir : -dir;
      at(Math.max(now, press) - 20, () => setMove(away)); tap(K.dodge, Math.max(now, press), 50);
      at(Math.max(now, press) + 240, () => setMove(0));
      if (kit === "anh" && p.anh >= 1) tap(K.light, Math.max(now, press) + 60, 50); // Ảnh Kích through it
    }
    defendAt = Math.max(now, press); busyUntil = Math.max(busyUntil, defendAt + 180);
  }

  function melee(b, now, dir, gap, window) {
    const reach = { kiem: 36, anh: 30, linh: 44 }[kit];
    const d = b.def;
    // Kiếm Khách: the free Riposte after a parry
    if (kit === "kiem" && p.riposteReady(now)) { face(dir); tap(K.light, now, 50); busyUntil = now + 380; return; }
    // Ngự Linh: Mộc Linh opens an armoured boss, or pins a mobile one; the staff follows
    if (kit === "linh" && p.linh <= 40 && gap < 150 && (b.state === "idle" || b.state === "walk") && !b.bound && (d.armor || rnd() < 0.02)) {
      setMove(0); face(dir); kd(K.parry); tap(K.heavy, now + 200, 50); at(now + 520, () => ku(K.parry)); busyUntil = now + 560; return;
    }
    // Kiếm Khách: Phá Thế into a long windup
    if (kit === "kiem" && p.the >= 2 && b.state === "tell" && gap < 40) {
      const len = b.move.tell * b.speedK(), tau = len - (b.now - b.stateAt);
      if (tau > 380) { setMove(0); face(dir); kd(K.parry); tap(K.heavy, now + 60, 50); at(now + 200, () => ku(K.parry)); busyUntil = now + 600; return; }
    }
    if (window > 0) {
      if (gap > reach - 8) { setMove(dir); return; }
      setMove(0); face(dir);
      // a long opening: the charged heavy (Trả Nợ with debt to spend)
      if (window > 950 && (kit !== "linh" || p.linh >= 30) && p.stamina > 40) {
        kd(K.heavy); at(now + 660, () => ku(K.heavy)); busyUntil = now + 900; return;
      }
      if (window > 220 && now >= nextJ) { tap(K.light, now, 40); nextJ = now + 110; }
      return;
    }
    // no opening: keep just outside his reach, poke an idle boss now and then
    const want = d.anchored ? reach + 30 : reach + 18;
    if (gap > want + 10) setMove(dir); else if (gap < want - 22) setMove(-dir); else setMove(0);
    if (b.state === "idle" && gap < reach + 4 && now > nextPoke) {
      nextPoke = now + 400;
      if (rnd() < cfg.greed) { face(dir); tap(K.light, now, 40); busyUntil = now + 300; }
    }
  }

  function crossbow(b, now, dir, gap, window) {
    const traps = st.traps.filter((tr) => !tr.gone);
    // Nỏ Ba into a long opening
    if (window > 900 && p.parts >= 2 && gap < 220) { setMove(0); face(dir); kd(K.heavy); at(now + 680, () => ku(K.heavy)); busyUntil = now + 1000; R.partsUsed++; return; }
    // a trap where he will strike or walk: Độc Đằng's sweep reaches 112 px; the others close in
    const between = traps.some((tr) => (tr.x - p.x) * dir > -12 && Math.abs(tr.x - p.x) < 60);
    const trapGap = b.def.anchored ? [30, 100] : [30, 170];
    if (p.parts > 0 && !between && gap > trapGap[0] && gap < trapGap[1] && b.state !== "tell" && window === 0 && p.body.blocked.down) {
      setMove(0); tap(K.parry, now, 60); busyUntil = now + 380; R.partsUsed++; return;
    }
    // range: Độc Đằng only lashes near, so he stands just inside its reach to draw the low sweep; the others he kites
    const lo = b.def.anchored ? 60 : 100, hi = b.def.anchored ? 130 : 210;
    if (window === 0 && gap < lo) { setMove(-dir); return; }
    if (gap > hi) { setMove(dir); return; }
    setMove(0);
    if (p.facing !== dir) { face(dir); return; }
    if (now >= nextJ && gap < 270) { tap(K.light, now, 40); nextJ = now + 370; }
  }

  G.events.on("prestep", step);
  return true;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The runner                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */
const ARENA_MIN = { docDang: 480, mocGiac: 300, hung: 300 };

async function runOne(h, job) {
  const { page } = h;
  const u = new URL(BASE);
  u.searchParams.set("quick", "1"); u.searchParams.set("stage", `ch1-boss-${job.boss}`); u.searchParams.set("kit", job.cls); u.searchParams.set("seed", String(job.seed));
  await page.goto(u.toString());
  await page.waitForFunction(() => window.__snap && window.__snap() !== null, null, { timeout: 20000 });
  await page.waitForTimeout(600);
  await page.evaluate((x) => { const p = window.__cuuVuc.scene.getScene("Stage").player; p.x = x; p.body.reset(x, p.y - p.body.height - 4); p.facing = 1; }, ARENA_MIN[job.boss] + 60);
  await page.evaluate(installBot, { ...PROFILES[PROFILE], cls: job.cls, boss: job.boss, seed: job.seed, cap: CAP, debug: !!process.env.DEBUG });
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => window.__bal && window.__bal.win !== null ? window.__bal : null);
    if (r) { if (process.env.DEBUG) console.error(JSON.stringify(r.log.slice(0, 60))); return { ...r, log: undefined, time: r.end - r.start, errors: h.log.errors.slice(0, 2) }; }
    if (Date.now() - t0 > CAP + 60000) return { cls: job.cls, boss: job.boss, win: null, stuck: true };
  }
}

const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;

(async () => {
  const jobs = [];
  for (const boss of BOSSES) for (const cls of CLASSES) for (let i = 0; i < RUNS; i++) jobs.push({ cls, boss, seed: 1000 + i * 7 });
  const results = [];
  let next = 0;
  async function worker() {
    const h = await launch();
    while (next < jobs.length) {
      const job = jobs[next++];
      try {
        const r = await runOne(h, job);
        results.push(r);
        console.error(`${job.boss.padEnd(8)} ${job.cls.padEnd(5)} seed ${job.seed}: ${r.win ? "WIN " : "loss"} ${Math.round((r.time || 0) / 1000)}s hpLeft ${r.bossHpLeft}% dmg ${r.dmgTaken} herbs ${r.herbs} dealt ${JSON.stringify(r.dealt)} ev ${JSON.stringify(r.ev || {})}`);
      } catch (e) { console.error("job failed", job, e.message); }
    }
    await h.browser.close();
  }
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, worker));

  const out = arg("out", null);
  if (out) fs.writeFileSync(out, JSON.stringify({ profile: PROFILE, runs: RUNS, results }, null, 1));
  console.log(`\nprofile ${PROFILE}, ${RUNS} runs each (one attempt per run)\n`);
  console.log("boss     class  win%  time(wins)  hpLeft(losses)  dmgTaken  herbs  defences");
  for (const boss of BOSSES) for (const cls of CLASSES) {
    const rs = results.filter((r) => r.boss === boss && r.cls === cls && r.win !== null);
    if (!rs.length) continue;
    const wins = rs.filter((r) => r.win), losses = rs.filter((r) => !r.win);
    const defKey = { kiem: "parry", anh: "perfectDodge", linh: "ward", co: "trap" }[cls];
    console.log(
      `${boss.padEnd(8)} ${cls.padEnd(5)} ${String(Math.round(100 * wins.length / rs.length)).padStart(4)}  ` +
      `${(wins.length ? Math.round(median(wins.map((r) => r.time)) / 1000) + "s" : "-").padStart(10)}  ` +
      `${(losses.length ? Math.round(median(losses.map((r) => r.bossHpLeft))) + "%" : "-").padStart(14)}  ` +
      `${String(Math.round(mean(rs.map((r) => r.dmgTaken)))).padStart(8)}  ${mean(rs.map((r) => r.herbs)).toFixed(1).padStart(5)}  ` +
      `${defKey} ${mean(rs.map((r) => r.ev[defKey] || 0)).toFixed(1)}, hurt ${mean(rs.map((r) => r.hurt)).toFixed(1)}`,
    );
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
