/**
 * Mechanical audit of the Batch A candidates (issue #12) against the Art Bible and the game's animation contracts.
 * Measures, per frame: opaque bounds, standing height, foot row, body centre, colours, the reserved red (where it is),
 * near-black pixels, and whether the silhouette edge is a coloured outline. Per layer: seams, mirror symmetry and the
 * stretched-column artifact below the ground line. Writes `docs/06-art/review/batch-a/audit.json`.
 *
 *   node art/trial/audit.cjs
 *
 * Numbers here are evidence for a human review, not an approval: they cannot tell whether a pose reads well.
 */
const fs = require("fs");
const path = require("path");
const PNG = require("../png.cjs");

const IN = path.join(__dirname, "batch-a");
const OUT = path.join(__dirname, "../../../docs/06-art/review/batch-a");
fs.mkdirSync(OUT, { recursive: true });

const RESERVED = [0xc8, 0x32, 0x3c];
/** Concept picks v0.1 (docs/06-art/concept-v0.1/picks.md). */
const PICKS = {
  hero: ["#4b5f45", "#8a6a45", "#3f3a33", "#a99a78", "#3a2a20", "#1f1a19", "#d9a27c", "#7a5534", "#5e3f27", "#c8323c"],
  diep: ["#56685a", "#7d8a74", "#3d4640", "#171312", "#c99372", "#6e5233", "#b9c2c4", "#a57a46", "#b6ab8f"],
  thanhmoc: ["#a9c98a", "#5f8f55", "#2f5537", "#2c4630", "#21402a", "#cfe6a3", "#2a2a1c", "#4a3524", "#7ee08a", "#d4b04a"],
};

const hex = (r, g, b) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx / 255 };
}
/** The reserved red's family: saturated reds that read as "the thread" at game scale. */
const isRed = (r, g, b) => { const c = hsv(r, g, b); return (c.h < 14 || c.h > 346) && c.s > 0.55 && c.v > 0.45; };
const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function frames(name) {
  const json = JSON.parse(fs.readFileSync(path.join(IN, name + ".json"), "utf8"));
  const img = PNG.read(path.join(IN, name + ".png"));
  return { img, list: Object.entries(json.frames).map(([k, f]) => ({ key: k, ...f.frame, pivot: f.pivot })) };
}

/** Per-frame measurements. `steel` picks out the weapon's blade colours so the body centre ignores the blade. */
function measure(img, fr) {
  const c = PNG.crop(img, fr.x, fr.y, fr.w, fr.h), { w, h, data } = c;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, partial = 0, black = 0, reserved = 0;
  const cols = new Set(), red = [];
  let edge = 0, edgeDark = 0, edgeBlack = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = data[i + 3];
    if (a && a < 255) partial++;
    if (!a) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    cols.add(hex(r, g, b));
    if (lum(r, g, b) < 0.06) black++;
    if (r === RESERVED[0] && g === RESERVED[1] && b === RESERVED[2]) reserved++;
    if (isRed(r, g, b)) red.push([x, y]);
    if (!A(x - 1, y) || !A(x + 1, y) || !A(x, y - 1) || !A(x, y + 1)) {
      edge++;
      if (lum(r, g, b) < 0.22) edgeDark++;
      if (lum(r, g, b) < 0.06) edgeBlack++;
    }
  }
  // body centre: opaque pixels in the band from the hips to the shoulders (40%–75% of the height up from the feet)
  const H = y1 - y0 + 1;
  let sx = 0, n = 0;
  for (let y = Math.round(y1 - H * 0.75); y <= Math.round(y1 - H * 0.4); y++) {
    const xs = [];
    for (let x = 0; x < w; x++) if (A(x, y)) xs.push(x);
    if (xs.length) { sx += xs[Math.floor(xs.length / 2)]; n++; }
  }
  // feet: the opaque span on the lowest row
  const feet = []; for (let x = 0; x < w; x++) if (A(x, y1)) feet.push(x);
  const redBox = red.length ? red.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [w, h, -1, -1]) : null;
  return {
    key: fr.key, cell: [w, h], bounds: x1 < 0 ? null : [x0, y0, x1 - x0 + 1, H], footRow: y1, feetSpan: feet.length ? [feet[0], feet[feet.length - 1]] : null,
    bodyCx: n ? +(sx / n).toFixed(1) : null, colours: cols.size, partialAlpha: partial, nearBlack: black,
    reservedExact: reserved, redFamily: red.length,
    /** where the red sits, as a share of the figure's height from the top (0 = top of head, 1 = feet) */
    redAt: redBox ? { box: [redBox[0], redBox[1], redBox[2] - redBox[0] + 1, redBox[3] - redBox[1] + 1], fromTop: +((redBox[1] - y0) / H).toFixed(2), toTop: +((redBox[3] - y0) / H).toFixed(2) } : null,
    edge: { px: edge, darkShare: edge ? +(edgeDark / edge).toFixed(2) : 0, blackShare: edge ? +(edgeBlack / edge).toFixed(2) : 0 },
    _cols: cols,
  };
}

function palette(ms, picks) {
  const all = new Set(); for (const m of ms) for (const c of m._cols) all.add(c);
  const far = picks ? [...all].filter((c) => Math.min(...picks.map((p) => dist(rgbOf(c), rgbOf(p)))) > 40).length : null;
  return { unique: all.size, offPicks: far, offPicksShare: picks ? +(far / all.size).toFixed(2) : null, colours: [...all].sort() };
}
const strip = (m) => { const { _cols, ...rest } = m; return rest; };

