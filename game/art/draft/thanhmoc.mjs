/**
 * Thanh Mộc forest backdrop, drawn as a vector draft (not pixels). `node art/draft/thanhmoc.mjs` writes one SVG per
 * parallax layer to art/draft/out/. `art/bake.cjs` then maps each layer back to pixel art on the realm's palette.
 *
 * Units are game pixels (the view is 480×270; the ground line is at y = 214 on screen). Layers that scroll are
 * 960 px wide and tile horizontally: anything crossing an edge is drawn again one width over.
 *
 * Direction: Art Bible §5, Thanh Mộc mood A, "đáy một cái giếng": the light comes from an opening far above;
 * roots are architecture. Borrowed from the genre (Hollow Knight's Greenpath, Ori's forests, Owlboy and Blasphemous
 * for pixel parallax): strong value separation by depth (far = pale and hazy, near = dark), one key light from
 * above-left with rim light on edges facing it, light shafts as their own layer, and a dark foreground frame.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "out");
const W = 960, H = 270, GROUND = 214;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 100) / 100;

/** A leafy clump: a circle with a scalloped edge. */
function clump(r, cx, cy, rx, ry, bumps = 9) {
  const pts = [];
  for (let i = 0; i < bumps; i++) {
    const a = (i / bumps) * Math.PI * 2, k = 0.82 + r() * 0.3;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < bumps; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % bumps];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ox = mx - cx, oy = my - cy, s = 0.35 + r() * 0.2;
    d += ` Q${f(mx + ox * s)},${f(my + oy * s)} ${f(x2)},${f(y2)}`;
  }
  return d + "Z";
}

/** A trunk: slightly bowed, flaring into buttress roots at its foot. */
function trunk(r, x, w, top, bottom, flare = 1.8, bow = 4) {
  const b = (r() - 0.5) * bow, fl = w * flare;
  return `M${f(x - w / 2)},${top} C${f(x - w / 2 + b)},${f(top + (bottom - top) * 0.4)} ${f(x - w / 2 - b)},${f(bottom - 30)} ${f(x - fl)},${bottom}`
    + ` L${f(x + fl)},${bottom} C${f(x + w / 2 - b)},${f(bottom - 30)} ${f(x + w / 2 + b)},${f(top + (bottom - top) * 0.4)} ${f(x + w / 2)},${top}Z`;
}

/** Draw `fn(x)` at x and, if it reaches across an edge, one width over (horizontal tiling). */
function tile(x, reach, fn) {
  let s = fn(x);
  if (x - reach < 0) s += fn(x + W);
  if (x + reach > W) s += fn(x - W);
  return s;
}

const svg = (w, body, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 4}" height="${H * 4}"><defs>${defs}</defs>${body}</svg>`;

/* ---------------------------------------------------------------- palette (Thanh Mộc, concept pick A) */
const C = {
  light: "#eef4c4", sky1: "#cfe6a3", sky2: "#a9c98a", sky3: "#7fae6e", sky4: "#5f8f55", sky5: "#2f5537",
  haze1: "#9cc283", haze2: "#80ab70", haze3: "#6a9a60", far1: "#4f7d4c", far2: "#3f6b42",
  canopy: "#21402a", canopy2: "#2c4630", leaf1: "#3a6b3a", leaf2: "#2b5232",
  bark1: "#6b4e33", bark2: "#4a3524", bark3: "#33251a", moss: "#5d7a3c", moss2: "#7d9a48", rootDark: "#2a1d14",
  near1: "#1d2e1f", near2: "#16231a", near3: "#263b26", rim: "#4e6d3e", fg: "#101a12", yellow: "#d4b04a", mach: "#7ee08a",
};

/* ---------------------------------------------------------------- layers */

/** (Unused: the sky is drawn into the far layer.) The bright opening above, deepening green below. */
function sky() {
  const defs = `
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.light}"/><stop offset="0.22" stop-color="${C.sky1}"/>
      <stop offset="0.5" stop-color="${C.sky2}"/><stop offset="0.78" stop-color="${C.sky3}"/><stop offset="1" stop-color="${C.sky4}"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.42" cy="-0.05" r="0.55"><stop offset="0" stop-color="#fbfbe0" stop-opacity="0.95"/><stop offset="1" stop-color="${C.sky1}" stop-opacity="0"/></radialGradient>`;
  return svg(480, `<rect width="480" height="${H}" fill="url(#g)"/><rect width="480" height="${H}" fill="url(#sun)"/>`, defs);
}

