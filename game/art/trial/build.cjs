/**
 * Batch A art trial (issue #12): turns the candidate atlases in `art/trial/batch-a/` (the handoff pack, unchanged)
 * into atlases the game can load in trial mode (`?art=trial`), under `public/art/trial/batch-a/`.
 *
 *   node art/trial/build.cjs
 *
 * What it does, per set (every step is listed in `trial.json` → `derived`, so nothing here passes as drawn art):
 * - **Registration:** each candidate cell is placed in the generated frame's cell (ADR-0011), so the feet land on the
 *   generator's foot row and the body on its centre line. Hitboxes and the outline pass depend on this.
 *     hero 64×64 (feet y 55, centre x 32) → 72×76 (feet y 72, centre x 36): shift (+4, +17)
 *     Diệp 96×80 (feet y 71) → 96×80 (feet y 76): shift (0, +5)
 *     Mộc Giác 256×224, facing left → mirrored to face right, in the 400×270 cell, body over the hurtbox, feet y 269
 * - **Reserved red (Art Bible §3):** the hero candidate wears the red as a head ribbon across the eyes. Every red pixel
 *   is refilled from its neighbours (the streamer becomes the hair tail), and the thread is put back on the
 *   **left wrist** (the near arm, the sword hand), two pixels, from the per-frame table below.
 * - **Idle breath:** the candidates have one idle pose. A second, derived frame lowers everything above the hips by
 *   1 px, so the idle loop breathes instead of freezing. Marked `derived` for the artist to replace.
 * Writes the frame map the game reads: `trial.json`. Frames without a candidate are not mapped and stay generated.
 */
const fs = require("fs");
const path = require("path");
const PNG = require("../png.cjs");

const IN = path.join(__dirname, "batch-a");
const OUT = path.join(__dirname, "../../public/art/trial/batch-a");
fs.mkdirSync(path.join(OUT, "bg"), { recursive: true });

const RED = [0xc8, 0x32, 0x3c];
const HAIR = [0x1f, 0x1a, 0x19];
const isRedPx = (d, i) => d[i + 3] && d[i] === RED[0] && d[i + 1] === RED[1] && d[i + 2] === RED[2];

function atlas(name) {
  const json = JSON.parse(fs.readFileSync(path.join(IN, name + ".json"), "utf8"));
  const img = PNG.read(path.join(IN, name + ".png"));
  const cells = {};
  for (const [k, f] of Object.entries(json.frames)) cells[k] = PNG.crop(img, f.frame.x, f.frame.y, f.frame.w, f.frame.h);
  return cells;
}

/** Refill the reserved red from the surrounding colours (most common opaque, non-red 8-neighbour), outside in. */
function unRed(c) {
  const { w, h, data } = c;
  // the streamer (red that touches open air): hair, so it reads as the hair tail
  const seen = new Uint8Array(w * h);
  for (let s0 = 0; s0 < w * h; s0++) {
    if (seen[s0] || !isRedPx(data, s0 * 4)) continue;
    const comp = [s0]; seen[s0] = 1; let air = 0;
    for (let q = 0; q < comp.length; q++) {
      const x = comp[q] % w, y = (comp[q] / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) { air++; continue; }
        const j = ny * w + nx; if (!data[j * 4 + 3]) air++;
        else if (!seen[j] && isRedPx(data, j * 4)) { seen[j] = 1; comp.push(j); }
      }
    }
    if (air >= comp.length * 0.5) for (const j of comp) { data[j * 4] = HAIR[0]; data[j * 4 + 1] = HAIR[1]; data[j * 4 + 2] = HAIR[2]; }
  }
  for (let pass = 0; pass < 40; pass++) {
    const todo = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!isRedPx(data, i)) continue;
      const votes = new Map();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = (ny * w + nx) * 4; if (!data[j + 3] || isRedPx(data, j)) continue;
        const k = `${data[j]},${data[j + 1]},${data[j + 2]}`; votes.set(k, (votes.get(k) || 0) + 1);
      }
      if (votes.size) todo.push([i, [...votes].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number)]);
    }
    if (!todo.length) break;
    for (const [i, rgb] of todo) { data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; }
  }
  for (let i = 0; i < data.length; i += 4) if (isRedPx(data, i)) { data[i] = HAIR[0]; data[i + 1] = HAIR[1]; data[i + 2] = HAIR[2]; }
  return c;
}

