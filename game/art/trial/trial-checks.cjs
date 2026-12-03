/**
 * Art-trial safety checks (issue #12, PR #13 review), against the real build in headless Chromium:
 * 1. Storage: the review scenes and trial runs leave the player's save, legacy flags and settings byte for byte as they
 *    were (trial runs keep their own save key; legacy flags are never migrated in a trial).
 * 2. Fallback: a Batch A backdrop layer that fails to load is replaced by the official one; a Reset C plate that fails
 *    to load leaves the v0.9 arena as it is (nothing hidden).
 * 3. Reset C in its arena: the plate is on, at the expected resolution, and only visuals are hidden: the colliders,
 *    camera bounds, world bounds and the player's body are the same as without the trial. Elsewhere: no plate.
 * 4. The review scene's `&page=` is normalised (1.5 → 1, 100 → last, Infinity → 1, -3 → 1).
 * 5. Only whitelisted flag values count: `?art=foo`, `?art=`, `?arttrial=`, `?arttrial=foo`, `?art=TRIAL` are no trial
 *    (the player's save key, the title screen, no trial texture).
 * 6. Reset C defaults to the 3× plate at render zoom 4; `&arena=wide` lays the arena-wide plate in world space over the
 *    arena, covering the view at both ends of the camera's range once the arena locks, colliders and camera unchanged.
 * 7. `&boss=d`, `&boss=d2` and `&boss=d3` (Mộc Giác, Batch D, D2 and the D3 candidate): with the delivered atlas, all 16 `mg_*` frames are its
 *    pixels, mirrored, exactly, and nothing else changes (same hurtbox); with the atlas missing, the v0.9 boss; with 15
 *    of 16 frames (a test fixture served by this script, never shipped), none is used. D and D2 differ. Unknown or
 *    empty `boss` values, or a boss flag without the Reset C trial, are no boss trial.
 * 8. `&arena=e1` (environment E1): the plate in world space over x 300–980 (the locked camera and the camera after the
 *    defeat), only visuals changed; a missing or corrupt E1 plate gives the Reset C screen plate; unknown values none.
 * 9. `&hud=compact|fade` (HUD prototype, Reset C only): as specified; otherwise the default HUD, unchanged.
 * 10. Complete character sets (`&hero=<id>`, `&diep=<id>`, Reset C only), with test fixtures served by this script
 *    (flat coloured blocks, only to exercise the loader; never written to public/, never art): the required keys per
 *    weapon (65/65/65/66/47, as the W0-2 inventory when present) and the generated anchor (the hero's body); a complete
 *    set puts every key on (pixel for pixel) and rebuilds the outlines from it, only for the weapons it covers (the other
 *    kits keep their generated hero), and wins over `&chars=b`; a larger declared cell is placed on the anchor (frame
 *    offsets; on screen in WebGL and Canvas, facing right and left) with the sprite's size, origin and body unchanged;
 *    one key missing, an extra or not-shown key, an unknown weapon, a bad anchor, a non-boolean mirror, a frame missing
 *    from the atlas or outside its image, a transparent frame, a wrong cell size, a missing or corrupt atlas, a
 *    trial.json answered with index.html or 404, or no files at all: none of it, the generated character as before,
 *    one warning, no page error. Required keys = the W0-2 contract inventory (SKIP when absent). Wrong flag values (`hero=bogus`,
 *    `hero=`, `hero=C1`, no Reset C) are no set and fetch nothing. And art/trial/validate-atlas.cjs passes valid
 *    fixtures (also in a larger cell) and reports each defect of a broken one.
 * 11. `&approach=e1a` (the E1 approach plate, W1-4b; only with `?art=reset-c&arena=e1`): the served file is the source
 *    plate byte for byte and the texture its pixels; in world space over x 0–300 (y 90–360, scroll factor 1, the E1
 *    plate's depth), edge to edge with the E1 plate at x 300 (no gap, no overlap); together they cover the whole camera
 *    range (x 0–980), no tuft over them, the v0.9 backdrop and floor only under them, the front layer hidden; the shrine,
 *    herbs, hero, Diệp and front leaves draw over it; only visuals change (colliders, camera and world bounds, player
 *    body, ground, shrine/herb/interactable positions as with `&arena=e1`). Plate or trial.json missing, a corrupt plate,
 *    or the E1 plate fallen back: no approach plate, exactly `&arena=e1` (one warning). Wrong values or combinations
 *    (`approach=E1A`, `e1b`, empty; no `arena=e1`; `arena=wide`; no Reset C; Batch A): nothing fetched, no change.
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/trial-checks.cjs
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");
const png = require("../png.cjs");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const url = (q) => `${URL0}${URL0.includes("?") ? "&" : "?"}${q}`;
let fails = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); if (!ok) fails++; };
const stageReady = (page) => page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
const sceneReady = (page, key) => page.waitForFunction((k) => window.__cuuVuc && window.__cuuVuc.scene.isActive(k), key, { timeout: 30000 });

/** The arena as Stage built it: what the plate may hide, and what it must not touch. */
const arena = (page) => page.evaluate(() => {
  const s = window.__cuuVuc.scene.getScene("Stage"), cam = s.cameras.main, wb = s.physics.world.bounds, pb = s.player.body;
  return {
    plate: s.plate ? { scale: s.plate.scale, w: s.plate.img.displayWidth, h: s.plate.img.displayHeight, sf: s.plate.img.scrollFactorX } : null,
    backdropVisible: s.backdrop.map((b) => b.ts.visible), floorVisible: s.floorArt.map((f) => f.visible), tuftsVisible: s.tufts.filter((t) => t.visible).length,
    solids: s.solids.getChildren().map((r) => [r.x, r.y, r.width, r.height]),
    camBounds: [cam._bounds.x, cam._bounds.y, cam._bounds.width, cam._bounds.height], world: [wb.x, wb.y, wb.width, wb.height],
    body: [pb.width, pb.height, pb.offset.x, pb.offset.y], groundY: s.def.groundY,
  };
});

// ---------------------------------------------------------------------------------------------------------------------
// 10. complete character sets (`&hero=`, `&diep=`)

/** Every texture's RGBA hash (as art/trial/texture-diff.cjs), runtime text canvases left out. */
const allHashes = (page) => page.evaluate(() => {
  const tm = window.__cuuVuc.textures, out = {};
  for (const key of tm.getTextureKeys()) {
    if (key.startsWith("__") || /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(key)) continue;
    const src = tm.get(key).getSourceImage();
    if (!src || !src.width) continue;
    const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
    for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
    out[key] = `${c.width}x${c.height}:${(h >>> 0).toString(16)}`;
  }
  return out;
});
const fnv = (w, h, d) => { let x = 2166136261; for (let i = 0; i < d.length; i++) { x ^= d[i]; x = Math.imul(x, 16777619); } return `${w}x${h}:${(x >>> 0).toString(16)}`; };

/** Every `p_`/`d_` frame has an `_ol` texture that is exactly its 4-neighbour outline (src/outline.ts). */
const outlinesMatch = (page) => page.evaluate(() => {
  const tm = window.__cuuVuc.textures, px = (k) => {
    const s = tm.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = s.width; c.height = s.height;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(s, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  };
  const bad = []; let n = 0;
  for (const k of tm.getTextureKeys()) {
    if (!/^[pd]_/.test(k) || k.endsWith("_ol")) continue;
    if (!tm.exists(`${k}_ol`)) { bad.push(`${k} (none)`); continue; }
    const a = px(k), o = px(`${k}_ol`), solid = (x, y) => x >= 0 && y >= 0 && x < a.w && y < a.h && a.d[(y * a.w + x) * 4 + 3] > 0;
    let ok = o.w === a.w && o.h === a.h; n++;
    for (let y = 0; ok && y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const want = !solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1));
      if ((o.d[(y * a.w + x) * 4 + 3] > 0) !== want) { ok = false; break; }
    }
    if (!ok) bad.push(k);
  }
  return { n, bad };
});

/**
 * TEST FIXTURE, NOT ART: a character-set manifest and atlas of flat coloured blocks (one colour per cell, standing on
 * the generated frame's feet row), built from the running build's contract. It only exercises the loader and the
 * validator: served through Playwright routes or written to a temp dir, never into public/, never shown as art.
 * `contracts`: { [weapon or ""]: the build's contract ({ cell, anchor, keys: [{ key, w, h, baseline }] }) }.
 * `opts.cell` / `opts.anchor`: a larger cell and its anchor (declared in the manifest); `opts.flat`: one colour for all.
 */
