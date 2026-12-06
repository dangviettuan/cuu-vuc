/**
 * Validates a complete character set (`&hero=<id>` / `&diep=<id>`, game/art/trial/CHARACTER-SETS.md) before it goes
 * into the game: its `trial.json` and atlases (PNG + Phaser hash JSON, next to the manifest) against the keys and frame
 * contract of the **running build** (`window.__cuuVucCharacterSets`, src/core/characterSets.ts), so a set is checked
 * against exactly the keys the game would ask for. Mechanical checks only: passing says nothing about the art.
 *
 * For every required key (for the hero: per declared weapon, the keys that weapon's kit shows):
 * - present exactly once in the manifest (duplicate JSON keys count), no key the game does not show, and every atlas
 *   frame used by some key (no stray frames); the atlas frame exists once, is not rotated;
 * - cell size (sourceSize) equals the set's declared `cell` (default: the generated cell, hero 72×76, Diệp 96×80);
 *   `anchor` (feet centre x, sole row; default the generated 36,72 / 48,76) lies in the cell;
 * - binary alpha (every pixel 0 or 255) and not empty;
 * - feet: the lowest opaque row, relative to the declared sole row, equals the generated frame's lowest opaque row
 *   relative to its sole row (a lifted foot in the air frames, the outline row below the sole when standing);
 * - feetX, grounded keys only (the build's contract marks them: not an airborne/falling/lying key, and the generated
 *   frame stands on both feet, its feet centre within 2 px of the anchor; see `characterContract` in
 *   src/core/characterSets.ts): the feet centre (middle of the opaque extent on the sole row and the row below) within
 *   ±3 px of the anchor x as shown; other keys print "-";
 * - the frame rect inside its atlas image and its trim inside its cell;
 * - no #C8323C outside the rectangles the frame declares as `thread` (hero only: the left-wrist thread);
 * - unique: no two keys of one weapon with identical pixels, unless declared in `repeats`.
 * `mirror: true` sets are checked as the game shows them (mirrored once). The manifest must also carry `id`, `status`
 * and a `provenance` object.
 *
 *   GAME_URL=http://localhost:4173/ node art/trial/validate-atlas.cjs path/to/hero-c1/trial.json
 *
 * Prints a per-key table; exit code 1 on any failure.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");
const png = require("../png.cjs");

const URL0 = process.env.GAME_URL || "http://localhost:4173/";
const RED = [0xc8, 0x32, 0x3c];
function chromiumPath() {
  const base = path.join(process.env.HOME, "Library/Caches/ms-playwright");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell")).sort() : [];
  if (!dirs.length) return undefined;
  const d = path.join(base, dirs[dirs.length - 1]);
  return path.join(d, fs.readdirSync(d).find((s) => s.startsWith("chrome-headless-shell")), "chrome-headless-shell");
}

/** JSON.parse that also reports keys repeated within one object (JSON.parse keeps the last silently). */
function parseStrict(text) {
  let i = 0;
  const dups = [];
  const ws = () => { while (/\s/.test(text[i])) i++; };
  const fail = (m) => { throw new Error(`${m} at ${i}`); };
  const str = () => { const s = i; i++; while (text[i] !== '"') { if (text[i] === "\\") i++; if (i >= text.length) fail("unterminated string"); i++; } i++; return JSON.parse(text.slice(s, i)); };
  const val = (where) => {
    ws();
    const c = text[i];
    if (c === "{") {
      i++; const o = {}; ws();
      if (text[i] === "}") { i++; return o; }
      for (;;) {
        ws(); if (text[i] !== '"') fail("expected key");
        const k = str(); ws(); if (text[i++] !== ":") fail("expected :");
        if (Object.hasOwn(o, k)) dups.push(`${where}.${k}`);
        o[k] = val(`${where}.${k}`); ws();
        if (text[i] === ",") { i++; continue; }
        if (text[i++] === "}") return o;
        fail("expected , or }");
      }
    }
    if (c === "[") {
      i++; const a = []; ws();
      if (text[i] === "]") { i++; return a; }
      for (;;) { a.push(val(`${where}[${a.length}]`)); ws(); if (text[i] === ",") { i++; continue; } if (text[i++] === "]") return a; fail("expected , or ]"); }
    }
    if (c === '"') return str();
    const m = /^(-?\d+(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i));
    if (!m) fail("unexpected token");
    i += m[0].length; return JSON.parse(m[0]);
  };
  const v = val("$"); ws();
  if (i !== text.length) fail("trailing data");
  return { value: v, dups };
}

