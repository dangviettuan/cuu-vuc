/**
 * Visual regression check for art changes: boots two builds and compares **every texture** pixel for pixel (a hash of
 * each texture's RGBA), for each kit, after the stage has built the hero for that kit's weapon. Screenshots of a running
 * game differ frame to frame; textures do not, so this answers exactly "does this build draw the same art?".
 *
 *   A=http://localhost:4181/ B=http://localhost:4173/ node art/trial/texture-diff.cjs          (main vs this branch)
 *   A=http://localhost:4173/ B="http://localhost:4173/?art=trial" node art/trial/texture-diff.cjs   (what the trial swaps)
 *
 * Runtime text canvases (UUID keys) are left out. Exit code 1 if the two differ (when EXPECT=same, the default).
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const A = process.env.A, B = process.env.B, EXPECT = process.env.EXPECT || "same";
const KITS = ["prologue", "kiem", "anh", "linh", "co"];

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
      if (key.startsWith("__") || key.startsWith("trial:") || /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(key)) continue;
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
    const changed = keys.filter((k) => a[k] !== b[k]);
    report[kit] = { textures: keys.length, changed: changed.length, onlyA: keys.filter((k) => !b[k]), onlyB: keys.filter((k) => !a[k]), keys: changed };
    differ += changed.length;
    console.log(`${kit.padEnd(8)} ${keys.length} textures, ${changed.length} differ${changed.length ? ": " + changed.slice(0, 60).join(" ") + (changed.length > 60 ? " …" : "") : ""}`);
  }
  await browser.close();
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ A, B, report }, null, 1));
  if (EXPECT === "same" && differ) process.exit(1);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