function charFixture(kind, contracts, seed = 0, opts = {}) {
  const atlas = `${kind}-fixture`, gen = Object.values(contracts)[0], [CW, CH] = opts.cell ?? gen.cell, [AX, AY] = opts.anchor ?? gen.anchor, COLS = 16;
  const list = Object.entries(contracts).flatMap(([w, c]) => c.keys.map((k) => ({ ...k, weapon: w, sole: c.anchor[1] })));
  const img = png.blank(CW * COLS, CH * Math.ceil(list.length / COLS)), atlasFrames = {}, frames = {}, hashes = {};
  list.forEach((c, n) => {
    const x0 = (n % COLS) * CW, y0 = Math.floor(n / COLS) * CH, name = `${c.weapon || "diep"}/${c.key}`, cell = png.blank(CW, CH);
    const id = (opts.flat ? 0 : n) + seed * 400, col = [30 + (id & 63) * 3, 30 + ((id >> 6) & 63) * 3, 140, 255];
    const feet = AY + (c.baseline - c.sole); // the generated frame's lowest row, relative to the anchor
    for (let y = Math.max(0, feet - 24); y <= feet; y++) for (let x = AX - 8; x < AX + 8; x++) cell.data.set(col, (y * CW + x) * 4);
    png.blit(img, cell, x0, y0);
    atlasFrames[name] = { frame: { x: x0, y: y0, w: CW, h: CH }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: CW, h: CH }, sourceSize: { w: CW, h: CH } };
    const ref = { atlas, frame: name };
    if (c.weapon) (frames[c.weapon] ??= {})[c.key] = ref; else frames[c.key] = ref;
    (hashes[c.weapon] ??= {})[c.key] = fnv(CW, CH, cell.data);
  });
  const manifest = { kind, id: `${kind}-fixture`, status: "TEST FIXTURE: flat coloured blocks to exercise the loader; not art", atlases: [atlas],
    ...(kind === "hero" ? { weapons: Object.keys(contracts) } : {}), ...(opts.cell ? { cell: opts.cell, anchor: opts.anchor } : {}), frames,
    provenance: { source: "art/trial/trial-checks.cjs charFixture()", note: "generated test blocks, never shipped" } };
  return { atlas, manifest, atlasJson: { frames: atlasFrames, meta: { image: `${atlas}.png`, size: { w: img.w, h: img.h }, scale: "1" } }, img, hashes, override: {} };
}
const cloneFx = (fx) => ({ ...fx, manifest: JSON.parse(JSON.stringify(fx.manifest)), atlasJson: JSON.parse(JSON.stringify(fx.atlasJson)),
  img: { w: fx.img.w, h: fx.img.h, data: new Uint8Array(fx.img.data) }, override: {} });
/** Serve a fixture as `public/art/trial/<dir>/` (through the route only); `hits` collects the requests. */
const serveFx = (page, dir, fx, hits) => page.route(`**/art/trial/${dir}/**`, (r) => {
  if (hits) hits.push(r.request().url());
  const f = r.request().url().split("?")[0].split("/").pop();
  if (fx.override[f]) return fx.override[f](r);
  if (f === "trial.json") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fx.manifest) });
  if (f === `${fx.atlas}.json`) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fx.atlasJson) });
  if (f === `${fx.atlas}.png`) return r.fulfill({ status: 200, contentType: "image/png", body: png.encode(fx.img) });
  return r.fulfill({ status: 404, body: "" });
});
const writeFx = (dir, fx) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "trial.json"), JSON.stringify(fx.manifest, null, 1));
  fs.writeFileSync(path.join(dir, `${fx.atlas}.json`), JSON.stringify(fx.atlasJson, null, 1));
  png.write(path.join(dir, `${fx.atlas}.png`), fx.img);
};