/** 1. Far forest (0.12): pale, hazy trunks; the canopy closing overhead; mist at the foot. */
function far() {
  const r = rng(11);
  let body = "";
  // distant canopy ring, framing the opening
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = -6 + r() * 30, rx = 26 + r() * 30;
    body += tile(x, rx * 1.2, (xx) => `<path d="${clump(r, xx, y, rx, 14 + r() * 10)}" fill="${i % 3 ? C.far1 : C.haze3}"/>`);
  }
  // two depths of trunks: the farthest palest
  for (const [n, col, wMin, wVar, seed] of [[9, C.haze2, 6, 6, 21], [7, C.haze3, 10, 8, 22]]) {
    const rr = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (i + rr() * 0.7) * (W / n), w = wMin + rr() * wVar;
      body += tile(x, w * 3, (xx) => `<path d="${trunk(rr, xx, w, 0, GROUND - 6, 1.6, 3)}" fill="${col}"/>`
        + `<rect x="${f(xx - w / 2 + 1)}" y="0" width="${f(w * 0.28)}" height="${GROUND - 20}" fill="${C.haze1}" opacity="0.7"/>`);
    }
  }
  // undergrowth far off
  for (let i = 0; i < 30; i++) {
    const x = r() * W, rx = 16 + r() * 22;
    body += tile(x, rx, (xx) => `<path d="${clump(r, xx, GROUND - 10 + r() * 6, rx, 9 + r() * 7)}" fill="${C.haze3}"/>`);
  }
  // The sky is part of this layer (it only varies vertically, so it can scroll); the glow of the opening above
  // repeats twice across the 960 px, so it drifts past slowly.
  const defs = `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.light}"/><stop offset="0.22" stop-color="${C.sky1}"/>
      <stop offset="0.5" stop-color="${C.sky2}"/><stop offset="0.78" stop-color="${C.sky3}"/><stop offset="1" stop-color="${C.sky4}"/></linearGradient>
    <radialGradient id="sun" cx="0.5" cy="-0.1" r="0.7"><stop offset="0" stop-color="#fbfbe0" stop-opacity="0.9"/><stop offset="1" stop-color="${C.sky1}" stop-opacity="0"/></radialGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}" stop-opacity="0"/><stop offset="0.55" stop-color="${C.sky1}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.sky2}" stop-opacity="0.2"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="0.5"/></filter>`;
  const glow = [180, 660].map((x) => `<rect x="${x - 240}" width="480" height="${H}" fill="url(#sun)"/>`).join("");
  return svg(W, `<rect width="${W}" height="${H}" fill="url(#g)"/>${glow}<g filter="url(#soft)">${body}</g><rect y="150" width="${W}" height="${H - 150}" fill="url(#mist)"/>`, defs);
}

/** 2. Light shafts (0.2): drawn alone, white on transparent; the game adds them over the far forest. */
function shafts() {
  const r = rng(31);
  let body = "";
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 160 + r() * 60, w0 = 8 + r() * 10, w1 = w0 * 3.2, slant = 70 + r() * 30;
    body += tile(x, slant + w1, (xx) => `<path d="M${f(xx)},-10 L${f(xx + w0)},-10 L${f(xx + slant + w1)},${GROUND} L${f(xx + slant)},${GROUND}Z" fill="url(#shaft)" opacity="${f(0.55 + r() * 0.45)}"/>`);
  }
  const defs = `<linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.7" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`;
  return svg(W, body, defs);
}

