// Runtime probe: for each kit, load the Mộc Giác boss arena and dump texture keys, sizes, pixel hashes, opaque bounds
// and actor placement. Usage: CHROME=<chrome-headless-shell> node probe.mjs <runtime.json>
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(new URL("../../../../../game/package.json", import.meta.url));
const { chromium } = require("playwright-core");
const exe = process.env.CHROME;
const out = process.argv[2];
const configs = [["noflag", ""], ["prologue", "&kit=prologue"], ["kiem", "&kit=kiem"], ["anh", "&kit=anh"], ["linh", "&kit=linh"], ["co", "&kit=co"]];
const browser = await chromium.launch({ executablePath: exe, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results = {};
for (const [name, flag] of configs) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const logs = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
  const url = `http://localhost:4190/?quick=1&stage=ch1-boss-mocGiac&zoom=1${flag}`;
  await page.goto(url);
  await page.waitForFunction(() => !!window.__cuuVuc?.scene?.getScene("Stage")?.player, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    const g = window.__cuuVuc, st = g.scene.getScene("Stage"), T = g.textures;
    const keys = T.getTextureKeys();
    const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const info = {};
    for (const k of keys) {
      if (!/^(p|d|mg)_/.test(k)) continue;
      const src = T.get(k).getSourceImage();
      const w = src.width, h = src.height;
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const cx = c.getContext("2d"); cx.drawImage(src, 0, 0);
      const d = cx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
      const colors = new Set();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 0) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; colors.add((d[i] << 24 | d[i + 1] << 16 | d[i + 2] << 8 | d[i + 3]) >>> 0); }
      }
      // top of the opaque pixels in a narrow column band around the cell centre (head height, weapon mostly excluded)
      const band = (cxm, half) => { for (let y = 0; y < h; y++) for (let x = cxm - half; x <= cxm + half; x++) if (d[(y * w + x) * 4 + 3] > 0) return y; return null; };
      const hash = hex(await crypto.subtle.digest("SHA-256", d.buffer.slice(0)));
      info[k] = { w, h, bbox: n ? [x0, y0, x1, y1] : null, opaque: n, colors: colors.size, sha256: hash,
        headTop: k.startsWith("p_") && !k.endsWith("_ol") ? band(36, 4) : k.startsWith("d_") && !k.endsWith("_ol") ? band(49, 4) : undefined };
    }
    const geo = (s) => s && ({ tex: s.texture.key, x: s.x, y: s.y, originX: s.originX, originY: s.originY, displayOriginX: s.displayOriginX, displayOriginY: s.displayOriginY,
      flipX: s.flipX, depth: s.depth, body: s.body ? { x: s.body.x, y: s.body.y, w: s.body.width, h: s.body.height, offsetX: s.body.offset.x, offsetY: s.body.offset.y, bottom: s.body.bottom } : null });
    const all = st.children.list;
    const boss = all.find((o) => o.texture && /^mg_/.test(o.texture.key));
    const ally = all.find((o) => o.texture && /^d_/.test(o.texture.key) && !o.texture.key.endsWith("_ol"));
    const outline = all.find((o) => o.texture && /_ol$/.test(o.texture.key));
    return { total: keys.length, keysAll: keys, info, player: geo(st.player), boss: geo(boss), ally: geo(ally), outline: geo(outline),
      renderer: g.renderer.type, groundY: st.def?.groundY ?? null };
  });
  r.url = url; r.logs = logs.filter((l) => !/^log: Phaser|^debug/.test(l)).slice(0, 40);
  results[name] = r;
  console.log(name, "total", r.total, "p", Object.keys(r.info).filter((k) => k.startsWith("p_")).length, "d", Object.keys(r.info).filter((k) => k.startsWith("d_")).length, "mg", Object.keys(r.info).filter((k) => k.startsWith("mg_")).length, "boss", !!r.boss, "ally", !!r.ally);
  await page.close();
}
await browser.close();
fs.writeFileSync(out, JSON.stringify(results, null, 1));