async function characterSetChecks(browser) {
  const KITW = { prologue: "knife", kiem: "sword", anh: "twin", linh: "staff", co: "crossbow" };
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const warns = []; page.on("console", (m) => { if (m.type() === "warning" && m.text().includes("art trial")) warns.push(m.text()); });
  const pageErrors = []; page.on("pageerror", (e) => pageErrors.push(`${page.url().split("?")[1]}: ${e.message}`));
  const load = async (q) => { await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1&${q}`)); await stageReady(page); await page.waitForTimeout(200); return allHashes(page); };
  await page.goto(url("zoom=1")); await page.waitForFunction(() => window.__cuuVucCharacterSets, null, { timeout: 30000 });
  const contract = (k, w) => page.evaluate(({ k, w }) => window.__cuuVucCharacterSets.contract(k, w), { k, w });
  const installed = () => page.evaluate(() => ({ hero: window.__cuuVucCharacterSets.installed("hero"), diep: window.__cuuVucCharacterSets.installed("diep") }));
  const swordC = await contract("hero", "sword"), twinC = await contract("hero", "twin"), staffC = await contract("hero", "staff"), diepC = await contract("diep"), ct = Object.fromEntries(swordC.keys.map((c) => [c.key, c]));
  const swordKeys = swordC.keys.map((c) => c.key), twinKeys = twinC.keys.map((c) => c.key), diepKeys = diepC.keys.map((c) => c.key);
  const heroSword = charFixture("hero", { sword: swordC }, 0);
  const heroTwo = charFixture("hero", { sword: swordC, twin: twinC }, 1);
  const diep = charFixture("diep", { "": diepC }, 2);

  // the required keys: per weapon, the keys its kit shows (W0-2 contract inventory: 65, 65, 65, 66, 47 of 69)
  {
    const req = await page.evaluate(() => Object.fromEntries(window.__cuuVucCharacterSets.weapons.map((w) => [w, window.__cuuVucCharacterSets.required("hero", w)])));
    const counts = Object.fromEntries(Object.entries(req).map(([w, k]) => [w, k.length])), union = new Set(Object.values(req).flat());
    const want = { knife: 65, sword: 65, twin: 65, staff: 66, crossbow: 47 };
    check(`hero required keys per weapon: ${JSON.stringify(counts)} (knife 65, sword 65, twin 65, staff 66, crossbow 47; 69 in all); Diệp 18`,
      JSON.stringify(counts) === JSON.stringify(want) && union.size === 69 && diepKeys.length === 18);
    // the W0-2 contract inventory (docs/06-art/production/contracts): the same keys, kit by kit
    const inv = path.join(__dirname, "../../../docs/06-art/production/contracts"), heroInv = path.join(inv, "hero.json"), diepInv = path.join(inv, "diep.json");
    if (fs.existsSync(heroInv) && fs.existsSync(diepInv)) {
      const h = JSON.parse(fs.readFileSync(heroInv, "utf8")), d = JSON.parse(fs.readFileSync(diepInv, "utf8")), sorted = (a) => JSON.stringify([...a].sort());
      const diff = Object.entries(KITW).filter(([kit, w]) => sorted(h.kits[kit].keysUsed) !== sorted(req[w])).map(([kit]) => kit);
      check("required keys = the contract inventory (hero.json kits.*.keysUsed for all 5 kits, diep.json keys)", !diff.length && sorted(Object.keys(d.keys)) === sorted(diepKeys), `differs: ${diff.join(", ")}`);
    } else console.log(`SKIP required keys vs the contract inventory: ${path.relative(process.cwd(), inv)}/hero.json or diep.json not found on this branch`);
  }
  // the generated anchor: the hero's body (10×44 at (31, 28) in a 72×76 frame) is centred on x 36 with its feet on row 72
  {
    await load("kit=kiem");
    const p = await page.evaluate(() => { const s = window.__cuuVuc.scene.getScene("Stage").player, b = s.body; return { w: s.width, h: s.height, body: [b.width, b.height, b.offset.x, b.offset.y], o: [s.originX, s.originY] }; });
    check("the generated anchor matches the actors: hero cell 72×76, body centre x 36, sole row 72, origin (0.5, 1); Diệp 96×80 at (48, 76)",
      p.w === swordC.cell[0] && p.h === swordC.cell[1] && p.body[2] + p.body[0] / 2 === swordC.anchor[0] && p.body[3] + p.body[1] === swordC.anchor[1] && p.o.join() === "0.5,1" &&
      diepC.cell.join() === "96,80" && diepC.anchor.join() === "48,76" && diepC.keys.every((k) => k.w === 96 && k.h === 80), JSON.stringify(p));
  }

  /** Compare a run with its base: `want` gives the expected hash for a key (undefined: as the base). */
  const compare = (h, base, want, addedOk) => {
    const wrong = [], keys = new Set([...Object.keys(h), ...Object.keys(base)]);
    for (const k of keys) {
      if (k.endsWith("_ol") && /^[pd]_/.test(k)) continue; // outlines: checked against their frame (outlinesMatch)
      const w = want(k);
      if (!(k in base)) { if (!addedOk.includes(k)) wrong.push(`added ${k}`); continue; }
      if (!(k in h)) { wrong.push(`removed ${k}`); continue; }
      if ((w ?? base[k]) !== h[k]) wrong.push(k);
    }
    for (const k of addedOk) if (!(k in h)) wrong.push(`not added ${k}`);
    return wrong;
  };
  const olSame = (h, base, prefix) => Object.keys(base).filter((k) => k.startsWith(prefix) && k.endsWith("_ol")).every((k) => h[k] === base[k]);

  // the base of each kit: Reset C, no set
  const base = {};
  for (const kit of Object.keys(KITW)) base[kit] = await load(`art=reset-c&kit=${kit}`);

  // a complete sword set and a complete Diệp set: every key, pixel for pixel; outlines rebuilt; other kits generated
  await serveFx(page, "hero-c1", heroSword); await serveFx(page, "diep-c1", diep);
  for (const kit of Object.keys(KITW)) {
    warns.length = 0;
    const h = await load(`art=reset-c&hero=c1&diep=c1&kit=${kit}`), covered = KITW[kit] === "sword", ol = await outlinesMatch(page), inst = await installed();
    const want = (k) => (diepKeys.includes(k) ? diep.hashes[""][k] : covered && swordKeys.includes(k) ? heroSword.hashes.sword[k] : undefined);
    const wrong = compare(h, base[kit], want, ["trial:hero/hero-fixture", "trial:diep/diep-fixture"]);
    check(`hero=c1 (sword set) + diep=c1, kit ${kit}: ${covered ? `all ${swordKeys.length} keys the sword kit shows are the set's (the other 4 generated)` : "the generated hero (weapon not covered)"}, all ${diepKeys.length} Diệp keys the set's, nothing else changed`,
      !wrong.length && inst.hero === "hero-fixture" && inst.diep === "diep-fixture" && !warns.length, `${wrong.slice(0, 6).join(", ")} ${JSON.stringify(inst)} ${warns.length} warning(s)`);
    check(`hero=c1 + diep=c1, kit ${kit}: outlines rebuilt from the installed frames (${ol.n} frames)`,
      !ol.bad.length && !olSame(h, base[kit], "d_") && (covered ? !olSame(h, base[kit], "p_") : olSame(h, base[kit], "p_")), ol.bad.slice(0, 5).join(", "));
  }
  // with &chars=b too: the complete sets win
  {
    const h = await load("art=reset-c&chars=b&hero=c1&diep=c1&kit=kiem");
    const ok = swordKeys.every((k) => h[k] === heroSword.hashes.sword[k]) && diepKeys.every((k) => h[k] === diep.hashes[""][k]);
    check("hero=c1 + diep=c1 with chars=b: every hero and Diệp key is the complete set's (no Batch B frame mixed in)", ok);
  }
  await page.unrouteAll();

  // a set covering two weapons: the twin kit gets its twin frames
  {
    await serveFx(page, "hero-c1", heroTwo);
    const h = await load("art=reset-c&hero=c1&kit=anh");
    const ok = twinKeys.every((k) => h[k] === heroTwo.hashes.twin[k]) && diepKeys.every((k) => h[k] === base.anh[k]);
    check("hero=c1 covering sword and twin, kit anh: every key the twin kit shows is the set's twin frame, Diệp generated", ok);
    await page.unrouteAll();
  }

  // a larger cell (100×110, anchor (40, 96)): placed by its anchor; size, origin and body stay the generated frame's
  {
    const wideHero = charFixture("hero", { sword: swordC }, 3, { cell: [100, 110], anchor: [40, 96], flat: true });
    const wideDiep = charFixture("diep", { "": diepC }, 4, { cell: [120, 100], anchor: [70, 90] });
    await serveFx(page, "hero-c1", wideHero); await serveFx(page, "diep-c1", wideDiep);
    warns.length = 0;
    const h = await load("art=reset-c&hero=c1&diep=c1&kit=kiem"), ol = await outlinesMatch(page), inst = await installed();
    const st = await page.evaluate(({ hk, dk }) => {
      const tm = window.__cuuVuc.textures, s = window.__cuuVuc.scene.getScene("Stage"), p = s.player, b = p.body;
      const fr = (k) => { const f = tm.getFrame(k); return [f.realWidth, f.realHeight, f.x, f.y, f.cutWidth, f.cutHeight].join(); };
      return { hero: [...new Set(hk.flatMap((k) => [fr(k), fr(`${k}_ol`)]))], diep: [...new Set(dk.flatMap((k) => [fr(k), fr(`${k}_ol`)]))],
        player: [p.width, p.height, p.displayOriginX, p.displayOriginY, b.width, b.height, b.offset.x, b.offset.y, b.x - p.x, b.y - p.y] };
    }, { hk: swordKeys, dk: diepKeys });
    await load("art=reset-c&kit=kiem");
    const baseP = await page.evaluate(() => { const p = window.__cuuVuc.scene.getScene("Stage").player, b = p.body; return [p.width, p.height, p.displayOriginX, p.displayOriginY, b.width, b.height, b.offset.x, b.offset.y, b.x - p.x, b.y - p.y]; });
    check("larger cell: every hero key and its outline is a 72×76 frame drawing the 100×110 cell at (-4, -24); Diệp's 96×80 at (-22, -14); all the set's pixels",
      st.hero.length === 1 && st.hero[0] === "72,76,-4,-24,100,110" && st.diep.length === 1 && st.diep[0] === "96,80,-22,-14,120,100" &&
      swordKeys.every((k) => h[k] === wideHero.hashes.sword[k]) && diepKeys.every((k) => h[k] === wideDiep.hashes[""][k]) && !ol.bad.length && inst.hero && inst.diep && !warns.length,
      `${st.hero.join(" ")} | ${st.diep.join(" ")} ${warns[0] ?? ""}`);
    check("larger cell: the hero's size, display origin and Arcade body (size, offset, position) as with the generated frames", JSON.stringify(st.player) === JSON.stringify(baseP), `${st.player} vs ${baseP}`);
    // on screen, in both renderers and both facings: the block (16 px wide, centred on the anchor) is drawn about the
    // sprite's x, 10 px above its foot; a cell-centred placement (the offset ignored) would put it 10 px towards the back
    await serveFx(page, "hero-c1", wideHero);
    const id = 3 * 400, fxCol = [30 + (id & 63) * 3, 30 + ((id >> 6) & 63) * 3, 140].join(); // the flat fixture's colour (seed 3)
    for (const renderer of ["webgl", "canvas"]) {
      await load(`art=reset-c&hero=c1&kit=kiem&renderer=${renderer}`);
      for (const facing of [1, -1]) {
        const pos = await page.evaluate(async (f) => {
          const g = window.__cuuVuc, s = g.scene.getScene("Stage"), p = s.player;
          p.facing = f; await new Promise((r) => setTimeout(r, 200));
          const c = s.cameras.main, r = g.canvas.getBoundingClientRect();
          return { x: r.left + (p.x - c.scrollX) * c.zoom, y: r.top + (p.y - c.scrollY) * c.zoom, z: c.zoom, flip: p.flipX, canvas: g.renderer.type === 1 };
        }, facing);
        const shot = png.decode(await page.screenshot()), at = (x, y) => [...shot.data.subarray((Math.round(y) * shot.w + Math.round(x)) * 4, (Math.round(y) * shot.w + Math.round(x)) * 4 + 3)].join();
        const inside = at(pos.x + 4 * facing * pos.z, pos.y - 10 * pos.z), naive = at(pos.x - 14 * facing * pos.z, pos.y - 10 * pos.z);
        check(`larger cell on screen, ${renderer}, facing ${facing > 0 ? "right" : "left"}: the set's block on the anchor (${4 * facing} px), not where a cell-centred placement would put it (${-14 * facing} px)`,
          inside === fxCol && naive !== fxCol && pos.flip === (facing < 0) && pos.canvas === (renderer === "canvas"), `at anchor ${inside}, at ${-14 * facing} ${naive}, block ${fxCol}, flipX ${pos.flip}, canvas ${pos.canvas}`);
      }
    }
    await page.unrouteAll();
  }

  // broken sets: none of it, a warning, and the generated character
  const broken = [];
  { const fx = cloneFx(heroSword); delete fx.manifest.frames.sword.p_idle3; broken.push(["hero", "one key missing from the manifest", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.frames.sword.p_bogus = { atlas: fx.atlas, frame: "sword/p_idle0" }; broken.push(["hero", "a key the game does not use", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.frames.sword.p_aim = { atlas: fx.atlas, frame: "sword/p_idle0" }; broken.push(["hero", "a key the sword kit never shows (p_aim)", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.cell = [72, 76]; fx.manifest.anchor = [36, 80]; broken.push(["hero", "an anchor outside the cell", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.cell = [100, 110]; fx.manifest.anchor = [40, 96]; broken.push(["hero", "frames not the declared cell size", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.weapons = ["spear"]; fx.manifest.frames = { spear: fx.manifest.frames.sword }; broken.push(["hero", "an unknown weapon", fx]); }
  { const fx = cloneFx(heroSword); delete fx.atlasJson.frames["sword/p_run5"]; broken.push(["hero", "one frame missing from the atlas", fx]); }
  { const fx = cloneFx(diep); delete fx.manifest.frames.d_hurt; broken.push(["diep", "one key missing from the manifest", fx]); }
  { const fx = cloneFx(diep); const f = fx.atlasJson.frames["diep/d_idle1"]; f.frame.w -= 2; f.spriteSourceSize.w -= 2; f.sourceSize.w -= 2; broken.push(["diep", "one cell the wrong size", fx]); }
  { const fx = cloneFx(diep); fx.override[`${fx.atlas}.png`] = (r) => r.abort(); broken.push(["diep", "atlas missing", fx]); }
  { const fx = cloneFx(heroSword); fx.override[`${fx.atlas}.png`] = (r) => r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("not a png") }); broken.push(["hero", "atlas corrupt", fx]); }
  { const fx = cloneFx(diep); fx.override["trial.json"] = (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{ not json" }); broken.push(["diep", "manifest corrupt", fx]); }
  { const fx = cloneFx(heroSword); fx.manifest.mirror = "yes"; broken.push(["hero", "mirror not a boolean", fx]); }
  { const fx = cloneFx(diep); fx.manifest.mirror = 1; broken.push(["diep", "mirror not a boolean", fx]); }
  { const fx = cloneFx(heroSword); fx.atlasJson.frames["sword/p_heal1"].frame.x = fx.img.w + 8; broken.push(["hero", "a frame outside its atlas image", fx]); }
  { const fx = cloneFx(heroSword); fx.img = png.crop(fx.img, 0, 0, fx.img.w, fx.img.h - 76); broken.push(["hero", "an atlas image too short for its last row of frames", fx]); }
  { const fx = cloneFx(heroSword), f = fx.atlasJson.frames["sword/p_idle0"].frame;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) fx.img.data.set([0, 0, 0, 0], ((f.y + y) * fx.img.w + f.x + x) * 4);
    broken.push(["hero", "a fully transparent frame", fx]); }
  { const fx = cloneFx(diep); fx.override["trial.json"] = (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html><body>index</body></html>" }); broken.push(["diep", "trial.json answered with index.html (200)", fx]); }
  for (const [kind, what, fx] of broken) {
    warns.length = 0;
    await serveFx(page, `${kind}-c1`, fx);
    const errs = pageErrors.length, h = await load(`art=reset-c&${kind}=c1&kit=kiem`), inst = await installed();
    const prefix = kind === "hero" ? "p_" : "d_", keys = Object.keys(base.kiem).filter((k) => k.startsWith(prefix) && !k.endsWith("_ol"));
    const ok = keys.every((k) => h[k] === base.kiem[k]) && olSame(h, base.kiem, prefix) && inst[kind] === null && warns.length === 1 && pageErrors.length === errs;
    check(`${kind}=c1, ${what}: none of the set, the generated ${kind === "hero" ? "hero" : "Diệp"} (every frame and outline), one warning, no page error`, ok,
      `${warns[0] ?? "no warning"}${warns.length > 1 ? ` (+${warns.length - 1})` : ""}${pageErrors.length > errs ? ` | ${pageErrors.at(-1)}` : ""}`);
    await page.unrouteAll();
  }
  // the reserved ids with no files on the server: nothing changes
  {
    // (the preview server answers the missing trial.json with index.html and status 200, a real host with a 404)
    warns.length = 0;
    const errs = pageErrors.length, h = await load("art=reset-c&hero=c1&diep=c1&kit=kiem"), inst = await installed();
    const wrong = compare(h, base.kiem, () => undefined, []);
    check("hero=c1 + diep=c1 with no files delivered: every texture as without them, exactly two warnings (one per set), no page error",
      !wrong.length && olSame(h, base.kiem, "p_") && olSame(h, base.kiem, "d_") && !inst.hero && !inst.diep && warns.length === 2 && pageErrors.length === errs,
      `${wrong.slice(0, 5).join(", ")} ${warns.length} warning(s) ${pageErrors.slice(errs).join(" | ")}`);
    for (const [what, route] of [["404", (r) => r.fulfill({ status: 404, body: "" })]]) {
      await page.route("**/art/trial/hero-c1/**", route);
      warns.length = 0;
      const e2 = pageErrors.length, h2 = await load("art=reset-c&hero=c1&kit=kiem");
      check(`hero=c1 with trial.json answered ${what}: the generated hero, one warning, no page error`, Object.keys(base.kiem).filter((k) => k.startsWith("p_")).every((k) => h2[k] === base.kiem[k]) && warns.length === 1 && pageErrors.length === e2,
        `${warns.length} warning(s) ${pageErrors.slice(e2).join(" | ")}`);
      await page.unrouteAll();
    }
  }
  // wrong flag values: no set, nothing fetched (the complete fixtures are served, so a wrongly accepted flag would show)
  {
    const hits = [];
    await serveFx(page, "hero-c1", heroSword, hits); await serveFx(page, "diep-c1", diep, hits);
    const bases = {};
    for (const q of ["art=reset-c&hero=bogus", "art=reset-c&hero=", "art=reset-c&hero=C1", "hero=c1", "art=trial&hero=c1", "art=reset-c&diep=bogus", "art=reset-c&diep=", "diep=c1", "art=trial&diep=c1"]) {
      const bare = q.replace(/&?(hero|diep)=[^&]*/, "") || "none=1";
      bases[bare] ??= await load(`${bare}&kit=kiem`);
      hits.length = 0;
      const h = await load(`${q}&kit=kiem`), inst = await installed();
      const wrong = compare(h, bases[bare], () => undefined, []);
      check(`?${q}: no character set (every texture as without the flag, nothing fetched)`, !wrong.length && !hits.length && !inst.hero && !inst.diep, `${wrong.slice(0, 5).join(", ")} ${hits.length} request(s)`);
    }
    await page.unrouteAll();
  }
  check("no uncaught page error in any character-set run", !pageErrors.length, pageErrors.slice(0, 3).join(" | "));
  await page.close();

  // the validator: a valid fixture passes; a broken one fails with each defect reported against its key
  {
    const os = require("os"), { spawnSync } = require("child_process");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cuuvuc-charset-")), run = (dir) => spawnSync(process.execPath, [path.join(__dirname, "validate-atlas.cjs"), path.join(dir, "trial.json")], { env: { ...process.env, GAME_URL: URL0 }, encoding: "utf8" });
    try {
      // valid: the hero with the reserved red inside a declared thread rectangle
      const good = cloneFx(heroSword), f0 = good.atlasJson.frames["sword/p_idle0"], c0 = good.manifest.frames.sword.p_idle0;
      const bl = ct.p_idle0;
      const tx = f0.frame.x + (bl.w >> 1) - 8, ty = f0.frame.y + bl.baseline - 2;
      good.img.data.set([0xc8, 0x32, 0x3c, 255], (ty * good.img.w + tx) * 4); c0.thread = [(bl.w >> 1) - 8, bl.baseline - 2, 1, 1];
      writeFx(path.join(tmp, "good"), good);
      const g = run(path.join(tmp, "good"));
      check("validate-atlas: a complete fixture (red only inside its declared thread) passes", g.status === 0, g.stdout.split("\n").filter((l) => l.startsWith("FAIL")).slice(0, 3).join(" | ") || g.stderr.slice(0, 200));
      // table columns: status, weapon, key, size, feet, feetX, alpha, red, dup
      const cells = g.stdout.split("\n").filter((l) => /^ok +sword /.test(l)).map((l) => l.trim().split(/\s{2,}/)), fxOf = (k) => cells.find((c) => c[2] === k)?.[5];
      const grounded = cells.filter((c) => c[5] !== "-").length;
      check(`validate-atlas: the feet centre checked on grounded keys only (${grounded} of ${swordKeys.length} sword keys: idle on the anchor, run strides and air frames not checked)`,
        fxOf("p_idle0") === "+0" && fxOf("p_run1") === "-" && fxOf("p_apex") === "-" && fxOf("p_death3") === "-" && grounded >= 30 && grounded < swordKeys.length,
        `p_idle0 ${fxOf("p_idle0")}, p_run1 ${fxOf("p_run1")}, p_apex ${fxOf("p_apex")}`);
      const wide = charFixture("hero", { sword: swordC, staff: staffC }, 5, { cell: [100, 110], anchor: [40, 96] });
      writeFx(path.join(tmp, "wide"), wide);
      const wv = run(path.join(tmp, "wide"));
      check("validate-atlas: a sword + staff fixture in a 100×110 cell (anchor 40, 96) passes: feet checked against the declared sole row", wv.status === 0, wv.stdout.split("\n").filter((l) => l.startsWith("FAIL")).slice(0, 3).join(" | ") || wv.stderr.slice(0, 200));
      const gd = cloneFx(diep); writeFx(path.join(tmp, "diep"), gd);
      const d = run(path.join(tmp, "diep"));
      check("validate-atlas: a complete Diệp fixture passes", d.status === 0, d.stdout.split("\n").filter((l) => l.startsWith("FAIL")).slice(0, 3).join(" | ") || d.stderr.slice(0, 200));
      // broken: one defect per key
      const bad = cloneFx(heroSword), A = bad.atlasJson.frames, W = bad.img.w, at = (k) => A[`sword/${k}`].frame;
      const setPx = (k, x, y, rgba) => bad.img.data.set(rgba, ((at(k).y + y) * W + at(k).x + x) * 4);
      delete bad.manifest.frames.sword.p_idle1;                                                        // missing key
      const r0 = ct.p_run0; setPx("p_run0", r0.w >> 1, r0.baseline, [10, 10, 10, 128]);                  // soft alpha
      const r1 = ct.p_run1; for (let x = 0; x < r1.w; x++) setPx("p_run1", x, r1.baseline, [0, 0, 0, 0]); // feet one row up
      const r2 = ct.p_run2; setPx("p_run2", r2.w >> 1, r2.baseline - 5, [0xc8, 0x32, 0x3c, 255]);        // reserved red, no thread
      const r3 = at("p_run3"), r4 = at("p_run4");                                                          // p_run4 = p_run3
      for (let y = 0; y < r3.h; y++) for (let x = 0; x < r3.w; x++) bad.img.data.set(bad.img.data.subarray(((r3.y + y) * W + r3.x + x) * 4, ((r3.y + y) * W + r3.x + x) * 4 + 4), ((r4.y + y) * W + r4.x + x) * 4);
      A["sword/p_aS"].sourceSize.w += 2;                                                                   // wrong cell size
      bad.manifest.frames.sword.p_bogus = { atlas: bad.atlas, frame: "sword/p_idle0" };                    // extra key
      bad.manifest.frames.sword.p_aim = { atlas: bad.atlas, frame: "sword/p_idle0" };                      // a key the sword kit never shows
      delete bad.manifest.provenance;
      bad.manifest.mirror = "no";                                                                          // not a boolean
      A["sword/p_heal1"].frame.x = W + 8;                                                                   // outside the atlas
      { const f = at("p_idle2"), row = (y) => bad.img.data.slice(((f.y + y) * W + f.x) * 4, ((f.y + y) * W + f.x + f.w) * 4);
        for (let y = 0; y < f.h; y++) { const r = row(y); bad.img.data.fill(0, ((f.y + y) * W + f.x) * 4, ((f.y + y) * W + f.x + f.w) * 4); bad.img.data.set(r.subarray(0, (f.w - 5) * 4), ((f.y + y) * W + f.x + 5) * 4); } } // feet 5 px forward
      writeFx(path.join(tmp, "bad"), bad);
      const b = run(path.join(tmp, "bad")), lines = b.stdout.split("\n"), row = (k, re) => lines.some((l) => l.startsWith("FAIL") && l.includes(` ${k} `) && re.test(l));
      const want = { "missing key p_idle1": row("p_idle1", /MISSING/), "soft alpha p_run0": row("p_run0", /soft px/), "feet p_run1": row("p_run1", /≠/),
        "red p_run2": row("p_run2", /#C8323C/), "duplicate p_run4": row("p_run4", /= p_run3/), "size p_aS": row("p_aS", /74×76 ≠ 72×76/),
        "extra key p_bogus": lines.some((l) => /FAIL .*p_bogus is not one the game shows/.test(l)), "p_aim with the sword": lines.some((l) => /FAIL .*p_aim is not one the game shows with the sword/.test(l)),
        "provenance": lines.some((l) => /FAIL .*provenance/.test(l)), "mirror": lines.some((l) => /FAIL .*mirror must be true or false/.test(l)),
        "outside the atlas p_heal1": row("p_heal1", /frame outside the/), "feet centre p_idle2": row("p_idle2", /\+5 \(> ±3\)/) };
      const missed = Object.entries(want).filter(([, v]) => !v).map(([k]) => k);
      check("validate-atlas: a broken fixture fails (exit 1) with each defect reported on its key", b.status === 1 && !missed.length, `exit ${b.status}; not reported: ${missed.join(", ")}`);
      const others = lines.filter((l) => l.startsWith("FAIL") && !/ p_(idle1|idle2|run0|run1|run2|run4|aS|heal1) |p_bogus|p_aim|provenance|mirror|sword\/p_idle1 is not used/.test(l));
      check("validate-atlas: no other key of the broken fixture reported", !others.length, others.slice(0, 3).join(" | "));
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// 11. the E1 approach plate (`&approach=e1a`)

async function approachChecks(browser) {
  const SRC = path.join(__dirname, "e1-approach/plate/thanh-moc-approach.png"), PUB = path.join(__dirname, "../../public/art/trial/e1-approach");
  const man = JSON.parse(fs.readFileSync(path.join(PUB, "trial.json"), "utf8")), sha = (f) => require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex");
  const pubFile = path.join(PUB, man.approach.file.replace("{n}", "3"));
  const pubSha = sha(pubFile), srcMan = path.join(__dirname, "e1-approach/plate/manifest.json");
  check("approach: the served plate has the SHA-256 its trial.json declares", man.approach.sha256[path.basename(pubFile)] === pubSha, pubSha);
  if (fs.existsSync(SRC) && fs.existsSync(srcMan))
    check("approach: the served plate is the source plate byte for byte (SHA-256 as the art packet's manifest)",
      sha(SRC) === pubSha && JSON.parse(fs.readFileSync(srcMan, "utf8")).sha256 === pubSha, sha(SRC));
  else console.log(`SKIP approach source comparison: ${path.relative(process.cwd(), SRC)} or its manifest not found on this branch`);
  const src = png.read(pubFile);

  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  const warns = [], hits = [], errs = [];
  page.on("console", (m) => { if (m.type() === "warning" && m.text().includes("art trial")) warns.push(m.text()); });
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("request", (r) => { if (r.url().includes("/e1-approach/")) hits.push(r.url()); });
  const BASE = "quick=1&stage=ch1-boss-mocGiac&zoom=3&kit=kiem";
  const go = async (q) => { warns.length = 0; hits.length = 0; await page.goto(url(`${BASE}${q ? `&${q}` : ""}`)); await stageReady(page); await page.waitForTimeout(200); };
  /** Everything the plates may hide, and everything that must stay as it was. */
  const scene = () => page.evaluate(() => {
    const s = window.__cuuVuc.scene.getScene("Stage"), P = s.plate, r = (i) => i && [i.x, i.y, i.displayWidth, i.displayHeight, i.scrollFactorX, i.depth];
    return {
      e1: P ? r(P.img) : null, e1w: P?.img.texture.getSourceImage().width, wide: P?.wide, ap: r(P?.approach?.img), apScale: P?.approach?.scale,
      apTex: window.__cuuVuc.textures.exists("trial:approach"),
      tufts: s.tufts.filter((t) => t.visible).map((t) => t.x),
      backdrop: s.backdrop.map((b) => [b.ts.depth, b.ts.visible]), floor: s.floorArt.map((f) => [f.depth, f.visible]),
      shrine: [s.shrine.x, s.shrine.y, s.shrine.depth, s.shrine.originX, s.shrine.originY], herbs: s.herbs.map((h) => [h.img.x, h.baseY, h.img.depth]),
      player: s.player.depth, ally: s.ally ? s.ally.depth : null, leaves: s.leaves.map((l) => l.img.depth), motes: s.motes.map((m) => m.img.depth),
      inter: s.interactables.map((i) => [i.x, i.y, i.range]),
    };
  });
  const texHash = () => page.evaluate(() => {
    const t = window.__cuuVuc.textures.get("trial:approach").getSourceImage(), c = document.createElement("canvas"); c.width = t.width; c.height = t.height;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(t, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
    for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
    return `${c.width}x${c.height}:${(h >>> 0).toString(16)}`;
  });

  await go("art=reset-c&arena=e1");
  const e1a = await arena(page), e1s = await scene();
  await go("art=reset-c&arena=e1&approach=e1a");
  const on = await arena(page), ons = await scene(), onHits = [...hits], onErrs = errs.length;
  const ap = ons.ap, e1 = ons.e1;
  check("approach=e1a: plate at world x 0–300, y 90–360 (view 0–270), 900×810 texture (3×), scroll factor 1, the E1 plate's depth",
    !!ap && ap[0] === 0 && ap[1] === 90 && ap[2] === 300 && ap[3] === 270 && ap[4] === 1 && ons.apScale === 3 && !!e1 && ap[5] === e1[5], JSON.stringify({ ap, e1 }));
  check("approach=e1a: joins the E1 plate at x 300 edge to edge (no gap, no overlap), E1 unchanged (x 300–980, 2040 px)",
    !!ap && !!e1 && ap[0] + ap[2] === e1[0] && e1[0] === 300 && e1[2] === 680 && ons.e1w === 2040 && JSON.stringify(e1) === JSON.stringify(e1s.e1));
  {
    const got = await texHash(), want = fnv(src.w, src.h, src.data);
    check("approach=e1a: the texture is the source plate's pixels exactly (900×810 RGB)", got === want, `${got} vs ${want}`);
  }
  {
    const cb = on.camBounds, x0 = Math.min(ap[0], e1[0]), x1 = Math.max(ap[0] + ap[2], e1[0] + e1[2]), y0 = Math.max(ap[1], e1[1]), y1 = Math.min(ap[1] + ap[3], e1[1] + e1[3]);
    check("approach=e1a: the two plates cover the whole camera range (x 0–980, y 90–360) at every scroll", x0 <= cb[0] && x1 >= cb[0] + cb[2] && y0 <= cb[1] && y1 >= cb[1] + cb[3], `plates ${x0}–${x1}×${y0}–${y1}, camera ${JSON.stringify(cb)}`);
    const depth = ap[5], over = ons.backdrop.filter(([d, v]) => v && d >= depth).length + ons.floor.filter(([d, v]) => v && d >= depth).length;
    check("approach=e1a: no tuft over the plates (x 0–980), v0.9 backdrop and floor only under them, the front layer hidden",
      ons.tufts.filter((x) => x >= 0 && x <= 980).length === 0 && over === 0 && ons.backdrop.some(([d, v]) => d > depth && !v), JSON.stringify({ tufts: ons.tufts, backdrop: ons.backdrop, floor: ons.floor }));
    const front = (d) => d > depth;
    check("approach=e1a: shrine, herbs, hero, Diệp and the front leaves draw over the plate",
      front(ons.shrine[2]) && ons.herbs.length === 2 && ons.herbs.every((h) => front(h[2])) && front(ons.player) && ons.ally !== null && front(ons.ally) && ons.leaves.filter(front).length === e1s.leaves.filter((d) => d > e1s.e1[5]).length,
      JSON.stringify({ shrine: ons.shrine[2], herbs: ons.herbs.map((h) => h[2]), player: ons.player, ally: ons.ally, leaves: ons.leaves }));
    const sameK = (k) => JSON.stringify(on[k]) === JSON.stringify(e1a[k]);
    const keys = ["solids", "camBounds", "world", "body", "groundY"];
    const pos = JSON.stringify([ons.shrine.slice(0, 2), ons.shrine.slice(3), ons.herbs.map((h) => h.slice(0, 2)), ons.inter]) === JSON.stringify([e1s.shrine.slice(0, 2), e1s.shrine.slice(3), e1s.herbs.map((h) => h.slice(0, 2)), e1s.inter]);
    check("approach=e1a: only visuals change: colliders, camera and world bounds, player body, ground, shrine/herb/interactable positions as with arena=e1",
      keys.every(sameK) && pos && ons.motes.join() === e1s.motes.join() && ons.leaves.join() === e1s.leaves.join(), keys.filter((k) => !sameK(k)).join(" ") + (pos ? "" : " positions"));
    check("approach=e1a: no warning, no page error, only its trial.json and plate fetched",
      warns.length === 0 && onErrs === 0 && onHits.length === 2 && onHits.some((u) => u.endsWith("/trial.json")) && onHits.some((u) => u.endsWith(path.basename(pubFile))), JSON.stringify(onHits));
  }
  // fallback: exactly `&arena=e1` (the same scene, no approach texture), one warning
  const asE1 = (s) => JSON.stringify({ ...s, apTex: undefined }) === JSON.stringify({ ...e1s, apTex: undefined }) && !s.apTex && !s.ap;
  for (const [what, glob, route] of [
    ["plate missing", "**/art/trial/e1-approach/*.png", (r) => r.abort()],
    ["plate corrupt", "**/art/trial/e1-approach/*.png", (r) => r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("not a png") })],
    ["plate answered with index.html", "**/art/trial/e1-approach/*.png", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html></html>" })],
    ["trial.json missing", "**/art/trial/e1-approach/trial.json", (r) => r.abort()],
  ]) {
    await page.route(glob, route);
    await go("art=reset-c&arena=e1&approach=e1a");
    const f = await arena(page), fs2 = await scene(), same = ["solids", "camBounds", "world", "body", "groundY"].every((k) => JSON.stringify(f[k]) === JSON.stringify(e1a[k]));
    check(`approach=e1a, ${what}: exactly arena=e1 (E1 plate, tufts, backdrop, floor, shrine depth 1), one warning, no page error`,
      asE1(fs2) && same && fs2.shrine[2] === 1 && warns.length === 1 && errs.length === onErrs, `${warns.length} warning(s) ${JSON.stringify(fs2.ap)}`);
    await page.unrouteAll();
  }
  {
    // the E1 plate itself missing: the Reset C screen plate, no approach plate drawn over it
    await page.route("**/art/trial/environment-e1/*.png", (r) => r.abort());
    await go("art=reset-c&arena=e1&approach=e1a");
    const f = await scene();
    check("approach=e1a, E1 plate missing: the Reset C screen plate, no approach plate, shrine depth 1", f.wide === false && !f.ap && f.shrine[2] === 1, JSON.stringify({ wide: f.wide, ap: f.ap }));
    await page.unrouteAll();
  }
  // wrong values or combinations: no approach plate, nothing fetched, the scene as without the flag
  for (const q of ["art=reset-c&arena=e1&approach=E1A", "art=reset-c&arena=e1&approach=e1b", "art=reset-c&arena=e1&approach=", "art=reset-c&approach=e1a",
    "art=reset-c&arena=wide&approach=e1a", "arena=e1&approach=e1a", "approach=e1a", "art=trial&arena=e1&approach=e1a"]) {
    const bare = q.replace(/&?approach=[^&]*/, "");
    await go(bare); const base = await scene();
    await go(q); const s2 = await scene();
    check(`?${q}: no approach plate, nothing fetched, the scene as without it`, !s2.ap && !s2.apTex && hits.length === 0 && JSON.stringify(s2) === JSON.stringify(base), `${hits.length} fetched`);
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

  // 1. storage
  const SEED = { "cuu-vuc-save": JSON.stringify({ v: 1, name: "Player", stage: "ch1-trail", createdAt: 1, updatedAt: 2, checkpoint: null, herbCap: 2, taken: [], flags: {}, done: [], items: [] }),
    "cuu-vuc-flags": JSON.stringify({ PROLOGUE_DONE: true }), "cuu-vuc-settings": JSON.stringify({ v: 1, volume: 0.3 }) };
  for (const [q, scene] of [["arttrial=1", "ArtTrial"], ["arttrial=reset-c", "ArtTrial"], ["art=reset-c", "Title"], ["art=trial", "Title"]]) {
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } });
    await ctx.addInitScript((seed) => { if (!sessionStorage.getItem("seeded")) { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem("seeded", "1"); } }, SEED);
    const page = await ctx.newPage();
    await page.goto(url(`${q}&zoom=1`)); await sceneReady(page, scene); await page.waitForTimeout(500);
    const after = await page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(SEED));
    const same = Object.keys(SEED).every((k) => after[k] === SEED[k]);
    check(`storage untouched by ?${q}`, same, same ? "" : JSON.stringify(after));
    await ctx.close();
  }

  // 2. fallback
  {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    const hashes = () => page.evaluate(() => {
      const out = {};
      for (const k of window.__cuuVuc.textures.getTextureKeys().filter((k) => k.startsWith("bg:"))) {
        const src = window.__cuuVuc.textures.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
        const g = c.getContext("2d"); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
        for (let i = 0; i < d.length; i += 7) { h ^= d[i]; h = Math.imul(h, 16777619); } out[k] = h >>> 0;
      }
      return out;
    });
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=1")); await stageReady(page);
    const official = await hashes();
    await page.route("**/art/trial/batch-a/bg/**", (r) => r.abort());
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=1&art=trial&artbg=1")); await stageReady(page);
    const fell = await hashes();
    const keys = Object.keys(official);
    check("Batch A backdrop missing: official layers used", keys.length === 5 && keys.every((k) => fell[k] === official[k]), `${keys.filter((k) => fell[k] === official[k]).length}/${keys.length} official`);
    await page.unroute("**/art/trial/batch-a/bg/**");
    await page.route("**/art/trial/reset-c/arena-*", (r) => r.abort());
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=1&art=reset-c")); await stageReady(page);
    const a = await arena(page);
    check("Reset C plate missing: v0.9 arena shown", !a.plate && a.backdropVisible.every(Boolean) && a.floorVisible.every(Boolean) && a.tuftsVisible > 0);
    await page.close();
  }

  // 3. Reset C: only visuals change, only in its arena
  for (const zoom of [1, 3]) {
    const page = await browser.newPage({ viewport: { width: 480 * zoom, height: 270 * zoom } });
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=${zoom}`)); await stageReady(page);
    const base = await arena(page);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=${zoom}&art=reset-c`)); await stageReady(page);
    const on = await arena(page);
    check(`zoom ${zoom}: plate on at ${zoom}x, 480×270 view px, screen space`, !!on.plate && on.plate.scale === zoom && on.plate.w === 480 && on.plate.h === 270 && on.plate.sf === 0, JSON.stringify(on.plate));
    check(`zoom ${zoom}: backdrop, ground tiles and tufts hidden`, on.backdropVisible.every((v) => !v) && on.floorVisible.every((v) => !v) && on.tuftsVisible === 0);
    const same = (k) => JSON.stringify(on[k]) === JSON.stringify(base[k]);
    check(`zoom ${zoom}: colliders, camera bounds, world bounds, player body, ground unchanged`, ["solids", "camBounds", "world", "body", "groundY"].every(same),
      ["solids", "camBounds", "world", "body", "groundY"].filter((k) => !same(k)).join(" "));
    await page.close();
  }
  {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    await page.goto(url("quick=1&stage=ch1-deep&zoom=1&art=reset-c")); await stageReady(page);
    const a = await arena(page);
    check("Reset C outside its arena: no plate, v0.9 art", !a.plate && a.backdropVisible.every(Boolean) && a.floorVisible.every(Boolean));
    await page.close();
  }

  // 4. review page numbers
  {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    for (const [set, n, want] of [["1", "1.5", 1], ["1", "100", 9], ["1", "Infinity", 1], ["1", "-3", 1], ["reset-c", "100", 7], ["reset-c", "2", 2]]) {
      await page.goto(url(`arttrial=${set}&page=${n}&zoom=1`)); await page.waitForFunction(() => window.__artTrialReady, null, { timeout: 30000 });
      const got = await page.evaluate(() => window.__cuuVuc.scene.getScene("ArtTrial").page + 1);
      check(`review ?arttrial=${set}&page=${n} → page ${want}`, got === want, `got ${got}`);
    }
    await page.close();
  }

  // 5. whitelist: unknown or empty values are no trial
  for (const q of ["art=foo", "art=", "arttrial=", "arttrial=foo", "art=TRIAL", "arttrial=RESET-C"]) {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    await page.goto(url(`${q}&zoom=1`)); await sceneReady(page, "Title");
    const r = await page.evaluate(() => ({ key: window.__cuuVucSaveKey, review: window.__cuuVuc.scene.isActive("ArtTrial"),
      trialTex: window.__cuuVuc.textures.getTextureKeys().filter((k) => k.startsWith("trial:")).length }));
    check(`?${q} is no trial`, r.key === "cuu-vuc-save" && !r.review && r.trialTex === 0, JSON.stringify(r));
    await page.close();
  }

  // 6. the 3× default at zoom 4, and the arena-wide plate
  {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=4&art=reset-c")); await stageReady(page);
    const a = await arena(page);
    check("zoom 4: the 3× plate by default", a.plate?.scale === 3, JSON.stringify(a.plate));
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=4&art=reset-c&arenares=4")); await stageReady(page);
    check("zoom 4: &arenares=4 still picks the 4× plate", (await arena(page)).plate?.scale === 4);
    await page.close();
  }
  for (const zoom of [1, 3]) {
    const page = await browser.newPage({ viewport: { width: 480 * zoom, height: 270 * zoom } });
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=${zoom}`)); await stageReady(page);
    const base = await arena(page);
    await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=${zoom}&art=reset-c&arena=wide`)); await stageReady(page);
    // walk in until the arena locks (the camera then keeps to the arena: scrollX 300…480)
    for (let i = 0; i < 60 && !(await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").engaged)); i++) { await page.keyboard.down("KeyD"); await page.waitForTimeout(120); await page.keyboard.up("KeyD"); }
    const w = await page.evaluate(() => {
      const s = window.__cuuVuc.scene.getScene("Stage"), i = s.plate?.img, c = s.cameras.main, b = c._bounds;
      return i ? { wide: s.plate.wide, scale: s.plate.scale, sf: i.scrollFactorX, rect: [i.x, i.y, i.displayWidth, i.displayHeight], cam: [b.x, b.y, b.width, b.height],
        tuftsInside: s.tufts.filter((t) => t.visible && t.x >= i.x && t.x <= i.x + i.displayWidth).length,
        tuftsOutside: s.tufts.filter((t) => t.visible).length, front: s.backdrop.filter((l) => l.ts.depth > i.depth && l.ts.visible).length } : null;
    });
    const covers = w && w.rect[0] <= w.cam[0] && w.rect[0] + w.rect[2] >= w.cam[0] + w.cam[2] && w.rect[1] <= w.cam[1] && w.rect[1] + w.rect[3] >= w.cam[1] + w.cam[3];
    check(`zoom ${zoom}: arena-wide plate in world space at ${Math.min(3, zoom)}×, covering the locked camera's whole range (both ends)`, !!w && w.wide && w.sf === 1 && w.scale === Math.min(3, zoom) && covers, JSON.stringify(w));
    check(`zoom ${zoom}: arena-wide: tufts over it and the foreground layer hidden, the rest outside kept`, !!w && w.tuftsInside === 0 && w.tuftsOutside > 0 && w.front === 0);
    const on = await arena(page), same = (k) => JSON.stringify(on[k]) === JSON.stringify(base[k]);
    check(`zoom ${zoom}: arena-wide: colliders, world bounds, player body, ground unchanged`, ["solids", "world", "body", "groundY"].every(same));
    await page.close();
  }

  // 7. boss candidates (Batch D and D2): exact mirrored frames, atomic fallback; unknown boss values
  const KEYS = ["idle0", "idle1", "walk0", "walk1", "walk2", "walk3", "low", "sweep", "rear", "stomp", "charge", "bleed", "bow", "hurt", "stun", "down"].map((k) => `mg_${k}`);
  /** A 16-cell test atlas (flat coloured blocks, one colour per cell): only to exercise the loader, never shipped. */
  const fixture = (n, image) => {
    const img = png.blank(400 * n, 270), frames = {};
    for (let i = 0; i < n; i++) {
      for (let y = 100; y < 270; y++) for (let x = 107; x < 257; x++) { const o = (y * img.w + i * 400 + x) * 4; img.data.set([40 + i * 10, 200 - i * 8, 90, 255], o); }
      frames[KEYS[i]] = { frame: { x: i * 400, y: 0, w: 400, h: 270 }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: 400, h: 270 }, sourceSize: { w: 400, h: 270 } };
    }
    return { png: png.encode(img), json: JSON.stringify({ frames, meta: { image, size: { w: img.w, h: 270 }, scale: "1" } }) };
  };
  const mgHashes = (page) => page.evaluate(() => {
    const out = {}, tm = window.__cuuVuc.textures;
    for (const k of tm.getTextureKeys().filter((k) => /^(mg_|p_idle0$|d_idle0$|bg:)/.test(k))) {
      const src = tm.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
      const g = c.getContext("2d"); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 2166136261;
      for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } out[k] = h >>> 0;
    }
    return out;
  });
  const boss = (page) => page.evaluate(() => { const b = window.__cuuVuc.scene.getScene("Stage").boss; return { key: b.texture.key, body: [b.body.width, b.body.height, b.body.offset.x, b.body.offset.y] }; });
  {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    const warns = []; page.on("console", (m) => { if (m.type() === "warning" && m.text().includes("art trial")) warns.push(m.text()); });
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=1&art=reset-c")); await stageReady(page);
    const v09 = await mgHashes(page), v09boss = await boss(page);
    const othersSame = (h) => Object.keys(v09).filter((k) => !k.startsWith("mg_")).every((k) => h[k] === v09[k]);
    const hashesByBoss = {};
    for (const [flag, dir] of [["d", "batch-d"], ["d2", "batch-d2"], ["d3", "batch-d3"]]) {
      const atlas = JSON.parse(fs.readFileSync(path.join(__dirname, `../../public/art/trial/${dir}/trial.json`), "utf8")).atlases[0];
      // the delivered atlas: every mg_* texture is its cell, mirrored, pixel for pixel
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1&art=reset-c&boss=${flag}`)); await stageReady(page);
      const art = await mgHashes(page), b = await boss(page); hashesByBoss[flag] = art;
      const exact = await page.evaluate(({ keys, atlas }) => {
        const tm = window.__cuuVuc.textures, at = tm.get(`trial:${atlas}`), src = at.getSourceImage();
        const a = document.createElement("canvas"); a.width = src.width; a.height = src.height; const ag = a.getContext("2d"); ag.drawImage(src, 0, 0);
        let same = 0;
        for (const k of keys) {
          const fr = at.get(k), cell = ag.getImageData(fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight).data;
          const t = tm.get(k).getSourceImage(), c = document.createElement("canvas"); c.width = t.width; c.height = t.height;
          const g = c.getContext("2d"); g.drawImage(t, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width;
          let ok = c.width === fr.cutWidth && c.height === fr.cutHeight;
          for (let y = 0; ok && y < c.height; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4, j = (y * w + (w - 1 - x)) * 4;
            if (d[i] !== cell[j] || d[i + 1] !== cell[j + 1] || d[i + 2] !== cell[j + 2] || d[i + 3] !== cell[j + 3]) { ok = false; break; }
          }
          if (ok) same++;
        }
        return same;
      }, { keys: KEYS, atlas });
      check(`boss=${flag}, delivered atlas: all 16 mg_* frames are its pixels mirrored exactly, nothing else changed, same hurtbox`,
        exact === 16 && KEYS.every((k) => art[k] !== v09[k]) && othersSame(art) && JSON.stringify(b.body) === JSON.stringify(v09boss.body), `${exact}/16 exact`);
      // the atlas missing: the whole v0.9 boss
      warns.length = 0;
      await page.route(`**/art/trial/${dir}/${atlas}.*`, (r) => r.abort());
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1&art=reset-c&boss=${flag}`)); await stageReady(page);
      const none = await mgHashes(page);
      check(`boss=${flag}, atlas missing: the v0.9 boss, every texture as without it`, Object.keys(v09).every((k) => none[k] === v09[k]) && warns.length > 0, `${warns.length} warning(s)`);
      await page.unrouteAll();
      // 15 of 16 frames: none used
      const f = fixture(15, `${atlas}.png`);
      await page.route(`**/art/trial/${dir}/${atlas}.png`, (r) => r.fulfill({ status: 200, contentType: "image/png", body: f.png }));
      await page.route(`**/art/trial/${dir}/${atlas}.json`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: f.json }));
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1&art=reset-c&boss=${flag}`)); await stageReady(page);
      const h15 = await mgHashes(page);
      check(`boss=${flag}, 15 of 16 frames: none used, the whole v0.9 boss`, KEYS.every((k) => h15[k] === v09[k]) && othersSame(h15));
      await page.unrouteAll();
    }
    check("boss=d, d2 and d3 are different art (each kept for comparison)", KEYS.every((k) => hashesByBoss.d[k] !== hashesByBoss.d2[k] && hashesByBoss.d3[k] !== hashesByBoss.d2[k] && hashesByBoss.d3[k] !== hashesByBoss.d[k]));
    // unknown or empty boss values, and a boss flag without the Reset C trial: no boss trial
    // each against the same URL without the boss flag (Batch A, for one, has its own mg_idle frames)
    for (const q of ["art=reset-c&boss=d4", "art=reset-c&boss=D3", "art=reset-c&boss=", "art=reset-c&boss=D2", "boss=d2", "art=trial&boss=d2"]) {
      const bare = q.replace(/&?boss=[^&]*/, "");
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1${bare ? `&${bare}` : ""}`)); await stageReady(page);
      const base = await mgHashes(page);
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1&${q}`)); await stageReady(page);
      const h = await mgHashes(page), atl = await page.evaluate(() => window.__cuuVuc.textures.getTextureKeys().filter((k) => /^trial:mocgiac-batch-d/.test(k)).length);
      check(`?${q}: no boss trial (boss frames as without the flag, no boss atlas loaded)`, KEYS.every((k) => h[k] === base[k]) && atl === 0, `${atl} boss atlases`);
    }
    await page.close();
  }

  // 8. environment E1 (`&arena=e1`): world-aligned over x 300–980; missing or corrupt: the Reset C plate instead
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
    const warns = []; page.on("console", (m) => { if (m.type() === "warning" && m.text().includes("art trial")) warns.push(m.text()); });
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=3")); await stageReady(page);
    const base = await arena(page);
    await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=3&art=reset-c&arena=e1")); await stageReady(page);
    const on = await arena(page);
    const rect = await page.evaluate(() => { const i = window.__cuuVuc.scene.getScene("Stage").plate?.img; return i ? [i.x, i.y, i.displayWidth, i.displayHeight, i.scrollFactorX, i.texture.getSourceImage().width] : null; });
    check("arena=e1: world plate at x 300–980, y 90–360 (view 0–270), 2040 px texture, scroll factor 1",
      !!rect && rect[0] === 300 && rect[1] === 90 && rect[2] === 680 && rect[3] === 270 && rect[4] === 1 && rect[5] === 2040, JSON.stringify(rect));
    check("arena=e1: covers the locked camera (scrollX 300–480) and the camera after the defeat (scrollX 500, view to 980)", !!rect && rect[0] <= 300 && rect[0] + rect[2] >= 980);
    const same = (k) => JSON.stringify(on[k]) === JSON.stringify(base[k]);
    check("arena=e1: colliders, camera bounds, world bounds, player body, ground unchanged", ["solids", "camBounds", "world", "body", "groundY"].every(same), ["solids", "camBounds", "world", "body", "groundY"].filter((k) => !same(k)).join(" "));
    for (const [what, route] of [["missing", (r) => r.abort()], ["corrupt", (r) => r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("not a png") })]]) {
      warns.length = 0;
      await page.route("**/art/trial/environment-e1/*.png", route);
      await page.goto(url("quick=1&stage=ch1-boss-mocGiac&zoom=3&art=reset-c&arena=e1")); await stageReady(page);
      const f = await arena(page), w = await page.evaluate(() => window.__cuuVuc.scene.getScene("Stage").plate?.wide);
      check(`arena=e1, plate ${what}: the Reset C screen plate instead (3×, screen space), a warning`, !!f.plate && f.plate.scale === 3 && f.plate.sf === 0 && w === false && warns.length > 0, `${JSON.stringify(f.plate)} ${warns.length} warning(s)`);
      await page.unrouteAll();
    }
    for (const q of ["art=reset-c&arena=E1", "art=reset-c&arena=e2", "arena=e1"]) {
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=3&${q}`)); await stageReady(page);
      const a = await arena(page), e1 = await page.evaluate(() => window.__cuuVuc.textures.exists("trial:arena") && window.__cuuVuc.textures.get("trial:arena").getSourceImage().width === 2040);
      check(`?${q}: no E1 plate`, !e1 && (!a.plate || a.plate.sf === 0), JSON.stringify(a.plate));
    }
    await page.close();
  }

  // 9. HUD prototype (`&hud=compact|fade`, Reset C only); the default HUD unchanged otherwise
  {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    const hud = () => page.evaluate(() => { const u = window.__cuuVuc.scene.getScene("UI"); return { mode: u.hudMode, text: [u.hudText.x, u.hudText.y], fade: !!u.bossG }; });
    const runs = {};
    for (const q of ["", "art=reset-c", "art=reset-c&hud=compact", "art=reset-c&hud=fade", "art=reset-c&hud=bogus", "hud=compact", "art=trial&hud=compact"]) {
      await page.goto(url(`quick=1&stage=ch1-boss-mocGiac&zoom=1${q ? `&${q}` : ""}`)); await stageReady(page);
      runs[q] = await hud();
    }
    const def = JSON.stringify({ mode: null, text: [10, 30], fade: false });
    check("default HUD: counters at (10, 30), no prototype", JSON.stringify(runs[""]) === def && JSON.stringify(runs["art=reset-c"]) === def, JSON.stringify(runs[""]));
    check("hud=compact: counters on the top row (196, 5)", runs["art=reset-c&hud=compact"].mode === "compact" && runs["art=reset-c&hud=compact"].text.join() === "196,5");
    check("hud=fade: the boss bar drawn apart, counters where they were", runs["art=reset-c&hud=fade"].mode === "fade" && runs["art=reset-c&hud=fade"].fade && runs["art=reset-c&hud=fade"].text.join() === "10,30");
    check("hud=bogus, hud without Reset C, hud with Batch A: the default HUD", ["art=reset-c&hud=bogus", "hud=compact", "art=trial&hud=compact"].every((q) => JSON.stringify(runs[q]) === def));
    await page.close();
  }

  await approachChecks(browser);

  await characterSetChecks(browser);

  await browser.close();
  console.log(fails ? `${fails} FAILED` : "all trial checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