/**
 * The hero's left wrist, found per frame: the sword hand is the skin pixel nearest the blade's hilt end (the blade's
 * steel pixel nearest the body), and the thread goes on the two opaque forearm pixels just past the hand, on the side
 * away from the blade. Two pixels: at 48 px tall that reads as a band, like the generator's single thread pixel.
 */
const STEEL = new Set(["185,194,196", "225,228,225"]), SKIN = new Set(["234,196,160", "217,162,124", "183,126,93"]);
function thread(c) {
  const { w, h, data } = c, at = (x, y) => (y * w + x) * 4, rgb = (i) => `${data[i]},${data[i + 1]},${data[i + 2]}`;
  const steel = [], skin = []; let bx = 0, by = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y); if (!data[i + 3]) continue;
    bx += x; by += y; n++;
    if (STEEL.has(rgb(i))) steel.push([x, y]); else if (SKIN.has(rgb(i))) skin.push([x, y]);
  }
  bx /= n; by /= n;
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  // the blade: the largest 8-connected run of steel (a buckle or a highlight elsewhere is not the sword)
  const key = (p) => p[0] + p[1] * w, left = new Map(steel.map((p) => [key(p), p]));
  let blade = [];
  while (left.size) {
    const [k0, p0] = left.entries().next().value; left.delete(k0);
    const comp = [p0];
    for (let q = 0; q < comp.length; q++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const kk = comp[q][0] + dx + (comp[q][1] + dy) * w; if (left.has(kk)) { comp.push(left.get(kk)); left.delete(kk); }
    }
    if (comp.length > blade.length) blade = comp;
  }
  steel.length = 0; steel.push(...blade);
  const hilt = steel.reduce((m, p) => (d2(p, [bx, by]) < d2(m, [bx, by]) ? p : m));
  const tip = steel.reduce((m, p) => (d2(p, hilt) > d2(m, hilt) ? p : m));
  const hand = skin.reduce((m, p) => (d2(p, hilt) < d2(m, hilt) ? p : m));
  const L = Math.hypot(hand[0] - tip[0], hand[1] - tip[1]) || 1, ux = (hand[0] - tip[0]) / L, uy = (hand[1] - tip[1]) / L;
  const want = [hand[0] + ux * 2, hand[1] + uy * 2];
  const cand = [];
  for (let y = hand[1] - 4; y <= hand[1] + 4; y++) for (let x = hand[0] - 4; x <= hand[0] + 4; x++) {
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = at(x, y); if (!data[i + 3] || STEEL.has(rgb(i)) || SKIN.has(rgb(i))) continue;
    if ((x - hand[0]) * ux + (y - hand[1]) * uy <= 0) continue; // only past the hand, away from the blade
    cand.push([x, y]);
  }
  cand.sort((a, b) => d2(a, want) - d2(b, want));
  const pts = cand.slice(0, 2);
  for (const [x, y] of pts) { const i = at(x, y); data[i] = RED[0]; data[i + 1] = RED[1]; data[i + 2] = RED[2]; }
  return { cell: c, hand, pts };
}

/** Everything above `hipY` moves down 1 px (the classic two-frame breath). */
function breath(c, hipY) {
  const o = PNG.blank(c.w, c.h);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const sy = y <= hipY ? y - 1 : y; if (sy < 0) continue;
    const s = (sy * c.w + x) * 4, d = (y * c.w + x) * 4; for (let k = 0; k < 4; k++) o.data[d + k] = c.data[s + k];
  }
  return o;
}

