// Dumps the current in-game (generated) hero textures for the kiem kit as PNGs: identity baseline only.
// Usage: CHROME=<headless shell> node dump_baseline.mjs <port> <outdir> [keys...]
// Reads textures from the running game (no game file touched).
import { createRequire } from "module";
import fs from "fs";
const require = createRequire("/Users/tuandang/Workspace/personal/cuu-vuc/game/package.json");
const { chromium } = require("playwright-core");
const [, , port, outDir, ...keys] = process.argv;
const want = keys.length ? keys : ["p_idle0", "p_idle0_ol"];
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto(`http://localhost:${port}/?quick=1&stage=ch1-boss-mocGiac&zoom=1&kit=kiem`);
await page.waitForFunction(() => !!window.__cuuVuc?.scene?.getScene("Stage")?.player, null, { timeout: 90000 });
await page.waitForTimeout(800);
const r = await page.evaluate((want) => {
  const T = window.__cuuVuc.textures, out = {};
  for (const k of want) {
    if (!T.exists(k)) { out[k] = null; continue; }
    const src = T.get(k).getSourceImage();
    const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
    c.getContext("2d").drawImage(src, 0, 0);
    out[k] = c.toDataURL("image/png");
  }
  return out;
}, want);
for (const [k, v] of Object.entries(r)) {
  if (!v) { console.log("missing", k); continue; }
  fs.writeFileSync(`${outDir}/${k}.png`, Buffer.from(v.split(",")[1], "base64"));
  console.log("wrote", k);
}
await browser.close();
