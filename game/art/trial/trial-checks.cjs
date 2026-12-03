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
 * 7. `&boss=d` and `&boss=d2` (Mộc Giác, Batch D and D2): with the delivered atlas, all 16 `mg_*` frames are its
 *    pixels, mirrored, exactly, and nothing else changes (same hurtbox); with the atlas missing, the v0.9 boss; with 15
 *    of 16 frames (a test fixture served by this script, never shipped), none is used. D and D2 differ. Unknown or
 *    empty `boss` values, or a boss flag without the Reset C trial, are no boss trial.
 * 8. `&arena=e1` (environment E1): the plate in world space over x 300–980 (the locked camera and the camera after the
 *    defeat), only visuals changed; a missing or corrupt E1 plate gives the Reset C screen plate; unknown values none.
 * 9. `&hud=compact|fade` (HUD prototype, Reset C only): as specified; otherwise the default HUD, unchanged.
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
    for (const [flag, dir] of [["d", "batch-d"], ["d2", "batch-d2"]]) {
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
    check("boss=d and boss=d2 are different art (D kept for comparison)", KEYS.every((k) => hashesByBoss.d[k] !== hashesByBoss.d2[k]));
    // unknown or empty boss values, and a boss flag without the Reset C trial: no boss trial
    // each against the same URL without the boss flag (Batch A, for one, has its own mg_idle frames)
    for (const q of ["art=reset-c&boss=d3", "art=reset-c&boss=", "art=reset-c&boss=D2", "boss=d2", "art=trial&boss=d2"]) {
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

  await browser.close();
  console.log(fails ? `${fails} FAILED` : "all trial checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