/** Pack cells of one size into a strip atlas (Phaser JSON hash) and write it. */
function pack(name, cells) {
  const keys = Object.keys(cells), cw = cells[keys[0]].w, ch = cells[keys[0]].h, cols = Math.min(keys.length, Math.max(1, Math.floor(1024 / cw)));
  const rows = Math.ceil(keys.length / cols), img = PNG.blank(cw * cols, ch * rows), frames = {};
  keys.forEach((k, n) => {
    const x = (n % cols) * cw, y = Math.floor(n / cols) * ch;
    PNG.blit(img, cells[k], x, y);
    frames[k] = { frame: { x, y, w: cw, h: ch }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: cw, h: ch }, sourceSize: { w: cw, h: ch } };
  });
  PNG.write(path.join(OUT, name + ".png"), img);
  fs.writeFileSync(path.join(OUT, name + ".json"), JSON.stringify({ frames, meta: { app: "cuu-vuc art/trial/build.cjs", image: name + ".png", format: "RGBA8888", size: { w: img.w, h: img.h }, scale: "1" } }, null, 1));
  return keys.length;
}
const place = (cell, w, h, dx, dy, flip = false) => PNG.blit(PNG.blank(w, h), cell, dx, dy, flip);

// ---- hero ------------------------------------------------------------------------------------------------------
const hero = atlas("hero/hero"), heroOut = {};
const wrists = {};
for (const [k, c] of Object.entries(hero)) { const t = thread(unRed(c)); wrists[k] = t.pts; heroOut[k] = place(t.cell, 72, 76, 4, 17); }
heroOut.idle_breath = breath(heroOut.idle, 72 - 20);
pack("hero", heroOut);

// ---- Diệp ------------------------------------------------------------------------------------------------------
const diep = atlas("diep/diep"), diepOut = {};
for (const [k, c] of Object.entries(diep)) diepOut[k] = place(c, 96, 80, 0, 5);
diepOut.idle_breath = breath(diepOut.idle, 76 - 22);
pack("diep", diepOut);

// ---- Mộc Giác ----------------------------------------------------------------------------------------------------
// Candidate faces left; mirrored, its torso centre (x 106.8 → 255 − 106.8 = 148.2) goes over the hurtbox centre
// (MOC_GIAC.body: 150 wide from x 107, so x 182), and its foot row (207) onto the cell's last row (269).
const mg = atlas("boss/moc-giac"), mgCell = mg.idle_candidate;
const MG_DX = Math.round(182 - (mgCell.w - 1 - 106.8)), MG_DY = 269 - 207;
const mgOut = { idle: place(mgCell, 400, 270, MG_DX, MG_DY, true) };
mgOut.idle_breath = breath(mgOut.idle, 269 - 80);
pack("mocgiac", mgOut);

// ---- VFX, terrain, props: unchanged cells ------------------------------------------------------------------------
pack("vfx", atlas("vfx/vfx"));
pack("terrain", atlas("tiles/terrain"));
pack("props", atlas("tiles/props"));
for (const n of ["far", "shafts", "mid", "near", "front"]) fs.copyFileSync(path.join(IN, "environment", `thanhmoc_${n}.png`), path.join(OUT, "bg", `thanhmoc_${n}.png`));

