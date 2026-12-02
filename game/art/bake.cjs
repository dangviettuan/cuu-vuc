/**
 * Maps vector drafts back to pixel art. For each layer:
 * 1. rasterise the SVG at 4× in Chromium (the draft is drawn at 4× the game's resolution);
 * 2. average each 4×4 block down to one game pixel;
 * 3. alpha: fully opaque or fully clear (an ordered 4×4 Bayer dither through the half-transparent band, so mist and
 *    soft edges become pixel dither, not blur); `alphaLevels` keeps a few levels instead (light shafts);
 * 4. colour: the nearest colour of the layer's own palette, in OKLab (each depth gets its own band of the realm's
 *    palette, so depth stays readable); `dither` (0–1, the width of the band) dithers where a gradient falls halfway
 *    between two colours (the sky);
 * 5. cleanup: a pixel whose four neighbours agree on another colour takes theirs (no orphan specks).
 *
 *   node art/draft/thanhmoc.mjs && node art/bake.cjs          → public/art/bg/*.png, plus previews in art/draft/out/
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const ROOT = __dirname, DRAFT = path.join(ROOT, "draft", "out"), OUT = path.join(ROOT, "..", "public", "art", "bg");

/** Thanh Mộc's 32-colour master palette (Art Bible §2, concept pick A), split into bands by depth. */
const P = {
  light: "#eef4c4", sky1: "#cfe6a3", sky2: "#a9c98a", sky3: "#7fae6e", sky4: "#5f8f55",
  haze1: "#9cc283", haze2: "#80ab70", haze3: "#6a9a60", far1: "#4f7d4c", far2: "#3f6b42",
  leaf1: "#3a6b3a", leaf2: "#2b5232", canopy: "#21402a",
  bark1: "#6b4e33", bark2: "#4a3524", bark3: "#33251a", rootDark: "#2a1d14", moss: "#5d7a3c", moss2: "#7d9a48", yellow: "#d4b04a",
  near1: "#1d2e1f", near2: "#16231a", near3: "#263b26", rim: "#4e6d3e", fg: "#101a12",
};
const LAYERS = [
  { name: "thanhmoc_far", palette: ["light", "sky1", "sky2", "sky3", "sky4", "haze1", "haze2", "haze3", "far1", "far2"], dither: 0.35 },
  { name: "thanhmoc_shafts", palette: ["light"], alphaLevels: [0, 0.34, 0.67, 1] },
  { name: "thanhmoc_mid", palette: ["bark1", "bark2", "bark3", "rootDark", "moss", "moss2", "leaf1", "leaf2", "canopy", "yellow"], dither: 0.3 },
  { name: "thanhmoc_near", palette: ["near1", "near2", "near3", "rim", "fg"] },
  { name: "thanhmoc_front", palette: ["fg"] },
];

function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}