/** 3. Mid forest (0.4): great banyan trunks, lit from above-left, mossy, hung with aerial roots. */
function mid() {
  const r = rng(41);
  let body = "";
  const trees = [[110, 44], [400, 30], [610, 52], [850, 36]];
  for (const [x0, w] of trees) {
    const x = x0 + (r() - 0.5) * 30;
    body += tile(x, w * 3, (xx) => {
      const rr = rng(Math.round(x0)), shape = trunk(rng(Math.round(x0)), xx, w, -10, GROUND + 2, 1.5, 8);
      // root flanges: three curved buttresses fanning out of the foot
      let s = "";
      for (const [dir, reach, hgt] of [[-1, 2.2, 0.9], [1, 1.9, 0.75], [-1, 1.2, 1.3]]) {
        const fx = xx + dir * w * 0.3, tip = xx + dir * w * reach;
        s += `<path d="M${f(fx)},${f(GROUND - w * hgt)} C${f(fx + dir * w * 0.4)},${f(GROUND - w * hgt * 0.6)} ${f(tip - dir * w * 0.3)},${f(GROUND - 6)} ${f(tip)},${GROUND + 2} L${f(fx - dir * w * 0.2)},${GROUND + 2}Z" fill="url(#bark)"/>`
          + `<path d="M${f(fx)},${f(GROUND - w * hgt)} C${f(fx + dir * w * 0.4)},${f(GROUND - w * hgt * 0.6)} ${f(tip - dir * w * 0.3)},${f(GROUND - 6)} ${f(tip)},${GROUND + 2}" stroke="${dir < 0 ? C.moss2 : C.bark1}" stroke-width="1.8" fill="none"/>`;
      }
      s += `<path d="${shape}" fill="url(#bark)"/>`;
      // bark grooves
      for (let g = 0; g < 4; g++) { const gx = xx - w * 0.3 + g * w * 0.2; s += `<path d="M${f(gx)},${f(10 + rr() * 30)} q${f((rr() - 0.5) * 6)},60 ${f((rr() - 0.5) * 4)},${f(110 + rr() * 50)}" stroke="${C.bark3}" stroke-width="1.8" fill="none" opacity="0.8"/>`; }
      // aerial roots (rễ phụ) falling from the canopy, some reaching the ground
      for (let a = 0; a < 6; a++) {
        const ax = xx - w * 1.6 + rr() * w * 3.2, len = 70 + rr() * (GROUND - 70), sway = (rr() - 0.5) * 10;
        s += `<path d="M${f(ax)},-5 q${f(sway)},${f(len / 2)} ${f(sway * 0.4)},${f(len)}" stroke="${a % 2 ? C.bark2 : C.rootDark}" stroke-width="${f(1.8 + rr() * 1.2)}" fill="none"/>`;
      }
      // canopy above: dark undersides, lit crowns
      for (let c = 0; c < 5; c++) {
        const cx = xx - 40 + rr() * 80, cy = -4 + rr() * 22, rx = 26 + rr() * 22, ry = 14 + rr() * 8;
        s += `<path d="${clump(rr, cx, cy, rx, ry)}" fill="${C.leaf2}"/><path d="${clump(rr, cx - 3, cy - 4, rx * 0.8, ry * 0.7)}" fill="${C.leaf1}"/>`;
      }
      return s;
    });
  }
  // hanging vines with leaves between the trees
  for (let v = 0; v < 10; v++) {
    const x = r() * W, len = 40 + r() * 90;
    body += tile(x, 10, (xx) => {
      let s = `<path d="M${f(xx)},-2 q${f((r() - 0.5) * 8)},${f(len / 2)} 0,${f(len)}" stroke="${C.leaf2}" stroke-width="1.8" fill="none"/>`;
      for (let l = 8; l < len; l += 9 + r() * 6) s += `<ellipse cx="${f(xx + (l % 2 ? 2 : -2))}" cy="${f(l)}" rx="2.4" ry="1.4" fill="${C.leaf1}" transform="rotate(${l % 2 ? 30 : -30} ${f(xx)} ${f(l)})"/>`;
      return s;
    });
  }
  // a few yellowing leaves (Linh Suy) caught in the canopy
  for (let y = 0; y < 8; y++) { const x = r() * W; body += tile(x, 3, (xx) => `<ellipse cx="${f(xx)}" cy="${f(10 + r() * 30)}" rx="2" ry="1.2" fill="${C.yellow}"/>`); }
  const defs = `<linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.moss}"/><stop offset="0.07" stop-color="${C.moss}"/><stop offset="0.1" stop-color="${C.bark1}"/><stop offset="0.38" stop-color="${C.bark1}"/><stop offset="0.42" stop-color="${C.bark2}"/><stop offset="0.75" stop-color="${C.bark2}"/><stop offset="0.8" stop-color="${C.bark3}"/></linearGradient>`;
  return svg(W, body, defs);
}