// ---- the frame map -----------------------------------------------------------------------------------------------
const H = (frame) => ({ atlas: "hero", frame, weapons: ["sword"] });
const D = (frame) => ({ atlas: "diep", frame });
const map = {
  // Hero (Kiếm Khách only: the other classes keep their own weapons' generated frames)
  p_idle0: H("idle"), p_idle1: H("idle"), p_idle2: H("idle_breath"), p_idle3: H("idle_breath"), p_idle4: H("idle"), p_idle5: H("idle"),
  p_blink: H("idle"),
  // run: the four poses once per half cycle (contact, pass, pass, flight), so the step events at 0 and 4 land on contact
  p_run0: H("run_3"), p_run1: H("run_0"), p_run2: H("run_1"), p_run3: H("run_2"),
  p_run4: H("run_3"), p_run5: H("run_0"), p_run6: H("run_1"), p_run7: H("run_2"),
  p_runStart: H("run_3"), p_skid: H("ready"), p_stop: H("ready"),
  p_takeoff: H("ready"), p_rise: H("jump"), p_apex: H("jump"), p_fall0: H("jump"), p_fall1: H("jump"), p_land0: H("ready"), p_land1: H("idle"),
  // light A only (down-diagonal); light B, the overhead, air slash, charge, guard and parry have no candidate
  p_aW1: H("attack_windup"), p_aW2: H("attack_windup"), p_aS: H("attack_strike"), p_aH: H("attack_strike"), p_aF: H("attack_recovery"), p_aR: H("attack_recovery"),
  p_d0: H("dodge"), p_d1: H("dodge"), p_d2: H("dodge"), p_d3: H("dodge"),
  p_hurt0: H("hurt"), p_hurt1: H("hurt"),
  // Diệp
  d_idle0: D("idle"), d_idle1: D("idle_breath"),
  d_run0: D("run_0"), d_run1: D("run_1"), d_run2: D("run_2"), d_run3: D("run_3"),
  d_guard: D("ready"), d_thrustW: D("crouch"), d_thrustA: D("thrust"), d_thrustR: D("recovery"), d_sweepW: D("sweep_windup"),
  d_hurt: D("hurt"),
  // Mộc Giác: idle only; every move keeps its generated frames
  mg_idle0: { atlas: "mocgiac", frame: "idle" }, mg_idle1: { atlas: "mocgiac", frame: "idle_breath" },
  // impacts (all classes); the candidate slashes are smaller than the hitbox arcs and are not mapped
  impact0: { atlas: "vfx", frame: "impact_1" }, impact1: { atlas: "vfx", frame: "impact_3" }, impact2: { atlas: "vfx", frame: "impact_5" },
  // ground tiles (all stages)
  ground: { atlas: "terrain", frame: "moss_stone" }, dirt: { atlas: "terrain", frame: "stone" },
};
const trial = {
  id: "batch-a",
  status: "trial: candidates under review (issue #12), not production art",
  source: "cuuvuc-art-handoff-batch-a.zip, SHA-256 9cea709718fa95619604ccfc51ca189bfd846b95c766c4324de3449f20d32945",
  atlases: ["hero", "diep", "mocgiac", "vfx", "terrain", "props"],
  backdrops: ["thanhmoc_far", "thanhmoc_shafts", "thanhmoc_mid", "thanhmoc_near", "thanhmoc_front"],
  frames: map,
  derived: {
    "hero/*": "registered into 72×76 (+4, +17); reserved red removed from the head (the streamer becomes hair, the rest refilled from neighbours) and redrawn on the left wrist (2 px, found from the sword hand)",
    "hero/idle_breath": "derived from idle: above the hips lowered 1 px",
    "diep/*": "registered into 96×80 (0, +5)",
    "diep/idle_breath": "derived from idle: above the hips lowered 1 px",
    "mocgiac/idle": `mirrored to face right, placed at (${MG_DX}, ${MG_DY}) in 400×270`,
    "mocgiac/idle_breath": "derived from idle: above the legs lowered 1 px",
  },
  repeats: "Approximations for the trial only (handoff §3): the same candidate stands in for several keys, e.g. one jump pose for rise/apex/fall, one dodge pose for d0–d3. Not a production mapping.",
};
fs.writeFileSync(path.join(OUT, "trial.json"), JSON.stringify(trial, null, 1));
console.log("wrists", JSON.stringify(wrists));
console.log(`wrote ${path.relative(process.cwd(), OUT)}: ${Object.keys(map).length} frame keys mapped; Mộc Giác at (${MG_DX}, ${MG_DY})`);