/** Runs in the page: rasterise, downsample, quantise, clean. Returns PNG data URLs (pixel and 4× nearest preview). */
async function bakeInPage({ svgText, palette, dither, alphaLevels }) {
  const img = new Image();
  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgText)));
  await img.decode();
  const W4 = img.naturalWidth, H4 = img.naturalHeight, w = W4 / 4, h = H4 / 4;
  const big = new OffscreenCanvas(W4, H4), bg = big.getContext("2d");
  bg.drawImage(img, 0, 0);
  const src = bg.getImageData(0, 0, W4, H4).data;

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const oklab = ([r, g, b]) => {
    const R = lin(r), G = lin(g), B = lin(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const pal = palette.map((c) => ({ rgb: hex(c), lab: oklab(hex(c)) }));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  const out = new Uint8ClampedArray(w * h * 4), idx = new Int16Array(w * h).fill(-1), alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
      const i = ((y * 4 + dy) * W4 + x * 4 + dx) * 4, al = src[i + 3] / 255;
      r += src[i] * al; g += src[i + 1] * al; b += src[i + 2] * al; a += al;
    }
    const p = y * w + x, th = BAYER[(y % 4) * 4 + (x % 4)];
    const A = a / 16;
    if (alphaLevels) {
      // nearest two levels, dithered between them
      let lo = 0; while (lo < alphaLevels.length - 2 && alphaLevels[lo + 1] <= A) lo++;
      const l0 = alphaLevels[lo], l1 = alphaLevels[lo + 1], k = (A - l0) / (l1 - l0 || 1);
      alpha[p] = k > th ? l1 : l0;
    } else alpha[p] = A > th ? 1 : 0;
    if (alpha[p] === 0 || a === 0) continue;
    const lab = oklab([r / a, g / a, b / a]);
    const d = pal.map((c, i) => [i, (c.lab[0] - lab[0]) ** 2 + (c.lab[1] - lab[1]) ** 2 + (c.lab[2] - lab[2]) ** 2]).sort((u, v) => u[1] - v[1]);
    let pick = d[0][0];
    if (dither && d.length > 1) {
      // k: 0 on the nearest colour, 0.5 halfway to the next. Dither only within `dither` of halfway (a narrow band).
      const d0 = Math.sqrt(d[0][1]), d1 = Math.sqrt(d[1][1]), k = d0 / (d0 + d1 || 1);
      if (0.5 + (2 * k - 1) / dither * 0.5 > th) pick = d[1][0];
    }
    idx[p] = pick;
  }
  // cleanup: orphans take their neighbours' colour; lone pixels and pinholes go
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -2 : idx[y * w + x]);
  const next = idx.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter((v) => v !== -2);
    if (n.length === 4 && n.every((v) => v === n[0]) && n[0] !== idx[y * w + x]) next[y * w + x] = n[0];
  }
  for (let p = 0; p < w * h; p++) {
    const v = next[p];
    if (v < 0) continue;
    const [r, g, b] = pal[v].rgb;
    out.set([r, g, b, Math.round((alpha[p] || 1) * 255)], p * 4);
  }
  const c = new OffscreenCanvas(w, h); c.getContext("2d").putImageData(new ImageData(out, w, h), 0, 0);
  const toURL = async (cv) => { const blob = await cv.convertToBlob({ type: "image/png" }); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return "data:image/png;base64," + btoa(s); };
  return { png: await toURL(c), w, h };
}

/** A preview: the layers stacked at scroll 0 (shafts at 30% over the far forest), as the game shows them. */
async function compose(page, layers, scale, out) {
  const url = await page.evaluate(async ({ layers, scale }) => {
    const c = new OffscreenCanvas(480 * scale, 270 * scale), g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    for (const l of layers) {
      const img = new Image(); img.src = l.src; await img.decode();
      g.globalAlpha = l.alpha ?? 1;
      g.drawImage(img, 0, 0);
    }
    const blob = await c.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await blob.arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, { layers, scale });
  fs.writeFileSync(out, Buffer.from(url, "base64"));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumPath() });
  const page = await browser.newPage();
  await page.setContent("<html><body></body></html>");
  const baked = {};
  for (const L of LAYERS) {
    const svgText = fs.readFileSync(path.join(DRAFT, `${L.name}.svg`), "utf8");
    const res = await page.evaluate(bakeInPage, { svgText, palette: L.palette.map((k) => P[k]), dither: L.dither || 0, alphaLevels: L.alphaLevels || null });
    fs.writeFileSync(path.join(OUT, `${L.name}.png`), Buffer.from(res.png.split(",")[1], "base64"));
    baked[L.name] = { png: res.png, svg: "data:image/svg+xml;base64," + Buffer.from(svgText).toString("base64"), w: res.w };
    console.log(`${L.name.padEnd(18)} ${res.w}×${res.h}  ${L.palette.length} colours`);
  }
  // previews: the vector draft at 4× and the pixel bake at 4× (nearest), the first 480 px of each layer
  const order = LAYERS.map((l) => l.name);
  const crop = async (src, w, scale) => page.evaluate(async ({ src, w, scale }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = new OffscreenCanvas(480 * scale, 270 * scale), g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    const k = img.naturalWidth / w; // source pixels per game pixel
    g.drawImage(img, 0, 0, 480 * k, 270 * k, 0, 0, 480 * scale, 270 * scale);
    const blob = await c.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await blob.arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return "data:image/png;base64," + btoa(s);
  }, { src, w, scale });
  for (const [kind, scale] of [["draft", 4], ["pixel", 4]]) {
    const layers = [];
    for (const n of order) layers.push({ src: await crop(kind === "draft" ? baked[n].svg : baked[n].png, baked[n].w, scale), alpha: n.endsWith("shafts") ? 0.3 : 1 });
    await compose(page, layers, scale, path.join(DRAFT, `preview_${kind}.png`));
  }
  console.log(`previews: ${path.join(DRAFT, "preview_draft.png")}, preview_pixel.png`);
  await browser.close();
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
