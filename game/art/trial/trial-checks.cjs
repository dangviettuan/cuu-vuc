/**
 * Art-trial safety checks (issue #12, PR #13 review), against the real build in headless Chromium:
 * 1. Storage: the review scenes and trial runs leave the player's save, legacy flags and settings byte for byte as they
 *    were (trial runs keep their own save key; legacy flags are never migrated in a trial).
 * 2. Fallback: a Batch A backdrop layer that fails to load is replaced by the official one; a Reset C plate that fails
 *    to load leaves the v0.9 arena as it is (nothing hidden).
 * 3. Reset C in its arena: the plate is on, at the expected resolution, and only visuals are hidden: the colliders,
 *    camera bounds, world bounds and the player's body are the same as without the trial. Elsewhere: no plate.
 * 4. The review scene's `&page=` is normalised (1.5 → 1, 100 → last, Infinity → 1, -3 → 1).
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/trial-checks.cjs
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

  await browser.close();
  console.log(fails ? `${fails} FAILED` : "all trial checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