const report = { generated: new Date().toISOString().slice(0, 10), source: "game/art/trial/batch-a (cuuvuc-art-handoff-batch-a.zip, SHA-256 9cea7097…20d32945)", assets: {} };

for (const [id, file, picks] of [["hero", "hero/hero", PICKS.hero], ["diep", "diep/diep", PICKS.diep], ["mocGiac", "boss/moc-giac", null], ["terrain", "tiles/terrain", PICKS.thanhmoc], ["props", "tiles/props", PICKS.thanhmoc], ["vfx", "vfx/vfx", null]]) {
  const { img, list } = frames(file), ms = list.map((f) => measure(img, f));
  report.assets[id] = { atlas: `${img.w}×${img.h}`, frames: ms.length, palette: palette(ms, picks), perFrame: ms.map(strip) };
}
// the shared character palette (Art Bible §2: 24 colours shared by the characters)
{
  const all = new Set(); for (const id of ["hero", "diep"]) for (const c of report.assets[id].palette.colours) all.add(c);
  report.sharedCharacterPalette = { unique: all.size, limit: 24 };
}

// environment layers
report.assets.environment = {};
for (const name of ["far", "shafts", "mid", "near", "front"]) {
  const img = PNG.read(path.join(IN, "environment", `thanhmoc_${name}.png`)), { w, h, data } = img;
  const px = (x, y) => (y * w + x) * 4;
  let seamDiff = 0, mirrorSame = 0, mirrorN = 0, cols = new Set(), partial = 0, opaque = 0;
  for (let y = 0; y < h; y++) {
    for (let k = 0; k < 4; k++) if (data[px(0, y) + k] !== data[px(w - 1, y) + k]) { seamDiff++; break; }
    for (let x = 0; x < w / 2; x++) {
      const a = px(x, y), b = px(w - 1 - x, y);
      if (!data[a + 3] && !data[b + 3]) continue;
      mirrorN++; if (data[a] === data[b] && data[a + 1] === data[b + 1] && data[a + 2] === data[b + 2] && data[a + 3] === data[b + 3]) mirrorSame++;
    }
    for (let x = 0; x < w; x++) { const i = px(x, y); if (data[i + 3]) { opaque++; cols.add(hex(data[i], data[i + 1], data[i + 2])); if (data[i + 3] < 255) partial++; } }
  }
  // stretched columns: below the ground line, columns whose opaque pixels are all one colour (a smeared row)
  let flat = 0, colsWithPx = 0;
  for (let x = 0; x < w; x++) {
    const seen = new Set(); let any = 0;
    for (let y = 214; y < h; y++) { const i = px(x, y); if (data[i + 3]) { any++; seen.add(hex(data[i], data[i + 1], data[i + 2])); } }
    if (any > 20) { colsWithPx++; if (seen.size === 1) flat++; }
  }
  const pal = [...cols].map(rgbOf), picks = PICKS.thanhmoc.map(rgbOf);
  report.assets.environment[name] = {
    size: `${w}×${h}`, coverage: +(opaque / (w * h)).toFixed(2), colours: cols.size, partialAlpha: partial,
    seamColumnsDiffer: seamDiff, mirrorSymmetric: mirrorN ? +(mirrorSame / mirrorN).toFixed(2) : null,
    belowGround: { columnsWithPixels: colsWithPx, singleColourColumns: flat, share: colsWithPx ? +(flat / colsWithPx).toFixed(2) : 0 },
    offPicksShare: pal.length ? +(pal.filter((c) => Math.min(...picks.map((p) => dist(c, p))) > 40).length / pal.length).toFixed(2) : 0,
    reservedRedFamily: pal.filter((c) => isRed(...c)).length,
  };
}
{
  const all = new Set();
  for (const name of ["far", "shafts", "mid", "near", "front"]) { const { data } = PNG.read(path.join(IN, "environment", `thanhmoc_${name}.png`)); for (let i = 0; i < data.length; i += 4) if (data[i + 3]) all.add(hex(data[i], data[i + 1], data[i + 2])); }
  report.realmPalette = { unique: all.size, limit: 32 };
}

fs.writeFileSync(path.join(OUT, "audit.json"), JSON.stringify(report, (k, v) => (k === "colours" && Array.isArray(v) && v.length > 40 ? `${v.length} colours` : v), 1));

// a terse console summary
for (const [id, a] of Object.entries(report.assets)) {
  if (id === "environment") { for (const [n, e] of Object.entries(a)) console.log(`env ${n}: colours ${e.colours}, partialα ${e.partialAlpha}, seam ${e.seamColumnsDiffer}, mirror ${e.mirrorSymmetric}, flat-below-ground ${e.belowGround.share}, offPicks ${e.offPicksShare}`); continue; }
  console.log(`\n${id}: ${a.atlas}, ${a.frames} frames, ${a.palette.unique} colours (${a.palette.offPicks ?? "-"} off the picks)`);
  for (const m of a.perFrame) console.log(`  ${m.key.padEnd(16)} bounds ${JSON.stringify(m.bounds)} foot ${m.footRow} cx ${m.bodyCx} feet ${JSON.stringify(m.feetSpan)} red ${m.redFamily}${m.redAt ? " @" + m.redAt.fromTop + "–" + m.redAt.toTop : ""} exact ${m.reservedExact} black ${m.nearBlack} edgeDark ${m.edge.darkShare} edgeBlack ${m.edge.blackShare} α~ ${m.partialAlpha}`);
}
console.log("\nshared character palette:", report.sharedCharacterPalette, "realm palette:", report.realmPalette);
