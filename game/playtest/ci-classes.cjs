/**
 * CI: the Phase 4 class kits, Ngự Linh and Cơ Sư. Each kit's rules are checked in the Chapter I sandbox and in Độc
 * Đằng's test arena, with real key presses where the rule is about input (the ward, the gust, the root spirit, a bolt,
 * a trap, Nỏ Ba) and direct state where it is about the outcome (DEBUG-ASSISTED teleports, as in ci-smoke).
 *
 * Usage: GAME_URL=http://localhost:4173/ node playtest/ci-classes.cjs
 * Exit code 1 on any failed step or console error.
 */
const { launch } = require("./harness.cjs");
const BASE = process.env.GAME_URL || "http://localhost:5173/";

(async () => {
  const h = await launch(); const { page } = h;
  const fails = [];
  const step = (name, ok, info = {}) => { console.log(`${ok ? "PASS" : "FAIL"} ${name} ${JSON.stringify(info)}`); if (!ok) fails.push(name); };
  const ev = (f, a) => page.evaluate(f, a);
  const open = async (stage, kit) => {
    const u = new URL(BASE); u.searchParams.set("quick", "1"); u.searchParams.set("stage", stage); u.searchParams.set("kit", kit);
    await page.goto(u.toString()); await page.waitForFunction(() => window.__snap && window.__snap() !== null, null, { timeout: 15000 }); await h.wait(700);
  };
  const tp = (x) => ev((xx) => { const p = window.__cuuVuc.scene.getScene("Stage").player; p.x = xx; p.body.reset(xx, p.y - p.body.height - 4); p.facing = 1; }, x);
  const P = () => ev(() => { const st = window.__cuuVuc.scene.getScene("Stage"), p = st.player; return { x: Math.round(p.x), hp: p.hp, state: p.state, linh: Math.round(p.linh), parts: p.parts, traps: st.traps.filter((t) => !t.gone).length, bolts: st.bolts.length }; });
  /** the boar nearest x: its hp, whether roots hold it, its state */
  const boar = (x) => ev((xx) => { const b = window.__cuuVuc.scene.getScene("Stage").boars.sort((a, c) => Math.abs(a.x - xx) - Math.abs(c.x - xx))[0]; return { hp: b.hp, bound: b.bound, state: b.state, x: Math.round(b.x) }; }, x);
  const hold = async (k, ms) => { await h.down(k); await h.wait(ms); await h.up(k); };

  /* ---------------- Ngự Linh ---------------- */
  await open("ch1-sandbox", "linh");
  const l0 = await ev(() => { const g = window.__cuuVuc; return { kit: g.scene.getScene("Stage").player && window.__cuuVuc.scene.getScene("UI").stripLines[1].text }; });
  step("Ngự Linh: the kit loads (the strip names Phong Linh and Mộc Linh)", /Phong Linh/.test(l0.kit) && /Mộc Linh/.test(l0.kit), l0);

  // a ward timed on an unparryable hit cancels it; it is his perfect defence, so Rễ Giữ binds the boar beside him
  await tp(290); await h.wait(150);
  await h.down("i"); await h.wait(30);
  const w = await ev(() => {
    const st = window.__cuuVuc.scene.getScene("Stage"), p = st.player, hp0 = p.hp; p.linh = 40;
    const r = p.receive({ id: "ci-ward", rect: p.hurtbox(), damage: 25, knockback: 200, parryable: false });
    return { r, lost: hp0 - p.hp, linh: Math.round(p.linh) };
  });
  await h.up("i"); await h.wait(100);
  const wb = await boar(330);
  step("Ngự Linh: a timed ward cancels even an unparryable hit and repays Linh (40 → 15)", w.r === "warded" && w.lost === 0 && w.linh === 15, w);
  step("Ngự Linh: the ward is his perfect defence: Rễ Giữ binds the boar beside him", wb.bound, wb);

  // Phong Linh (held ward + J): borrows 25, the gust strikes the boar in front, and blows a net out of the air
  await ev(() => { const st = window.__cuuVuc.scene.getScene("Stage"); st.player.linh = 0; st.reGiuReady = st.sim + 1e9; st.boars.forEach((b) => (b.boundUntil = 0)); });
  await tp(250); await h.wait(500);
  const b0 = await boar(330);
  await ev(() => { // an operative's net, thrown at him from the right
    const st = window.__cuuVuc.scene.getScene("Stage"), p = st.player, op = st.foes.find((f) => f.def.id === "operative");
    op.onShot("net", p.x + 70, p.y - 30, -40, 0, { id: "ci-net", rect: null, damage: 0, knockback: 0, parryable: false, snare: 900 }, 0);
  });
  await h.down("i"); await h.wait(260); await h.tap("j", 60); await h.wait(80); await h.up("i"); await h.wait(500);
  const g1 = await P(), b1 = await boar(330), nets = await ev(() => window.__cuuVuc.scene.getScene("Stage").shots.length);
  step("Ngự Linh: Phong Linh borrows 25, its gust lands on the boar and blows the net away", g1.linh >= 20 && g1.linh <= 25 && b1.hp < b0.hp && nets === 0, { linh: g1.linh, boarHp: [b0.hp, b1.hp], nets });

  // Mộc Linh (held ward + K): borrows 35 and roots the nearest enemy in front; past 60 he is over-borrowed and herbs heal half
  await h.wait(900);
  await ev(() => { // the boar 70 px in front, free, and him ready
    const st = window.__cuuVuc.scene.getScene("Stage"), p = st.player, b = st.boars.sort((a, c) => Math.abs(a.x - 330) - Math.abs(c.x - 330))[0];
    b.boundUntil = 0; b.x = p.x + 70; b.body.reset(b.x, b.y - b.body.height - 4); p.facing = 1;
    // read the roots the moment the spirit rises (the boar is a live thing: by the next read it may have moved on)
    const o = p.onEvent; window.__moc = null;
    p.onEvent = (k, d) => { o(k, d); if (k === "mocLinh") window.__moc = st.fighters.filter((e) => e.bound).length; };
  });
  const lm0 = (await P()).linh;
  await h.down("i"); await h.wait(260); await h.tap("k", 60); await h.wait(120); await h.up("i"); await h.wait(300);
  const m1 = await P(), moc = await ev(() => window.__moc);
  step("Ngự Linh: Mộc Linh borrows 35 and roots the enemy in front", moc === 1 && m1.linh - lm0 >= 30, { linh: [lm0, m1.linh], bound: moc });
  const heal = await ev(() => { const p = window.__cuuVuc.scene.getScene("Stage").player; const keep = p.linh; p.linh = 70; const a = p.herbHealAmount; p.linh = 30; const b = p.herbHealAmount; p.linh = keep; return [a, b]; });
  step("Ngự Linh: over-borrowed (past 60), a herb heals half", heal[0] === 18 && heal[1] === 35, { heal });

  // the debt repays itself after a while without borrowing
  await h.wait(2600);
  const r1 = await P();
  step("Ngự Linh: the debt repays itself over time", r1.linh < m1.linh - 5, { before: m1.linh, after: r1.linh });

  // Trả Nợ: a full-charge heavy with debt owed spends it all as power
  await tp(300); await h.wait(400);
  await ev(() => {
    const st = window.__cuuVuc.scene.getScene("Stage"), p = st.player, b = st.boars.sort((a, c) => Math.abs(a.x - 330) - Math.abs(c.x - 330))[0];
    p.linh = 80; p.stamina = 100; b.hp = 999; b.maxHp = 999; b.x = p.x + 40; b.body.reset(b.x, b.y - b.body.height - 4); b.bind(4000, st.sim);
  });
  await h.wait(100);
  const t0 = await boar(330);
  await hold("k", 1100); await h.wait(500); // level 2 needs 600 ms of sim time; a slow runner gets less sim time per real second
  const t1 = await P(), tb = await boar(330);
  step("Ngự Linh: Trả Nợ spends the whole debt on one heavy blow (more than a full heavy's 44)", t1.linh === 0 && t0.hp - tb.hp > 44, { linh: t1.linh, dealt: t0.hp - tb.hp });

  // an armoured enemy held by roots is open: Độc Đằng takes the whole hit while Mộc Linh holds it
  await open("ch1-boss-docDang", "linh");
  await tp(600); await h.wait(2200);
  const dd = await ev(() => {
    const st = window.__cuuVuc.scene.getScene("Stage"), b = st.boss; b.state = "idle";
    const h0 = b.hp; b.takeHit({ id: 91001, rect: null, damage: 30, guardBreak: false, poise: 0, direction: 1 });
    const h1 = b.hp; b.bind(800, st.sim); b.takeHit({ id: 91002, rect: null, damage: 30, guardBreak: false, poise: 0, direction: 1 });
    return { closed: h0 - h1, bound: h1 - b.hp };
  });
  step("Ngự Linh: Độc Đằng held by roots is open (11 of 30 through the vines; all 30 while bound)", dd.closed === 11 && dd.bound === 30, dd);

  // two swings overlapping one body (his and Diệp's) land once each, however they interleave (the M4 double-hit bug:
  // a one-swing memory let them take turns and land again every frame)
  const dh = await ev(() => {
    const b = window.__cuuVuc.scene.getScene("Stage").boss, h0 = b.hp; b.bind(2000, window.__cuuVuc.scene.getScene("Stage").sim);
    const a = { id: 92001, rect: null, damage: 5, guardBreak: false, poise: 0, direction: 1 }, c = { id: 92002, rect: null, damage: 5, guardBreak: false, poise: 0, direction: 1 };
    for (let i = 0; i < 6; i++) { b.takeHit(a); b.takeHit(c); }
    return { lost: h0 - b.hp };
  });
  step("two interleaved swings land once each (10, not 60)", dh.lost === 10, dh);

  /* ---------------- Cơ Sư ---------------- */
  await open("ch1-sandbox", "co");
  const c0 = await ev(() => ({ strip: window.__cuuVuc.scene.getScene("UI").stripLines[1].text, parts: window.__cuuVuc.scene.getScene("Stage").player.parts }));
  step("Cơ Sư: the kit loads with full parts (the strip names Nỏ Ba)", /Nỏ Ba/.test(c0.strip) && c0.parts === 4, c0);

  // J fires a bolt that strikes the boar from well out of reach of any blade
  await ev(() => { const st = window.__cuuVuc.scene.getScene("Stage"); st.reGiuReady = st.sim + 1e9; });
  await tp(160); await h.wait(300);
  const cb0 = await boar(330);
  await h.tap("j", 60); await h.wait(700);
  const cb1 = await boar(330);
  step("Cơ Sư: J fires a bolt that strikes the boar from 170 px", cb1.hp < cb0.hp, { hp: [cb0.hp, cb1.hp], dist: cb0.x - 160 });

  // I kneels and sets a trap for a part; the boar walking onto it is clamped (bound, wounded) and that is a perfect defence
  await ev(() => { // the boar held well away while the trap is set (it is still angry from the bolt)
    const st = window.__cuuVuc.scene.getScene("Stage"), b = st.boars.sort((a, c) => Math.abs(a.x - 330) - Math.abs(c.x - 330))[0];
    st.reGiuReady = 0; b.x = 420; b.body.reset(420, b.y); b.bind(4000, st.sim);
  });
  await tp(250); await h.wait(600); // landed
  await h.tap("i", 60); await h.wait(800); // set (300 ms), then primed (350 ms)
  const ct = await P();
  step("Cơ Sư: I sets a clamp trap for one part", ct.traps === 1 && ct.parts === 3, ct);
  const sprung = await ev(async () => {
    const st = window.__cuuVuc.scene.getScene("Stage"), tr = st.traps[0], b = st.boars.sort((a, c) => Math.abs(a.x - 330) - Math.abs(c.x - 330))[0];
    st.player.x = 120; st.player.body.reset(120, st.player.y);
    const hp0 = b.hp; b.x = tr.x; b.body.reset(tr.x, b.y); b.boundUntil = 0;
    await new Promise((r) => setTimeout(r, 300));
    return { sprung: tr.sprungAt !== null, bound: b.bound, wound: hp0 - b.hp };
  });
  step("Cơ Sư: a boar stepping on the primed trap is clamped: bound and wounded", sprung.sprung && sprung.bound && sprung.wound > 0, sprung);

  // Nỏ Ba: K charged to the full fires three piercing bolts for a part
  await h.wait(400);
  const n0 = await P();
  await hold("k", 1100); await h.wait(260); // the bolts leave after the aim
  const nb = await ev(() => window.__cuuVuc.scene.getScene("Stage").bolts.filter((b) => b.pierce).length);
  await h.wait(300);
  const n1 = await P(), nBolts = await ev(() => window.__cuuVuc.scene.getScene("Stage").player.state);
  step("Cơ Sư: a full-charge K is Nỏ Ba: a part spent, bolts in the air", n1.parts === n0.parts - 1 && nb >= 1, { parts: [n0.parts, n1.parts], bolts: nb, state: nBolts });

  // no parts: I does nothing
  await ev(() => { window.__cuuVuc.scene.getScene("Stage").player.parts = 0; });
  await h.wait(200); await h.tap("i", 60); await h.wait(400);
  const np = await P();
  step("Cơ Sư: with no parts left, I sets nothing", np.traps <= 1 && np.state !== "setTrap" && np.parts === 0, np);

  // a beaten enemy leaves a part
  const drop = await ev(async () => {
    const st = window.__cuuVuc.scene.getScene("Stage"), b = st.boars.find((x) => x.isAlive() && Math.abs(x.x - 980) < 200);
    b.takeHit({ id: 92001, rect: null, damage: 9999, guardBreak: false, poise: 0, direction: 1 });
    await new Promise((r) => setTimeout(r, 100));
    return st.player.parts;
  });
  step("Cơ Sư: a beaten enemy leaves a part", drop === 1, { parts: drop });

  // Độc Đằng never moves: a trap set where its low sweep lands catches the vine, and it is opened as by a parry
  // (its high lash passes over a trap on the ground; that one is for a parry or a ward)
  await open("ch1-boss-docDang", "co");
  await tp(600); await h.wait(2200);
  const ddt = await ev(async () => {
    const st = window.__cuuVuc.scene.getScene("Stage"), b = st.boss, p = st.player;
    const m = b.def.moves.find((x) => x.id === "low"); b.move = m; b.state = "active"; b.stateAt = b.now;
    const box = b.hits()[0].rect; b.state = "idle";
    const x = box.centerX;
    p.x = x - 20; p.body.reset(p.x, p.y); p.facing = 1;
    p.onEvent("trapSet"); // the trap, set where he stands + 16
    const tr = st.traps[st.traps.length - 1];
    await new Promise((r) => setTimeout(r, 450)); // primed
    p.x = x - 140; p.body.reset(p.x, p.y);
    b.move = m; b.state = "active"; b.stateAt = b.now; b.swing = (b.swing || 0) + 1;
    await new Promise((r) => setTimeout(r, 80));
    return { sprung: tr.sprungAt !== null, state: b.state, open: b.open };
  });
  step("Cơ Sư: a trap where Độc Đằng's low sweep lands catches it and opens the vine", ddt.sprung && (ddt.state === "stun" || ddt.open), ddt);

  step("no console errors", h.log.errors.length === 0, { errors: h.log.errors.slice(0, 5) });
  await h.browser.close();
  console.log(fails.length ? `\n${fails.length} step(s) failed` : "\nall steps passed");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
