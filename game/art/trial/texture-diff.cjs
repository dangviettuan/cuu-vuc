/**
 * Visual regression check for art changes: boots two builds and compares **every texture** pixel for pixel (a hash of
 * each texture's RGBA), for each kit, after the stage has built the hero for that kit's weapon. Screenshots of a running
 * game differ frame to frame; textures do not, so this answers exactly "does this build draw the same art?".
 *
 *   A=http://localhost:4181/ B=http://localhost:4173/ node art/trial/texture-diff.cjs          (main vs this branch)
 *   A=http://localhost:4173/ B="http://localhost:4173/?art=trial" node art/trial/texture-diff.cjs   (what the trial swaps)
 *
 *   A=http://localhost:4173/ B="http://localhost:4173/?art=reset-c&chars=b" EXPECT=manifest \
 *     MANIFEST=public/art/trial/reset-c/trial.json node art/trial/texture-diff.cjs    (exactly what the manifest maps)
 *
 * Runtime text canvases (UUID keys) are left out. Exit code 1 when the result is not what was expected:
 * - `EXPECT=same` (default): no texture added, removed or changed.
 * - `EXPECT=manifest`: exactly the manifest's changes, per kit. Changed: every mapped key the kit can use (hero keys
 *   only with their weapon), the outline of each mapped `p_`/`d_` key, the backdrop layers with `artbg=1`, and with
 *   Reset C's `boss=d` / `d2` / `d3` the 16 `mg_*` frames of public/art/trial/batch-d(2)/trial.json (and its atlas, added). Added:
 *   the trial's own textures (`trial:<atlas>`, `trial:arena`), and with Reset C's `arena=e1&approach=e1a` the approach
 *   plate (`trial:approach`, per public/art/trial/e1-approach/trial.json; nothing else). Removed: none. Frames are mapped in every Batch A run,
 *   and in a Reset C run only with `chars=b`; its atlases load only then too.
 * - `EXPECT=report`: print the differences, never fail.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const A = process.env.A, B = process.env.B, EXPECT = process.env.EXPECT || "same";
const KITS = ["prologue", "kiem", "anh", "linh", "co"];
const WEAPON = { prologue: "knife", kiem: "sword", anh: "twin", linh: "staff", co: "crossbow" };

/** What B should differ from A by, for one kit, from the trial manifest (EXPECT=manifest). */
function expected(kit) {
  const m = JSON.parse(fs.readFileSync(process.env.MANIFEST, "utf8"));
  const q = new URL(B).searchParams, resetC = m.id === "reset-c", chars = !resetC || q.get("chars") === "b";
  const changed = new Set(), added = new Set();
  if (chars) for (const [key, f] of Object.entries(m.frames)) {
    if (f.weapons && !f.weapons.includes(WEAPON[kit])) continue;
    changed.add(key);
    if (/^[pd]_/.test(key)) changed.add(`${key}_ol`);
  }
  if (!resetC && q.get("artbg") === "1") for (const b of m.backdrops) changed.add(`bg:${b}`);
  if (chars) for (const a of m.atlases) added.add(`trial:${a}`);
  if (m.arena) added.add("trial:arena");
  // Reset C with &arena=e1&approach=e1a (src/core/mode.ts whitelist): the E1 approach plate, when its manifest is there
  if (resetC && q.get("arena") === "e1" && q.get("approach") === "e1a" && fs.existsSync(path.join(path.dirname(process.env.MANIFEST), "../e1-approach/trial.json")))
    added.add("trial:approach");
  // Reset C with &boss=d or d2: that boss candidate's frames (all 16 together) and its atlas
  const bossDir = { d: "batch-d", d2: "batch-d2", d3: "batch-d3" }[q.get("boss")];
  if (resetC && bossDir) {
    const bm = JSON.parse(fs.readFileSync(path.join(path.dirname(process.env.MANIFEST), `../${bossDir}/trial.json`), "utf8"));
    for (const key of Object.keys(bm.frames)) changed.add(key);
    for (const a of bm.atlases) added.add(`trial:${a}`);
  }
  return { changed, added };
}

function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}
const withQ = (u, q) => `${u}${u.includes("?") ? "&" : "?"}${q}`;

async function hashes(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.__cuuVuc && window.__cuuVuc.scene.getScene("Stage")?.player, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const tm = window.__cuuVuc.textures, out = {};
    for (const key of tm.getTextureKeys()) {
      // runtime textures keyed by a UUID (text canvases) change with timing, not with the art: left out
      if (key.startsWith("__") || /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(key)) continue;
      const src = tm.get(key).getSourceImage();
      if (!src || !src.width) continue;
      const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let h = 2166136261;
      for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
      out[key] = `${c.width}x${c.height}:${(h >>> 0).toString(16)}`;
    }
    return out;
  });
}

(async () => {
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const report = {};
  let differ = 0;
  for (const kit of KITS) {
    const q = `quick=1&stage=ch1-boss-mocGiac&zoom=1&kit=${kit}`;
    const a = await hashes(page, withQ(A, q)), b = await hashes(page, withQ(B, q));
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    const onlyA = keys.filter((k) => !b[k]), onlyB = keys.filter((k) => !a[k]);
    const changed = keys.filter((k) => a[k] && b[k] && a[k] !== b[k]);
    report[kit] = { textures: keys.length, changed: changed.length, onlyA, onlyB, keys: changed };
    let bad = [];
    if (EXPECT === "manifest") {
      const e = expected(kit), miss = (want, got) => [...want].filter((k) => !got.includes(k)), extra = (want, got) => got.filter((k) => !want.has(k));
      bad = [...miss(e.changed, changed).map((k) => `unchanged ${k}`), ...extra(e.changed, changed).map((k) => `changed ${k}`),
        ...miss(e.added, onlyB).map((k) => `not added ${k}`), ...extra(e.added, onlyB).map((k) => `added ${k}`), ...onlyA.map((k) => `removed ${k}`)];
      report[kit].unexpected = bad;
    } else if (EXPECT === "same") bad = [...changed, ...onlyA, ...onlyB];
    differ += bad.length;
    console.log(`${kit.padEnd(8)} ${keys.length} textures, ${changed.length} changed, ${onlyB.length} added, ${onlyA.length} removed` +
      (EXPECT === "manifest" ? (bad.length ? ` — UNEXPECTED: ${bad.slice(0, 40).join(", ")}` : " — exactly as the manifest says") : bad.length ? `: ${bad.slice(0, 60).join(" ")}` : ""));
  }
  await browser.close();
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ A, B, report }, null, 1));
  if (differ) process.exit(1);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