/** 4. Near (0.7): dark undergrowth, ferns and roots close to the lane; one near trunk. */
function near() {
  const r = rng(51);
  let body = "";
  // one near trunk, almost black, full height
  body += tile(700, 40, (xx) => `<path d="${trunk(rng(5), xx, 26, -10, GROUND + 4, 2.4, 6)}" fill="${C.near2}"/><rect x="${f(xx - 12)}" y="-10" width="2" height="${GROUND - 10}" fill="${C.rim}"/>`);
  // ferns: fans of curved fronds
  for (let i = 0; i < 16; i++) {
    const x = r() * W, h = 18 + r() * 24, n = 5 + Math.floor(r() * 4), col = i % 3 ? C.near1 : C.near3;
    body += tile(x, h * 1.4, (xx) => {
      let s = "";
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * 2.2, ex = xx + Math.cos(a) * h * 1.3, ey = GROUND + 4 + Math.sin(a) * h;
        const mx = (xx + ex) / 2, my = (GROUND + 4 + ey) / 2;
        s += `<path d="M${f(xx - 1.5)},${GROUND + 4} Q${f(mx + Math.cos(a) * 3)},${f(my - 9)} ${f(ex)},${f(ey)} Q${f(mx + 2)},${f(my - 1)} ${f(xx + 2)},${GROUND + 4}Z" fill="${col}"/>`;
      }
      return s;
    });
  }
  // root arches breaking the floor
  for (let i = 0; i < 5; i++) {
    const x = r() * W, span = 30 + r() * 40, hgt = 10 + r() * 10;
    body += tile(x, span, (xx) => `<path d="M${f(xx - span / 2)},${GROUND + 6} Q${f(xx)},${f(GROUND - hgt * 2)} ${f(xx + span / 2)},${GROUND + 6} L${f(xx + span / 2 - 5)},${GROUND + 6} Q${f(xx)},${f(GROUND - hgt * 2 + 9)} ${f(xx - span / 2 + 5)},${GROUND + 6}Z" fill="${C.near2}"/>`
      + `<path d="M${f(xx - span / 2 + 2)},${GROUND + 2} Q${f(xx)},${f(GROUND - hgt * 2 + 1)} ${f(xx + span / 2 - 2)},${GROUND + 2}" stroke="${C.rim}" stroke-width="1.8" fill="none"/>`);
  }
  // tall grass blades
  for (let i = 0; i < 60; i++) {
    const x = r() * W, h = 6 + r() * 14, lean = (r() - 0.5) * 8;
    body += tile(x, 6, (xx) => `<path d="M${f(xx - 1)},${GROUND + 4} Q${f(xx + lean / 2)},${f(GROUND - h / 2)} ${f(xx + lean)},${f(GROUND + 4 - h)} Q${f(xx + lean / 2 + 2)},${f(GROUND - h / 2)} ${f(xx + 2.2)},${GROUND + 4}Z" fill="${i % 4 ? C.near1 : C.near3}"/>`);
  }
  return svg(W, body);
}

/** 5. Foreground (1.15): dark leaves hanging into the top of the frame. */
function front() {
  const r = rng(61);
  let body = "";
  for (let i = 0; i < 9; i++) {
    const x = r() * W, len = 14 + r() * 30;
    body += tile(x, 40, (xx) => {
      let s = `<path d="M${f(xx)},-4 q${f((r() - 0.5) * 10)},${f(len / 2)} ${f((r() - 0.5) * 6)},${f(len)}" stroke="${C.fg}" stroke-width="2" fill="none"/>`;
      for (let l = 0; l < len; l += 5 + r() * 4) {
        const side = l % 2 ? 1 : -1;
        s += `<path d="M${f(xx)},${f(l)} q${f(side * 7)},${f(-3 + r() * 2)} ${f(side * 12)},${f(3 + r() * 3)} q${f(-side * 6)},2 ${f(-side * 12)},${f(-3 - r() * 2)}Z" fill="${C.fg}"/>`;
      }
      return s;
    });
  }
  for (let i = 0; i < 7; i++) { const x = r() * W; body += tile(x, 40, (xx) => `<path d="${clump(r, xx, -8, 22 + r() * 18, 10 + r() * 6)}" fill="${C.fg}"/>`); }
  return svg(W, body);
}

mkdirSync(OUT, { recursive: true });
const layers = { far, shafts, mid, near, front };
for (const [name, fn] of Object.entries(layers)) writeFileSync(join(OUT, `thanhmoc_${name}.svg`), fn());
console.log(`wrote ${Object.keys(layers).length} layers to ${OUT}`);