/** As `feetCentre` in src/core/characterSets.ts: the middle of the opaque extent on the sole row and the row below. */
function feetCentre(d, w, h, sole) {
  let x0 = w, x1 = -1;
  for (let y = sole; y <= sole + 1 && y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return x1 < 0 ? null : (x0 + x1 + 1) / 2;
}
const rects = (t) => (!t ? [] : Array.isArray(t[0]) ? t : [t]);
const inRects = (rs, x, y) => rs.some(([rx, ry, rw, rh]) => x >= rx && y >= ry && x < rx + rw && y < ry + rh);

(async () => {
  const file = process.argv[2];
  if (!file) { console.error("usage: GAME_URL=… node art/trial/validate-atlas.cjs <trial.json>"); process.exit(2); }
  const dir = path.dirname(path.resolve(file)), errors = [];
  let m;
  try {
    const p = parseStrict(fs.readFileSync(file, "utf8"));
    m = p.value;
    for (const d of p.dups) errors.push(`manifest: key ${d} appears more than once`);
  } catch (e) { console.error(`FAIL manifest unreadable: ${e.message}`); process.exit(1); }

  // the running build's contract
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.goto(`${URL0}${URL0.includes("?") ? "&" : "?"}zoom=1`);
  await page.waitForFunction(() => window.__cuuVucCharacterSets, null, { timeout: 30000 });
  const info = await page.evaluate(() => ({ kinds: [...window.__cuuVucCharacterSets.kinds], weapons: [...window.__cuuVucCharacterSets.weapons] }));
  const kind = m.kind;
  if (!info.kinds.includes(kind)) { await browser.close(); console.error(`FAIL manifest kind "${kind}" is not one of ${info.kinds.join(", ")}`); process.exit(1); }
  for (const f of ["id", "status"]) if (typeof m[f] !== "string" || !m[f]) errors.push(`manifest: "${f}" missing`);
  if (!m.provenance || typeof m.provenance !== "object" || Array.isArray(m.provenance)) errors.push(`manifest: "provenance" object missing`);
  let weapons = [""];
  if (kind === "hero") {
    weapons = Array.isArray(m.weapons) ? m.weapons : [];
    if (!weapons.length || new Set(weapons).size !== weapons.length) errors.push("manifest: hero sets must list their weapons, once each");
    for (const w of weapons) if (!info.weapons.includes(w)) errors.push(`manifest: unknown weapon "${w}" (${info.weapons.join(", ")})`);
    const fk = Object.keys(m.frames || {});
    for (const w of fk) if (!weapons.includes(w)) errors.push(`manifest: frames for undeclared weapon "${w}"`);
    weapons = weapons.filter((w) => info.weapons.includes(w));
  } else if (m.weapons) errors.push("manifest: only hero sets declare weapons");
  const contracts = {};
  for (const w of weapons) contracts[w] = await page.evaluate(({ k, w }) => window.__cuuVucCharacterSets.contract(k, w || undefined), { k: kind, w });
  await browser.close();
  // the set's cell and anchor (feet centre x, sole row): declared, or the generated ones
  const gen = Object.values(contracts)[0] ?? { cell: [0, 0], anchor: [0, 0] }, pair = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger);
  if (m.cell !== undefined && (!pair(m.cell) || m.cell.some((n) => n < 1 || n > 256))) errors.push("manifest: cell must be [w, h], 1–256 px");
  if (m.anchor !== undefined && !pair(m.anchor)) errors.push("manifest: anchor must be [feet centre x, sole row]");
  const cellWH = pair(m.cell) ? m.cell : gen.cell, anchor = pair(m.anchor) ? m.anchor : gen.anchor;
  if (anchor[0] < 0 || anchor[0] > cellWH[0] || anchor[1] < 0 || anchor[1] >= cellWH[1]) errors.push(`manifest: anchor ${anchor} outside the ${cellWH.join("×")} cell`);
  if (m.mirror !== undefined && typeof m.mirror !== "boolean") errors.push(`manifest: mirror must be true or false, not ${JSON.stringify(m.mirror)}`);
  const mirror = m.mirror === true, shownAX = mirror ? cellWH[0] - anchor[0] : anchor[0]; // the anchor as the game shows it

  // atlases
  const atlases = {}, used = new Set();
  for (const a of Array.isArray(m.atlases) ? m.atlases : []) {
    try {
      const j = parseStrict(fs.readFileSync(path.join(dir, `${a}.json`), "utf8"));
      for (const d of j.dups) errors.push(`atlas ${a}.json: frame ${d} appears more than once`);
      atlases[a] = { frames: j.value.frames || {}, img: png.read(path.join(dir, `${a}.png`)) };
      if (Array.isArray(atlases[a].frames)) errors.push(`atlas ${a}.json: use the hash format (frames keyed by name), not an array`);
    } catch (e) { errors.push(`atlas ${a}: ${e.message}`); }
  }
  if (!Object.keys(atlases).length) errors.push("manifest: no readable atlas");

  const rows = [];
  for (const w of weapons) {
    const map = (kind === "hero" ? (m.frames || {})[w] : m.frames) || {}, req = contracts[w].keys, reqKeys = req.map((r) => r.key), genSole = contracts[w].anchor[1];
    for (const k of Object.keys(map)) if (!reqKeys.includes(k)) errors.push(`${w || kind}: key ${k} is not one the game shows${w ? ` with the ${w}` : ""}`);
    const seen = new Map();
    for (const c of req) {
      const row = { weapon: w || "-", key: c.key, size: "", feet: "", feetX: "", alpha: "", red: "", dup: "", ok: true }, bad = (col, v) => { row[col] = v; row.ok = false; };
      rows.push(row);
      const ref = map[c.key];
      if (!ref) { bad("size", "MISSING"); continue; }
      const at = atlases[ref.atlas], fr = at && at.frames[ref.frame];
      if (!fr) { bad("size", `no frame ${ref.atlas}/${ref.frame}`); continue; }
      used.add(`${ref.atlas}/${ref.frame}`);
      if (fr.rotated) { bad("size", "rotated"); continue; }
      const sw = fr.sourceSize?.w ?? fr.frame.w, sh = fr.sourceSize?.h ?? fr.frame.h;
      row.size = `${sw}×${sh}`;
      if (sw !== cellWH[0] || sh !== cellWH[1]) { bad("size", `${sw}×${sh} ≠ ${cellWH.join("×")}`); continue; }
      // the frame rect inside its atlas image, and its trim inside its cell (the game refuses the set otherwise)
      const F = fr.frame, ox = fr.spriteSourceSize?.x ?? 0, oy = fr.spriteSourceSize?.y ?? 0;
      if (F.x < 0 || F.y < 0 || F.w < 1 || F.h < 1 || F.x + F.w > at.img.w || F.y + F.h > at.img.h) { bad("size", `frame outside the ${at.img.w}×${at.img.h} atlas`); continue; }
      if (ox < 0 || oy < 0 || ox + F.w > sw || oy + F.h > sh) { bad("size", "trim outside the cell"); continue; }
      // the full cell, trim restored, as the game shows it (mirrored once if the set says so)
      const cut = png.crop(at.img, F.x, F.y, F.w, F.h), img = png.blank(sw, sh);
      for (let y = 0; y < cut.h; y++) for (let x = 0; x < cut.w; x++) {
        const tx = mirror ? sw - 1 - (ox + x) : ox + x, ty = oy + y;
        if (tx < 0 || ty < 0 || tx >= sw || ty >= sh) continue;
        img.data.set(cut.data.subarray((y * cut.w + x) * 4, (y * cut.w + x) * 4 + 4), (ty * sw + tx) * 4);
      }
      let soft = 0, low = -1, red = 0;
      const thread = rects(ref.thread);
      if (thread.length && kind !== "hero") bad("red", "thread declared on a non-hero set");
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        const o = (y * sw + x) * 4, a = img.data[o + 3];
        if (a > 0 && a < 255) soft++;
        if (a > 0) low = y;
        if (a > 0 && img.data[o] === RED[0] && img.data[o + 1] === RED[1] && img.data[o + 2] === RED[2] && !inRects(thread, x, y)) red++;
      }
      row.alpha = soft ? "" : "binary"; if (soft) bad("alpha", `${soft} soft px`);
      // feet: the lowest opaque row, relative to the sole row, as in the generated frame (relative to its sole)
      const rel = (n) => (n >= 0 ? `+${n}` : `${n}`), got = low - anchor[1], want = c.baseline - genSole;
      row.feet = `${rel(got)}/${rel(want)}`; if (low < 0) bad("feet", "empty"); else if (got !== want) bad("feet", `${rel(got)} ≠ ${rel(want)}`);
      // grounded keys (standing on both feet, per the build's contract): the feet centre on the anchor, within tolerance
      if (c.grounded && low >= 0) {
        const fx = feetCentre(img.data, sw, sh, anchor[1]), tol = contracts[w].feetTolerance;
        if (fx === null) bad("feetX", "off the ground");
        else { const dx = fx - shownAX; row.feetX = `${dx >= 0 ? "+" : ""}${dx}`; if (Math.abs(dx) > tol) bad("feetX", `${row.feetX} (> ±${tol})`); }
      } else if (!c.grounded) row.feetX = "-";
      if (red) bad("red", `${red} px #C8323C outside thread`); else if (!row.red) row.red = thread.length ? "thread only" : "none";
      const h = Buffer.from(img.data).toString("base64"), twin = seen.get(h);
      const declared = (a, b) => m.repeats && (m.repeats[a] === b || m.repeats[b] === a);
      if (twin && !declared(c.key, twin)) bad("dup", `= ${twin}`); else row.dup = twin ? `repeats ${twin}` : "";
      if (!twin) seen.set(h, c.key);
    }
  }
  for (const [a, at] of Object.entries(atlases)) for (const f of Object.keys(at.frames)) if (!used.has(`${a}/${f}`)) errors.push(`atlas ${a}: frame ${f} is not used by any key`);

  const cols = ["weapon", "key", "size", "feet", "feetX", "alpha", "red", "dup"], width = Object.fromEntries(cols.map((c) => [c, Math.max(c.length, ...rows.map((r) => String(r[c]).length))]));
  console.log(["", ...cols].map((c) => (c ? c.padEnd(width[c]) : "    ")).join("  "));
  for (const r of rows) console.log([r.ok ? "ok  " : "FAIL", ...cols.map((c) => String(r[c]).padEnd(width[c]))].join("  "));
  for (const e of errors) console.log(`FAIL ${e}`);
  const failed = rows.filter((r) => !r.ok).length + errors.length;
  console.log(`${m.id ?? "?"} (${kind}${kind === "hero" ? `: ${weapons.join(", ")}` : ""}): ${rows.length} frames checked, ${rows.filter((r) => !r.ok).length} failed, ${errors.length} other problem(s)` +
    (failed ? "" : " — mechanically valid (this says nothing about the art)"));
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
