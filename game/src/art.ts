/**
 * Greybox art: pixel sprites generated at boot from the same builders as the
 * concept generator (docs/06-art/concept-v0.1/), using the locked picks:
 * Protagonist B (long coat), Nanh Rễ A (living roots), Thanh Mộc A palette.
 * Replace with authored pixel art frame-by-frame later (ADR-0008).
 */
import Phaser from "phaser";
import { addPlaced, trialFrame } from "./core/artTrial";

type Color = string;
export const RED = "#c8323c"; // reserved: red thread only (Art Bible §3)

function hx(c: Color): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function th(a: number[]): Color {
  return "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}
export function shade(c: Color, k: number): Color {
  return th(hx(c).map((v) => v * k));
}
export function mix(a: Color, b: Color, t: number): Color {
  const A = hx(a), B = hx(b);
  return th(A.map((v, i) => v + (B[i] - v) * t));
}
export function rng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Px {
  d: (Color | null)[];
  constructor(public w: number, public h: number) {
    this.d = new Array(w * h).fill(null);
  }
  set(x: number, y: number, c: Color): void {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x: number, y: number): Color | null {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null;
  }
  rect(x: number, y: number, w: number, h: number, c: Color): void {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: Color): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Color, t = 1): void {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.rect(x0, y0, t, t, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: Color): void {
    const minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx));
    const miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
    const e = (x0: number, y0: number, x1: number, y1: number, x: number, y: number) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
    for (let y = miny; y <= maxy; y++)
      for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = e(bx, by, cx, cy, px, py), w1 = e(cx, cy, ax, ay, px, py), w2 = e(ax, ay, bx, by, px, py);
        if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) this.set(x, y, c);
      }
  }
  /** Coloured 1 px outline: darkened local hue, never pure black (Art Bible §2). */
  outline(k = 0.42): this {
    const o = this.d.slice();
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.d[y * this.w + x]) continue;
        const n = this.get(x, y + 1) || this.get(x, y - 1) || this.get(x - 1, y) || this.get(x + 1, y);
        if (n) o[y * this.w + x] = shade(n, k);
      }
    this.d = o;
    return this;
  }
  bands(cols: Color[], y0: number, y1: number): void {
    const n = cols.length, h = y1 - y0;
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / h) * n, k = Math.floor(t), fr = t - k;
      for (let x = 0; x < this.w; x++) {
        let kk = k;
        if (fr > 0.75 && k < n - 1 && (x + y) % 2 === 0) kk = k + 1;
        this.set(x, y, cols[Math.min(kk, n - 1)]);
      }
    }
  }
  toCanvas(): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.d.length; i++) {
      const c = this.d[i];
      if (!c) continue;
      const [r, g, b] = hx(c);
      img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

/* =====================================================================================
 * PROTAGONIST — concept pick B (knee-length grey-green coat). 48×56 frames, figure centred
 * at x=24 (flipX stays symmetric), feet on y=54, facing right. Every pose is a drawn frame;
 * nothing relies on rotating or scaling a single sprite.
 * ===================================================================================== */
type ArmPose = { e: [number, number]; h: [number, number]; blade?: [number, number] };
const ARMS = {
  rest: { e: [0, 7], h: [0, 13] },
  lowHold: { e: [1, 7], h: [3, 12], blade: [8, 17] },
  swingF: { e: [2, 6], h: [5, 11] },
  swingB: { e: [-2, 6], h: [-4, 11] },
  tuck: { e: [3, 4], h: [6, 5] },
  reach: { e: [3, 3], h: [5, -2] },
  mouth: { e: [3, 0], h: [4, -6] },
  hurt: { e: [-3, 3], h: [-5, 8] },
  fall: { e: [3, 8], h: [6, 13] },
  // light A: downward diagonal
  wind1: { e: [-2, 4], h: [-4, 2], blade: [-7, -6] },
  wind2: { e: [-3, 3], h: [-6, -1], blade: [-9, -10] },
  strike: { e: [5, 2], h: [10, 3], blade: [21, 2] },
  follow: { e: [4, 6], h: [8, 10], blade: [15, 17] },
  settle: { e: [2, 6], h: [5, 11], blade: [10, 16] },
  // light B: rising
  low1: { e: [-1, 7], h: [-3, 12], blade: [-8, 16] },
  low2: { e: [-2, 7], h: [-5, 11], blade: [-11, 14] },
  upStrike: { e: [5, 1], h: [9, -3], blade: [18, -12] },
  upFollow: { e: [3, -4], h: [5, -9], blade: [0, -18] },
  // overhead: third light, heavy, riposte
  over1: { e: [0, -2], h: [0, -7], blade: [-5, -15] },
  over2: { e: [1, -5], h: [1, -11], blade: [-7, -18] },
  chop: { e: [5, -1], h: [10, 0], blade: [20, 5] },
  slam: { e: [5, 3], h: [10, 7], blade: [19, 15] },
  // defence
  guard: { e: [3, 4], h: [6, 3], blade: [7, -9] },
  // Cơ Sư: the crossbow levelled at the shoulder, and its kick; Ngự Linh: the staff planted upright
  aim: { e: [5, 0], h: [10, 0], blade: [20, 0] },
  recoil: { e: [4, 0], h: [8, -1], blade: [18, -2] },
  plant: { e: [4, 3], h: [7, 2], blade: [7, 12] },
  guardPush: { e: [4, 3], h: [8, 2], blade: [10, -10] },
} satisfies Record<string, ArmPose>;
type ArmKey = keyof typeof ARMS;

export interface Pose {
  bob?: number; // crouch depth in px
  lean?: number; // upper-body forward shift
  front?: { dx: number; lift?: number };
  back?: { dx: number; lift?: number };
  arm?: ArmKey; // front (left) arm, carries the red thread
  backArm?: ArmKey;
  coat?: number; // hem pushed back (secondary motion)
  hair?: number; // tail pushed back/up (secondary motion)
  eyes?: "open" | "closed";
  smear?: "down" | "up" | "over"; // motion smear drawn on the active frame
}

const PRO = {
  skin: "#d9a27c", boot: "#3a2a20", belt: "#4a3424",
  shirt: "#8a6a45", sleeve: "#4b5f45", pants: "#3f3a33", wrap: "#a99a78",
  coat: "#4b5f45", hair: "#1f1a19", strap: "#5e3f27", bag: "#7a5534",
  blade: "#b4bec2", bladeHi: "#e3eaec", grip: "#5a3b25", guard: "#8a7b5a", sheath: "#4a3424",
};
/**
 * Weapon drawn in the hand (ADR-0010):
 * - **Kiếm Khách straight sword:** a ~24 px blade (the Art Bible's one-hand sword is about 22 px) plus a crossguard.
 * - **Brush-knife (dao phát):** the Prologue's tool (PB L2). A 15 px broad, hooked blade on a long wooden grip, no guard.
 * - **Ảnh Vệ twin short blades:** about 12 px each (Art Bible), one in each hand; the back hand holds its blade
 *   reverse-grip along the forearm. Sheathed crossed at the small of the back.
 * `heroWeapon()` tells which weapon the hero frames are drawn with; `rebuildHero` redraws them for another.
 */
export type Weapon = "knife" | "sword" | "twin" | "staff" | "crossbow";
let WEAPON: Weapon = "sword";
let BLADE = 24;
export function setWeapon(w: Weapon): void { WEAPON = w; BLADE = w === "sword" ? 24 : w === "twin" ? 13 : w === "staff" ? 26 : w === "crossbow" ? 12 : 15; }
export function heroWeapon(): Weapon { return WEAPON; }

export function protagonist(p: Pose): Px {
  // 72×76 frame so a full sword fits in every pose (windup behind, overhead above, thrust ahead)
  const P = new Px(72, 76), base = 72, top = base - 47, cx = 36;
  const b = p.bob ?? 0, ln = p.lean ?? 0, hairK = p.hair ?? 0;
  const Y = (v: number) => top + v;
  const X = (v: number) => cx + v;
  const skinS = shade(PRO.skin, 0.82);
  const front = p.front ?? { dx: 0 }, back = p.back ?? { dx: 0 };
  const hip = Y(29) + b;

  const leg = (dx: number, lift: number, col: Color, bootC: Color, w: number) => {
    const x = X(-2) + dx, len = Math.max(4, base - hip + 1 - lift);
    P.rect(x, hip, 3, len, col);
    P.rect(x, hip + len - 3, w, 3, bootC);
    for (const v of [33, 37, 41]) { const yy = Y(v) + b; if (yy < hip + len - 3) P.rect(x, yy, 3, 1, PRO.wrap); }
  };
  const sx = X(0) + ln, sy = Y(13) + b;
  const drawArm = (a: ArmPose, col: Color, hand: Color, isFront: boolean) => {
    const ex = sx + a.e[0], ey = sy + a.e[1], hx2 = sx + a.h[0], hy = sy + a.h[1];
    P.line(sx, sy, ex, ey, col, 2);
    P.line(ex, ey, hx2, hy, col, 2);
    if (a.blade) {
      // ARMS give the blade *direction*; length is fixed so the sword reads the same in every pose
      const dx0 = a.blade[0] - a.h[0], dy0 = a.blade[1] - a.h[1], L = Math.hypot(dx0, dy0) || 1;
      const ux = dx0 / L, uy = dy0 / L, bx = hx2 + ux * BLADE, by = hy + uy * BLADE;
      if (WEAPON === "staff") { // Ngự Linh: a plain wooden staff held a third along, its head bound with a green spirit charm
        P.line(hx2 - ux * 9, hy - uy * 9, bx, by, PRO.grip, 1);
        P.line(hx2 - ux * 9 - uy, hy - uy * 9 + ux, hx2 + ux * (BLADE - 2) - uy, hy + uy * (BLADE - 2) + ux, shade(PRO.grip, 0.8), 1);
        P.set(bx, by, "#9fe0a0"); P.set(bx - ux, by - uy, "#6fb070"); P.set(bx - ux * 2 + uy, by - uy * 2 - ux, RED); // charm + thread
        P.set(hx2 - ux * 9, hy - uy * 9, shade(PRO.grip, 0.6));
      } else if (WEAPON === "crossbow") { // Cơ Sư: a stock along the forearm, the bow across its front, the string drawn
        P.line(hx2 - ux * 4, hy - uy * 4, bx, by, PRO.grip, 2);
        const lx = -uy * 5, ly = ux * 5; // the limbs, square to the stock
        P.line(bx - ux * 2 + lx, by - uy * 2 + ly, bx - ux * 2 - lx, by - uy * 2 - ly, shade(PRO.guard, 0.85), 1);
        P.line(bx - ux * 2 + lx, by - uy * 2 + ly, hx2 + ux * 3, hy + uy * 3, "#c8c0a8", 1);
        P.line(bx - ux * 2 - lx, by - uy * 2 - ly, hx2 + ux * 3, hy + uy * 3, "#c8c0a8", 1);
        P.set(bx + ux, by + uy, PRO.blade); // the loaded bolt's head
      } else if (WEAPON === "twin") { // a short straight blade, small guard
        P.line(hx2 - ux * 2, hy - uy * 2, hx2, hy, PRO.grip, 1);
        P.set(hx2 + ux - uy, hy + uy + ux, PRO.guard); P.set(hx2 + ux + uy, hy + uy - ux, PRO.guard);
        P.line(hx2 + ux * 2, hy + uy * 2, bx, by, PRO.blade, 1);
        P.set(bx, by, PRO.bladeHi); P.set(hx2 + ux * BLADE * 0.6, hy + uy * BLADE * 0.6, PRO.bladeHi);
      } else if (WEAPON === "sword") {
        P.line(hx2 - ux * 3, hy - uy * 3, hx2, hy, PRO.grip, 1); // grip + pommel
        P.line(hx2 + ux - uy * 2, hy + uy + ux * 2, hx2 + ux + uy * 2, hy + uy - ux * 2, PRO.guard, 1); // crossguard
        P.line(hx2 + ux * 2, hy + uy * 2, bx, by, PRO.blade, 1);
        P.line(hx2 + ux * 3 - uy, hy + uy * 3 + ux, hx2 + ux * (BLADE - 4) - uy, hy + uy * (BLADE - 4) + ux, shade(PRO.blade, 0.8), 1); // blade width
        P.set(hx2 + ux * BLADE * 0.65, hy + uy * BLADE * 0.65, PRO.bladeHi);
        P.set(bx, by, PRO.bladeHi);
      } else {
        // brush-knife: long wooden grip, broad dull blade that widens toward a hooked tip
        P.line(hx2 - ux * 4, hy - uy * 4, hx2 + ux, hy + uy, PRO.grip, 1);
        const dull = shade(PRO.blade, 0.72);
        P.line(hx2 + ux * 2, hy + uy * 2, bx, by, dull, 1);
        P.line(hx2 + ux * 3 - uy, hy + uy * 3 + ux, bx - uy, by + ux, shade(PRO.blade, 0.6), 1); // blade width
        P.line(hx2 + ux * (BLADE - 6) - uy * 2, hy + uy * (BLADE - 6) + ux * 2, bx - uy * 2, by + ux * 2, shade(PRO.blade, 0.55), 1); // wider near the tip
        P.set(bx + ux - uy * 2, by + uy + ux * 2, dull); // the hook
        P.set(hx2 + ux * BLADE * 0.6, hy + uy * BLADE * 0.6, PRO.blade);
      }
    }
    if (isFront) {
      const fx = a.h[0] - a.e[0], fy = a.h[1] - a.e[1], L = Math.hypot(fx, fy) || 1;
      P.set(hx2 - Math.round(fx / L), hy - Math.round(fy / L), RED); // red thread at the wrist
    }
    P.rect(hx2, hy, 2, 2, hand);
  };

  leg(back.dx - 1, back.lift ?? 0, shade(PRO.pants, 0.78), shade(PRO.boot, 0.8), 3);
  const backA = ARMS[p.backArm ?? "rest"] as ArmPose;
  drawArm(backA, shade(PRO.sleeve, 0.72), skinS, false);


  // coat: knee length; hem flutter is secondary motion
  const flutter = p.coat ?? 0;
  // crouching shortens the visible coat so deep poses keep a readable leg silhouette
  const coatEnd = Math.min(base - 2 - Math.floor(b / 2), Y(38) + b - Math.floor(b / 2));
  P.rect(X(-5) + ln, Y(11) + b, 10, Y(22) - Y(11), PRO.coat);
  P.tri(X(-5) + ln, Y(22) + b, X(5) + ln, Y(22) + b, X(-5) - flutter, coatEnd, PRO.coat);
  P.rect(X(-5) - flutter, Y(22) + b, 10 + flutter, coatEnd - Y(22) - b, PRO.coat);
  P.rect(X(-5) - flutter, Y(22) + b, 1, coatEnd - Y(22) - b, shade(PRO.coat, 0.8));
  if (flutter > 0) P.rect(X(-6) - flutter, coatEnd - 4, 2, 4, shade(PRO.coat, 0.85));
  P.rect(X(-4) + ln, Y(11) + b, 8, Y(22) - Y(11), PRO.shirt);
  P.rect(X(-5) + ln, Y(11) + b, 2, Y(22) - Y(11), PRO.coat);
  P.rect(X(3) + ln, Y(11) + b, 2, Y(22) - Y(11), PRO.coat);
  P.rect(X(-4) + ln, Y(22) + b, 9, 1, PRO.belt);

  leg(front.dx, front.lift ?? 0, PRO.pants, PRO.boot, 4);

  // Ảnh Vệ's second blade, held reverse-grip in the back hand: drawn over the coat so the pair reads at 48 px
  if (WEAPON === "twin" && (ARMS[p.arm ?? "rest"] as ArmPose).blade) {
    const hx2 = sx + backA.h[0], hy = sy + backA.h[1];
    const tipX = hx2 + 9 + ln, tipY = hy - 7; // angled forward and up from the hand, along the body
    P.line(hx2, hy, tipX, tipY, PRO.blade, 1); P.set(tipX, tipY, PRO.bladeHi);
    P.rect(hx2 - 1, hy, 2, 2, PRO.grip);
  }

  // satchel strap + bag (silhouette anchor)
  P.line(X(3) + ln, Y(11) + b, X(-4) + ln, Y(21) + b, PRO.strap);
  P.rect(X(-8) + ln, Y(19) + b, 4, 5, PRO.bag);
  P.rect(X(-8) + ln, Y(19) + b, 4, 1, shade(PRO.bag, 0.75));

  // head + hair tail (silhouette anchor); the tail trails behind motion
  const hx0 = ln + (ln > 1 ? 1 : ln < -1 ? -1 : 0);
  P.rect(X(0) + hx0, Y(9) + b, 3, 2, skinS);
  P.rect(X(-3) + hx0, Y(2) + b, 7, 8, PRO.skin);
  P.rect(X(4) + hx0, Y(5) + b, 1, 2, PRO.skin);
  P.rect(X(-3) + hx0, Y(1) + b, 8, 3, PRO.hair);
  P.rect(X(-3) + hx0, Y(3) + b, 2, 4, PRO.hair);
  const tailUp = hairK >= 2 ? 1 : 0;
  P.rect(X(-6) + hx0 - Math.min(hairK, 2), Y(4) + b - tailUp, 3, 2, PRO.hair);
  P.set(X(-7) + hx0 - Math.min(hairK, 2), Y(hairK >= 2 ? 3 : 6) + b, PRO.hair);
  P.set(X(-4) + hx0, Y(4) + b, "#6b4a2f");
  P.set(X(4) + hx0, Y(3) + b, PRO.hair); P.set(X(4) + hx0, Y(4) + b, PRO.hair);
  if (p.eyes === "closed") { P.set(X(2) + hx0, Y(5) + b, skinS); P.set(X(1) + hx0, Y(6) + b, "#3b2a22"); P.set(X(2) + hx0, Y(6) + b, "#3b2a22"); }
  else P.set(X(2) + hx0, Y(5) + b, "#1b1714");

  const arm = ARMS[p.arm ?? "rest"] as ArmPose;
  if (!arm.blade && WEAPON === "staff") { // the staff slung across the back, charm up behind the shoulder
    P.line(X(-9) + ln, Y(30) + b, X(4) + ln, Y(1) + b, PRO.grip, 1);
    P.set(X(4) + ln, Y(1) + b, "#9fe0a0");
  } else if (!arm.blade && WEAPON === "crossbow") { // the crossbow on its sling at the hip, a bolt case on the belt
    P.line(X(-8) + ln, Y(24) + b, X(-1) + ln, Y(19) + b, PRO.grip, 2);
    P.line(X(-9) + ln, Y(18) + b, X(-7) + ln, Y(28) + b, shade(PRO.guard, 0.85), 1);
    P.rect(X(3) + ln, Y(21) + b, 2, 5, PRO.sheath);
  } else if (!arm.blade && WEAPON === "twin") { // two short sheaths crossed at the small of the back
    P.line(X(-2) + ln, Y(18) + b, X(-9) + ln, Y(27) + b, PRO.sheath, 2); P.line(X(-8) + ln, Y(18) + b, X(-1) + ln, Y(26) + b, shade(PRO.sheath, 0.85), 2);
    P.set(X(-2) + ln, Y(17) + b, PRO.grip); P.set(X(-8) + ln, Y(17) + b, PRO.grip);
  } else if (!arm.blade && WEAPON === "sword") { // sheathed sword at the hip: grip forward-up, scabbard trailing back-down
    P.line(X(4) + ln, Y(19) + b, X(2) + ln, Y(22) + b, PRO.grip, 1);
    P.line(X(1) + ln, Y(21) + b, X(4) + ln, Y(23) + b, PRO.guard, 1);
    P.line(X(2) + ln, Y(23) + b, X(-9) + ln, Y(37) + b, PRO.sheath, 2);
    P.set(X(-9) + ln, Y(37) + b, PRO.guard);
  } else if (!arm.blade) { // brush-knife tucked through the belt, blade down and back
    P.line(X(4) + ln, Y(18) + b, X(2) + ln, Y(22) + b, PRO.grip, 1);
    P.line(X(2) + ln, Y(23) + b, X(-4) + ln, Y(31) + b, PRO.sheath, 2);
  }
  drawArm(arm, PRO.sleeve, PRO.skin, true);
  P.outline();

  // smear: a 2-tone arc along the blade path, drawn after the outline so it reads as motion, not form
  if (p.smear) {
    const k = BLADE - 24; // the smear follows the blade tip, so it shrinks with a shorter weapon
    const [a0, a1, r] = p.smear === "down" ? [-1.15, 0.95, 30 + k] : p.smear === "up" ? [0.9, -1.25, 30 + k] : [-2.0, 0.45, 33 + k];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps, fade = i / steps;
      const px = sx + 2 + Math.cos(a) * r, py = sy + Math.sin(a) * r;
      if (!P.get(px, py)) P.set(px, py, fade > 0.55 ? PRO.bladeHi : "#9fb0b6");
      const px2 = sx + 2 + Math.cos(a) * (r - 2), py2 = sy + Math.sin(a) * (r - 2);
      if (fade > 0.35 && !P.get(px2, py2)) P.set(px2, py2, "#c9d4d8");
    }
  }
  return P;
}

/** Lying on the ground (death, last frame). Drawn separately because it is not a standing pose. */
export function protagonistLying(): Px {
  const P = new Px(72, 76), g = 72, o = 12;
  P.rect(6 + o, g - 4, 12, 3, PRO.pants); P.rect(4 + o, g - 4, 3, 3, PRO.boot); P.rect(9 + o, g - 2, 2, 1, PRO.wrap);
  P.rect(16 + o, g - 6, 16, 5, PRO.coat); P.rect(18 + o, g - 6, 12, 2, PRO.shirt); P.line(18 + o, g - 6, 29 + o, g - 2, PRO.strap);
  P.rect(31 + o, g - 7, 7, 6, PRO.skin); P.rect(31 + o, g - 8, 7, 3, PRO.hair); P.rect(38 + o, g - 8, 3, 2, PRO.hair);
  P.rect(24 + o, g - 2, 8, 2, PRO.sleeve); P.set(32 + o, g - 2, RED); P.rect(33 + o, g - 2, 2, 2, PRO.skin);
  P.line(36 + o, g - 1, 38 + o, g - 1, PRO.grip); P.line(39 + o, g - 1, 39 + o + BLADE, g - 1, PRO.blade);
  return P.outline();
}

/* ---------------- startled boar (thú hoảng) ---------------- */
export interface BoarPose { legs?: number; gallop?: boolean; headDy?: number; bodyDy?: number; side?: boolean; squint?: boolean; recoil?: number;
  /** Prologue S6: a boar with a clump of Linh Suy roots through its shoulder (black, wet, green-tipped; prose Ch. 2). */
  roots?: boolean; }
export function boar(p: BoarPose = {}): Px {
  const P = new Px(36, 24);
  const body = "#5a4a3c", belly = mix(body, "#c9a78a", 0.35), dark = shade(body, 0.78);
  const bd = p.bodyDy ?? 0, hd = p.headDy ?? 0, rx = -(p.recoil ?? 0);
  if (p.side) {
    P.ell(17, 18, 13, 5, body); P.ell(17, 20, 10, 2, belly); P.ell(29, 19, 5, 4, body);
    for (const x of [9, 13, 20, 24]) P.line(x, 14, x - 2, 9, dark);
    P.set(30, 18, "#2a211c"); P.line(33, 21, 35, 19, "#e9e1cf");
    return P.outline();
  }
  // leg cycle: walk (4 phases) or gallop (2 phases: stretched / gathered)
  const k = p.legs ?? 0;
  const walk = [[0, 1, 0, -1], [1, 0, -1, 0], [0, -1, 0, 1], [-1, 0, 1, 0]][k % 4];
  const gal = k % 2 === 0 ? [3, 3, -3, -3] : [-1, -1, 2, 2];
  const off = p.gallop ? gal : walk;
  const lift = p.gallop && k % 2 === 1 ? 2 : 0;
  [[8, 1], [12, 0], [22, 1], [26, 0]].forEach(([x, back], i) => P.rect(x + off[i] + rx, 15 + bd + (i < 2 ? 0 : 0), 3, 6 - bd - lift, back ? dark : body));
  P.ell(17 + rx, 12 + bd, 12, 6, body);
  P.ell(17 + rx, 15 + bd, 9, 2, belly);
  P.ell(28 + rx, 13 + bd + hd, 5, 4, body);
  P.rect(31 + rx, 13 + bd + hd, 3, 3, mix(body, "#c9a78a", 0.25));
  P.set(33 + rx, 14 + bd + hd, "#2a211c");
  P.set(29 + rx, 11 + bd + hd, p.squint ? dark : "#e8b04a");
  P.line(32 + rx, 16 + bd + hd, 34 + rx, 13 + bd + hd, "#e9e1cf");
  P.tri(25 + rx, 8 + bd + hd, 27 + rx, 5 + bd + hd, 28 + rx, 9 + bd + hd, shade(body, 0.85));
  for (let i = 0; i < 6; i++) P.set(9 + i * 2 + rx, 6 + bd + (i % 2) - (p.gallop ? 1 : 0), dark);
  if (p.roots) { // a clump of roots breaking out of the shoulder, still wet
    for (const [x0, h, lean] of [[19, 6, -1], [21, 8, 0], [23, 5, 1], [20, 4, -2]] as const) {
      P.line(x0 + rx, 7 + bd, x0 + lean + rx, 7 + bd - h, "#1a1512");
      P.set(x0 + lean + rx, 6 + bd - h, "#7fa65a");
    }
    P.set(22 + rx, 8 + bd, "#2c2420");
  }
  return P.outline();
}

/* ---------------- Nanh Rễ (concept pick A, living roots) ---------------- */
export interface NanhPose {
  bob?: number;
  legs?: number; // walk phase 0–3
  gallop?: boolean;
  /** low = charge windup (head down, hooves planted); skid = end of a charge (braced, head up); winded = the counter window after it. */
  pose?: "normal" | "low" | "rear" | "toss" | "slam" | "daze" | "flinch" | "skid" | "winded";
  collapse?: number; // 0 standing … 3 down
  sway?: number; // root sway (secondary motion)
}
export function nanhRe(p: NanhPose = {}): Px {
  const P = new Px(100, 60), r = rng(11);
  const body = "#6b5a4c", belly = mix(body, "#d0b89a", 0.35), root = "#2c2420", tip = "#7fa65a";
  const b = p.bob ?? 0, pose = p.pose ?? "normal", col = p.collapse ?? 0, sway = p.sway ?? 0;
  const ox = pose === "flinch" ? -3 : 0;
  const dy = col >= 3 ? 8 : col === 2 ? 5 : col === 1 ? 2 : pose === "slam" ? 2 : pose === "low" ? 2 : pose === "winded" ? 1 : 0;
  // Cloud playtest: the charge windup and the skid needed far more extreme poses to read at a glance.
  const hy = col >= 3 ? 1 : col >= 1 ? 2 + col : pose === "low" ? 10 : pose === "rear" ? -7 : pose === "toss" ? -5 : pose === "slam" ? 4 : pose === "daze" ? 5 : pose === "skid" ? -5 : pose === "winded" ? 5 : 0;
  const hx = pose === "low" ? 5 : pose === "toss" ? 3 : pose === "daze" ? -1 : pose === "skid" ? -3 : 0;
  // legs
  if (col < 3) {
    const k = p.legs ?? 0;
    const walk = [[0, 2, 0, -2], [2, 0, -2, 0], [0, -2, 0, 2], [-2, 0, 2, 0]][k % 4];
    const gal = k % 2 === 0 ? [-4, -4, 4, 4] : [2, 2, -2, -2];
    const off = p.gallop ? gal : walk;
    // low: hind legs pushed back, front hooves planted forward; skid: everything braced forward against momentum
    const stance = pose === "low" ? [-4, -4, 5, 5] : pose === "skid" ? [4, 4, 8, 8] : [0, 0, 0, 0];
    ([[26, 1], [36, 0], [58, 1], [68, 0]] as const).forEach(([x, back], i) => {
      const frontLeg = x > 50;
      const lift = (pose === "rear" && frontLeg ? 5 : 0) + (col === 1 && frontLeg ? 4 : 0) + (col === 2 ? 5 : 0) + (pose === "low" ? 2 : 0);
      const lh = Math.max(3, 12 - lift), hx0 = x + off[i] + stance[i] + ox;
      P.rect(hx0, 54 - lh - 1 + 0, 5, lh, back ? shade(body, 0.8) : body);
      P.rect(hx0, 52, 6, 3, "#2a211c");
      // dirt ploughed up in front of planted / skidding front hooves
      if (frontLeg && (pose === "low" || pose === "skid")) {
        P.rect(hx0 + 6, pose === "skid" ? 50 : 52, pose === "skid" ? 4 : 3, pose === "skid" ? 5 : 3, "#4a3a2e");
        if (pose === "skid") { P.set(hx0 + 11, 47, "#4a3a2e"); P.set(hx0 + 12, 49, "#5a4836"); }
      }
    });
  }
  P.ell(46 + ox, 33 + b + dy, 32, col >= 3 ? 12 : 14, body);
  P.ell(46 + ox, 39 + b + dy, 26, 6, belly);
  const H = (x: number) => x + hx + ox, V = (y: number) => y + b + dy + hy;
  P.ell(H(78), V(36), 12, 10, body);
  P.rect(H(86), V(38), 7, 7, mix(body, "#d0b89a", 0.25));
  P.set(H(92), V(41), "#2a211c"); P.set(H(92), V(43), "#2a211c");
  P.tri(H(72), V(25), H(77), V(18), H(79), V(27), shade(body, 0.85));
  const eyeOpen = col < 3 && pose !== "daze" && pose !== "flinch";
  if (pose === "winded") P.rect(H(85), V(45), 6, 2, "#2a211c"); // mouth open, blowing
  P.set(H(81), V(33), eyeOpen ? "#e8b04a" : shade(body, 0.7)); P.set(H(82), V(33), eyeOpen ? "#e8b04a" : "#2a211c");
  const tuskUp = pose === "toss" ? -3 : 0;
  P.line(H(88), V(45), H(95), V(36) + tuskUp, "#e9e1cf", 2);
  P.line(H(86), V(46), H(92), V(40) + tuskUp, "#e9e1cf", 1);
  for (const [x, y] of [[90, 42], [92, 39], [94, 37]]) P.set(H(x), V(y) + (tuskUp ? -1 : 0), root);
  // roots through the back, swaying (secondary motion); droop when dazed or collapsing
  const droop = pose === "daze" || pose === "winded" || col > 0 ? 3 : 0;
  for (let i = 0; i < 16; i++) {
    const x = 18 + i * 3.6 + r() * 2 + ox, y = 22 + Math.abs(i - 8) * 0.6 + b + dy, h = 5 + r() * 9 - droop;
    const ex = x + (r() - 0.5) * 6 + sway * (1 + (i % 3)) - droop;
    P.line(x, y, ex, y - h, root, 1);
    P.set(ex, y - h - 1, tip);
  }
  for (let k2 = 0; k2 < 6; k2++) { const sx = 26 + k2 * 8 + ox; P.line(sx, 30 + b + dy, sx + 6, 36 + b + dy, shade(root, 1.4)); }
  return P.outline();
}

/**
 * Arena landmark (cloud playtest): a lightning-split tree whose exposed roots spread across the clearing,
 * the same living roots as Nanh Rễ's back, with a faint Mạch-green glow in the split.
 */
export function splitTree(): Px {
  const P = new Px(150, 300), r = rng(77), T = 116; // trunks run up into the canopy; T shifts the base down
  const bark = "#33261d", hi = "#4e3a2b", dark = "#140f0c", root = "#2c2420", tip = "#7fa65a", glow = "#9cc76a";
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let y = 0; y < 156 + T; y++) {
    const t = Math.max(0, (y - T) / 156); // straight trunks above, splitting apart toward the base
    const l0 = lerp(10, 50, t), l1 = lerp(36, 73, t), r0 = lerp(112, 77, t), r1 = lerp(140, 100, t);
    P.rect(l0, y, l1 - l0, 1, bark); P.rect(r0, y, r1 - r0, 1, bark);
    P.rect(l1 - 2, y, 2, 1, hi); P.rect(r0, y, 2, 1, hi); // lit inner edges of the split
    if (y > 104 + T) P.rect(l1, y, Math.max(0, r0 - l1), 1, dark); // the hollow at the base
    if (r() < 0.22) P.set(lerp(l0, l1, r()), y, dark);
    if (r() < 0.22) P.set(lerp(r0, r1, r()), y, dark);
  }
  for (let i = 0; i < 14; i++) P.set(lerp(70, 80, r()), 118 + T + r() * 36, r() < 0.5 ? glow : tip);
  // exposed roots arching over the ground
  for (let i = 0; i < 11; i++) {
    const sx = 52 + i * 4.6, ex = sx + (i - 5) * 13 + (r() - 0.5) * 8, my = 166 + T + r() * 6;
    P.line(sx, 152 + T, (sx + ex) / 2, my - 6, root, i % 3 === 0 ? 3 : 2);
    P.line((sx + ex) / 2, my - 6, ex, 182 + T, root, 2);
    if (i % 2) P.set(ex, 181 + T, tip);
  }
  return P.outline();
}

export function piglet(frame: number): Px {
  const P = new Px(12, 9), body = mix("#6b5a4c", "#c9a78a", 0.4);
  P.ell(5, 5 - (frame === 1 ? 1 : 0), 4, 3, body);
  P.rect(2 + frame, 7, 1, 2, body); P.rect(7 - frame, 7, 1, 2, body);
  P.set(9, 4 - (frame === 1 ? 1 : 0), "#2a211c");
  for (let s = -2; s <= 2; s += 2) P.set(5 + s, 3 - (frame === 1 ? 1 : 0), "#e6d3b4");
  return P.outline();
}

export function rootSpike(stage: number): Px {
  // stage 0: tip breaking ground, 1: full, 2: cracking/withdrawing
  const P = new Px(12, 36), h = stage === 0 ? 10 : 34;
  P.tri(1, 35, 6, 36 - h, 11, 35, stage === 2 ? "#3a302a" : "#2c2420");
  P.line(6, 35, 6, 37 - h + 2, "#3e332c");
  if (stage !== 2) { P.set(6, 36 - h - 1, "#7fa65a"); P.set(5, 37 - h, "#7fa65a"); P.set(7, 38 - h, "#9cc76a"); }
  else for (let i = 0; i < 4; i++) P.set(3 + i * 2, 20 + i * 4, "#1a1512");
  P.rect(0, 33, 12, 3, "#3e332c");
  return P.outline();
}

export function bush(shake: number): Px {
  const P = new Px(28, 24), o = shake;
  P.ell(14, 15, 12, 9, "#3e6a3a"); P.ell(9 + o, 11, 6, 6, "#4f7f45"); P.ell(18 + o, 10, 7, 6, "#4a7840");
  for (let i = 0; i < 8; i++) P.set(5 + i * 2.5 + o, 8 + (i % 3) * 4, "#7aa45c");
  P.rect(12, 20, 4, 4, "#4a3524");
  return P.outline();
}

/** An antidote herb (Ch. I): pale violet flowers on a low stem, so it never reads as the healing herb. */
export function antidote(glint: number): Px {
  const P = new Px(11, 12);
  P.line(5, 11, 5, 5, "#4f7f45"); P.ell(3, 7, 2, 1.2, "#6a9a52"); P.ell(7, 6, 2, 1.2, "#6a9a52");
  P.ell(5, 3, 2, 1.6, "#b8a0e0"); P.set(5, 3, "#f2ecff"); P.set(3, 2, "#9a80c8"); P.set(7, 2, "#9a80c8");
  P.outline();
  if (glint === 1) { P.set(8, 0, "#fffbe6"); P.set(9, 1, "#f2ecff"); }
  if (glint === 2) { P.set(1, 1, "#fffbe6"); }
  return P;
}

/** A puff of poison spores (độc thảo mist, Ch. I): sickly yellow-green, two sizes. */
export function sporePuff(big: number): Px {
  const P = new Px(10, 10), r = rng(77 + big);
  P.ell(5, 5, big ? 4.5 : 3, big ? 4 : 2.6, "#9ab84a");
  for (let i = 0; i < 8; i++) P.set(1 + r() * 8, 1 + r() * 8, r() < 0.5 ? "#c8d870" : "#6a8a3a");
  return P;
}

/** The HUD icon of an absorbed Mạch Ấn: a disc with the converging grooves, in the source realm's accent (Thanh Mộc green). */
export function machAnIcon(accent: string): Px {
  const P = new Px(12, 12);
  P.ell(6, 6, 5.4, 5.4, "#1c2a20");
  machGrooves(P, 6, 6, 4.6, accent, 5, 1.3);
  return P.outline();
}

export function herb(glint: number): Px {
  const P = new Px(11, 12);
  P.line(5, 11, 5, 4, "#4f7f45"); P.ell(3, 5, 2, 1.4, "#7aa45c"); P.ell(7, 4, 2, 1.4, "#7aa45c"); P.set(5, 2, "#d4b04a");
  P.outline();
  if (glint === 1) { P.set(8, 1, "#f6e7a0"); P.set(9, 1, "#fffbe6"); P.set(8, 0, "#f6e7a0"); }
  if (glint === 2) { P.set(2, 2, "#fffbe6"); }
  return P;
}

/**
 * The Mạch motif: curved grooves converging on one point at the centre ("những đường rãnh uốn cong, hội tụ vào một
 * điểm ở giữa", Ch1). The same mark is on the shrine's altar stone, the station's face and the Mạch Ấn itself, so
 * the player learns to read it (Art Bible §4).
 */
export function machGrooves(P: Px, cx: number, cy: number, r: number, col: string, arms = 5, swirl = 1.3): void {
  for (let k = 0; k < arms; k++) {
    const a0 = (k / arms) * Math.PI * 2 - Math.PI / 2;
    for (let t = 1; t >= 0.08; t -= 0.04) {
      const rr = r * t, a = a0 + (1 - t) * swirl;
      P.set(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, col);
    }
  }
  P.set(cx, cy, col);
}

/**
 * The miếu Mạch (ADR-0006 checkpoint): a small village shrine under the old tree. Three stone steps up to a plinth,
 * lime-washed walls between two stone columns, a mossy tiled roof with upturned corners, and through the open front,
 * the altar and its grey stone slab carved with the Mạch grooves (Ch. 2: "Trên bàn thờ không có tượng thần nào, chỉ có
 * một phiến đá xám khắc những đường cong uốn lượn hội tụ vào giữa"). Lit: the grooves glow Mạch-green and a small oil
 * lamp burns beside the stone; `flicker` 0–2 breathes the glow.
 */
export function shrine(lit: boolean, flicker = 0): Px {
  const P = new Px(64, 62), r = rng(4242);
  const step = "#7a776c", stepHi = "#96938a", wall = "#aaa088", wallS = "#8e846c", col = "#6e6a5e", colHi = "#86826f";
  const tile = "#4e5a4c", tileHi = "#62705e", tileS = "#3c463a", dark = "#15120e";
  // steps and plinth
  P.rect(4, 58, 56, 4, step); P.rect(4, 58, 56, 1, stepHi);
  P.rect(8, 54, 48, 4, step); P.rect(8, 54, 48, 1, stepHi);
  P.rect(10, 48, 44, 6, "#6a675d"); P.rect(10, 48, 44, 1, stepHi);
  for (let i = 0; i < 14; i++) P.set(5 + r() * 54, 55 + r() * 6, r() < 0.5 ? "#5e6a50" : "#6a6658"); // moss in the joints
  // walls and columns
  P.rect(12, 24, 40, 24, wall);
  for (let i = 0; i < 40; i++) P.set(12 + r() * 40, 24 + r() * 24, r() < 0.6 ? wallS : "#7e8a6a"); // old lime, damp, moss
  P.rect(12, 24, 4, 24, col); P.rect(48, 24, 4, 24, col); P.rect(13, 24, 1, 24, colHi); P.rect(49, 24, 1, 24, colHi);
  // the open front: the dark inside, the altar, the stone
  P.rect(19, 28, 26, 20, dark);
  P.rect(21, 42, 22, 2, "#4a3524"); P.rect(22, 44, 2, 4, "#3a2a1c"); P.rect(40, 44, 2, 4, "#3a2a1c");
  P.rect(26, 31, 12, 11, lit ? "#8e8a7c" : "#77736a"); P.rect(26, 31, 12, 1, "#a19d8e");
  const glow = lit ? ["#7ee08a", "#9cf0a4", "#6fd07c"][flicker % 3] : "#5a5a52";
  machGrooves(P, 32, 36, 5, glow);
  if (lit) {
    const halo = ["#2a4a30", "#30583a", "#264430"][flicker % 3]; // Mạch light on the dark wall behind the stone
    for (const [x, y] of [[24, 30], [40, 30], [23, 36], [41, 36], [25, 41], [39, 41], [32, 29]]) P.set(x, y, halo);
    P.rect(39, 39, 2, 3, "#8a7a52"); P.set(39, 38 - (flicker % 2), "#ffcf6a"); P.set(40, 37, "#fff2c8"); // the oil lamp
  }
  // roof: mossy tiles, a curved eave, the corners turned up (đầu đao), a ridge
  for (let y = 10; y < 25; y++) {
    const u = (y - 10) / 14, half = 18 + u * 14, sag = Math.round(Math.sin(u * Math.PI) * 0); // straight pitch
    P.rect(32 - half, y + sag, half * 2, 1, (y % 3 === 0) ? tileHi : tile);
  }
  for (let x = 4; x < 60; x += 4) for (let y = 11; y < 24; y++) if (P.get(x, y) === tile || P.get(x, y) === tileHi) P.set(x, y, tileS);
  P.rect(2, 24, 60, 2, tileS);
  P.line(2, 24, 0, 18, tileS, 2); P.set(0, 17, tileHi); P.line(61, 24, 63, 18, tileS, 2); P.set(63, 17, tileHi); // upturned corners
  P.rect(14, 8, 36, 3, tileS); P.rect(14, 8, 36, 1, tileHi);
  P.line(14, 9, 11, 5, tileS, 2); P.line(49, 9, 52, 5, tileS, 2); // ridge ends curling up
  P.ell(32, 6, 2, 2, lit ? "#9cf0a4" : "#7a776c"); // the ridge pearl
  for (let i = 0; i < 10; i++) P.set(6 + r() * 52, 12 + r() * 12, "#6a7a4a"); // moss on the tiles
  return P.outline();
}

export function sign(): Px {
  const P = new Px(14, 18);
  P.rect(6, 8, 2, 10, "#4a3524"); P.rect(1, 2, 12, 8, "#7a5a3a"); P.rect(1, 2, 12, 1, "#9a7a52");
  return P.outline();
}

export function groundTile(): Px {
  const P = new Px(16, 16), r = rng(5);
  P.rect(0, 0, 16, 16, "#2a2a1c");
  P.rect(0, 0, 16, 3, "#3e5a2e"); P.rect(0, 3, 16, 1, "#2f4426");
  for (let i = 0; i < 10; i++) P.set(r() * 16, 5 + r() * 11, "#34331f");
  P.set(r() * 16, 0, "#5a7a3e"); P.set(r() * 16, 1, "#5a7a3e");
  return P;
}

export function dirtTile(): Px {
  const P = new Px(16, 16), r = rng(9);
  P.rect(0, 0, 16, 16, "#2a2a1c");
  for (let i = 0; i < 12; i++) P.set(r() * 16, r() * 16, i % 3 ? "#34331f" : "#232317");
  return P;
}

/* ---------------- FX sprites ---------------- */
/** Slash arc, 3 frames: leading edge (0), full arc (1), thinning tail (2). */
export function slash(level: number, frame: number): Px {
  const w = 54 + level * 8, h = 50 + level * 8, P = new Px(w, h);
  const c = level >= 2 ? "#f6eccc" : "#e3eaec";
  const from = frame === 2 ? 12 : 0, to = frame === 0 ? 14 : 24;
  for (let t = from; t <= to; t++) {
    const a = -Math.PI * 0.45 + (Math.PI * 0.9 * t) / 24, rx = w * 0.45, ry = h * 0.45;
    P.set(w * 0.2 + Math.cos(a) * rx, h / 2 + Math.sin(a) * ry, c);
    if (frame < 2 || t % 2 === 0) P.set(w * 0.2 + Math.cos(a) * (rx - 2), h / 2 + Math.sin(a) * (ry - 2), shade(c, 0.75));
    if (level > 0 && frame === 1) P.set(w * 0.2 + Math.cos(a) * (rx - 4), h / 2 + Math.sin(a) * (ry - 4), shade(c, 0.55));
  }
  return P;
}
export function dustFrame(f: number): Px {
  const P = new Px(8, 8), rr = [3.4, 2.8, 1.8][f];
  P.ell(4, 4, rr, rr, ["#8a8670", "#7a7662", "#6a6654"][f]);
  if (f === 0) P.ell(3, 3, 1.5, 1.5, "#a8a48c");
  return P;
}
export function sparkFrame(f: number): Px {
  const P = new Px(5, 3);
  if (f === 0) P.rect(0, 1, 5, 1, "#fff6d8");
  if (f === 1) { P.rect(1, 1, 3, 1, "#f6e7a0"); }
  if (f === 2) P.set(2, 1, "#e8b04a");
  return P;
}
export function impactFrame(f: number): Px {
  const P = new Px(21, 21), c = 10;
  const len = [6, 9, 10][f], col = ["#ffffff", "#f6e7a0", "#e8b04a"][f];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + (f === 1 ? 0.2 : 0), inner = f === 2 ? 6 : f === 1 ? 3 : 0;
    P.line(c + Math.cos(a) * inner, c + Math.sin(a) * inner, c + Math.cos(a) * len, c + Math.sin(a) * len, col);
  }
  if (f === 0) P.ell(c, c, 3, 3, "#ffffff");
  return P;
}
export function moteFrame(): Px { const P = new Px(2, 2); P.rect(0, 0, 2, 2, "#d9f0b0"); P.set(1, 1, "#a9c98a"); return P; }
export function leafFrame(f: number): Px {
  // yellowing leaf with a dark vein: the first sign of Linh Suy (Ch1)
  const P = new Px(6, 5);
  if (f === 0) { P.ell(3, 2, 2.6, 1.6, "#d4b04a"); P.line(1, 2, 5, 2, "#3a2a18"); }
  else { P.rect(2, 0, 2, 5, "#c9a040"); P.line(3, 0, 3, 4, "#3a2a18"); }
  return P;
}
export function tuftFrame(f: number): Px {
  const P = new Px(9, 7), lean = f - 1;
  const g1 = "#4f7f45", g2 = "#6a9a52";
  P.line(1, 6, 1 + lean, 2, g1); P.line(4, 6, 4 + lean * 2, 0, g2); P.line(7, 6, 7 + lean, 3, g1);
  return P;
}
export function ringFrame(f: number): Px {
  const s = 15 + f * 8, P = new Px(s, s);
  for (let i = 0; i < 28; i++) { const a = (Math.PI * 2 * i) / 28; P.set(s / 2 + Math.cos(a) * (s / 2 - 1), s / 2 + Math.sin(a) * (s / 2 - 1), ["#e8ffd0", "#9cf0a4", "#5fae6a"][f]); }
  return P;
}

/** Thanh Mộc mood A background, 160×90 (displayed ×4). */
export function thanhMocBackground(): Px {
  const P = new Px(160, 90), r = rng(101);
  const p = { sky1: "#a9c98a", sky2: "#5f8f55", sky3: "#2f5537", far: "#2c4630", canopy: "#21402a", light: "#cfe6a3", mid: "#4a3524" };
  P.bands([p.sky1, p.sky2, p.sky3], 0, 90);
  for (let i = 0; i < 9; i++) { const x = r() * 160, w = 8 + r() * 10; P.rect(x, 0, w, 90, p.far); }
  for (let c = 0; c < 16; c++) P.ell(r() * 160, r() * 14, 14 + r() * 10, 8 + r() * 5, p.canopy);
  for (let s = 0; s < 5; s++) { const sx = 10 + r() * 140; for (let y = 10; y < 90; y++) if ((y + s) % 3) P.set(sx + y * 0.35, y, p.light); }
  for (let t = 0; t < 3; t++) { const tx = 15 + t * 55 + r() * 10, tw = 12 + r() * 5; P.rect(tx, 0, tw, 90, mix(p.mid, p.far, 0.4)); }
  return P;
}

/* =====================================================================================
 * Registration: every frame becomes its own texture key. Clips (src/clips.ts) reference keys.
 * ===================================================================================== */
/** Hero frame keys drawn by the generator (authored frames that replaced one are not in here, ADR-0011). */
const generatedHero = new Set<string>();

/** The hero's frames, drawn with the current weapon. Keys that already exist (authored art) are left alone. */
function registerHero(scene: Phaser.Scene): void {
  // an art-trial candidate (?art=trial) stands in for the generated frame while he carries the weapon it was drawn with
  heroPoses((key, px) => {
    if (scene.textures.exists(key)) return;
    const t = trialFrame(key, WEAPON);
    if (t) addPlaced(scene, key, t); else scene.textures.addCanvas(key, px().toCanvas());
    generatedHero.add(key);
  });
}

/**
 * His generated frames as canvases, whatever is registered (the art-trial review; character-set checks). Drawn with
 * the current weapon, or with `weapon` (then the current one is restored before returning).
 */
export function generatedHeroFrames(weapon: Weapon = WEAPON): Map<string, HTMLCanvasElement> {
  const m = new Map<string, HTMLCanvasElement>(), was = WEAPON;
  setWeapon(weapon);
  try { heroPoses((key, px) => m.set(key, px().toCanvas())); } finally { setWeapon(was); }
  return m;
}

/** Every key the generator draws for him (the same for every weapon): what a complete character set must cover. */
export function heroFrameKeys(): string[] {
  const keys: string[] = [];
  heroPoses((key) => keys.push(key));
  return keys;
}

/** Every hero frame: `add(key, draw)`, drawn only if the caller needs it. */
function heroPoses(add: (key: string, px: () => Px) => void): void {
  const pose = (key: string, p: Pose) => add(key, () => protagonist(p));

  // idle: breathing (bob), coat and hair settle; plus a blink frame
  [[0, 0, 0], [0, 0, 1], [1, 1, 1], [1, 1, 0], [1, 0, 0], [0, 0, 0]].forEach(([bob, coat, hair], i) => pose(`p_idle${i}`, { bob, coat, hair }));
  pose("p_blink", { eyes: "closed" });
  // run: 8 frames (contact, down, pass, up) × 2 with opposite arm swing; bob is lowest just after contact
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph);
    const fdx = Math.round(9 * c); // ±9 px stride (was ±6): planted feet now keep up with ground speed (playtest I-07)
    pose(`p_run${i}`, {
      lean: 2, bob: [1, 2, 1, 0][i % 4],
      front: { dx: fdx, lift: s > 0.3 ? Math.round(5 * s) : 0 },
      back: { dx: -fdx, lift: s < -0.3 ? Math.round(-5 * s) : 0 },
      arm: fdx > 2 ? "swingB" : fdx < -2 ? "swingF" : "rest",
      backArm: fdx > 2 ? "swingF" : fdx < -2 ? "swingB" : "rest",
      coat: 2 + (i % 2), hair: 1 + (i % 2),
    });
  }
  pose("p_runStart", { lean: 3, bob: 1, front: { dx: 4 }, back: { dx: -4, lift: 2 }, arm: "swingB", backArm: "swingF", coat: 1, hair: 1 });
  pose("p_skid", { lean: -3, bob: 2, front: { dx: 6 }, back: { dx: -3 }, arm: "swingF", backArm: "tuck", coat: 4, hair: 2 });
  pose("p_stop", { lean: -1, bob: 1, front: { dx: 2 }, back: { dx: -2 }, coat: 2, hair: 1 });
  // air
  pose("p_takeoff", { lean: 1, front: { dx: 2, lift: 4 }, back: { dx: -3 }, arm: "reach", backArm: "swingB", coat: 0, hair: 0 });
  pose("p_rise", { front: { dx: 3, lift: 5 }, back: { dx: -2, lift: 1 }, arm: "reach", backArm: "swingB", coat: 1, hair: 0 });
  pose("p_apex", { bob: 1, front: { dx: 3, lift: 4 }, back: { dx: -2, lift: 3 }, arm: "tuck", backArm: "swingF", coat: 3, hair: 2 });
  pose("p_fall0", { front: { dx: 2, lift: 1 }, back: { dx: -3 }, arm: "swingF", backArm: "swingF", coat: 4, hair: 2 });
  pose("p_fall1", { front: { dx: 2, lift: 2 }, back: { dx: -3 }, arm: "tuck", backArm: "swingF", coat: 5, hair: 2 });
  pose("p_land0", { bob: 5, lean: 1, front: { dx: 5 }, back: { dx: -5 }, arm: "swingF", backArm: "swingB", coat: 2, hair: 1 });
  pose("p_land1", { bob: 2, front: { dx: 3 }, back: { dx: -3 }, coat: 1 });
  // light A (downward diagonal)
  // air slash: legs tucked as at the apex, an overhead chop forward and down (Phase 2)
  const tuck = { front: { dx: 3, lift: 4 }, back: { dx: -2, lift: 3 } };
  pose("p_airW", { ...tuck, lean: -1, arm: "over1", backArm: "swingF", coat: 3, hair: 2 });
  pose("p_airS", { ...tuck, lean: 3, arm: "chop", backArm: "swingB", coat: 3, hair: 2, smear: "over" });
  pose("p_airH", { ...tuck, lean: 3, arm: "slam", backArm: "swingB", coat: 4, hair: 2 });
  pose("p_airF", { front: { dx: 2, lift: 1 }, back: { dx: -3 }, lean: 1, arm: "follow", backArm: "swingF", coat: 4, hair: 2 });
  pose("p_aW1", { lean: -1, front: { dx: 2 }, back: { dx: -3 }, arm: "wind1", backArm: "swingF" });
  pose("p_aW2", { lean: -2, bob: 1, front: { dx: 2 }, back: { dx: -4 }, arm: "wind2", backArm: "swingF", hair: 0 });
  pose("p_aS", { lean: 3, front: { dx: 5 }, back: { dx: -4 }, arm: "strike", backArm: "swingB", coat: 2, hair: 2, smear: "down" });
  pose("p_aH", { lean: 3, front: { dx: 5 }, back: { dx: -4 }, arm: "follow", backArm: "swingB", coat: 2, hair: 2 });
  pose("p_aF", { lean: 2, bob: 1, front: { dx: 4 }, back: { dx: -4 }, arm: "follow", backArm: "swingB", coat: 1, hair: 1 });
  pose("p_aR", { lean: 1, bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "settle", backArm: "rest", coat: 1 });
  // light B (rising)
  pose("p_bW1", { lean: -1, bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "low1", backArm: "swingF" });
  pose("p_bW2", { lean: -2, bob: 2, front: { dx: 3 }, back: { dx: -4 }, arm: "low2", backArm: "swingF" });
  pose("p_bS", { lean: 3, front: { dx: 5 }, back: { dx: -4, lift: 1 }, arm: "upStrike", backArm: "swingB", coat: 2, hair: 2, smear: "up" });
  pose("p_bH", { lean: 2, front: { dx: 5 }, back: { dx: -4 }, arm: "upFollow", backArm: "swingB", coat: 2, hair: 2 });
  pose("p_bF", { lean: 1, front: { dx: 4 }, back: { dx: -3 }, arm: "upFollow", backArm: "rest", coat: 1, hair: 1 });
  pose("p_bR", { bob: 1, front: { dx: 2 }, back: { dx: -2 }, arm: "lowHold", backArm: "rest" });
  // overhead (third light, heavy, riposte)
  pose("p_oW1", { lean: -1, bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "over1", backArm: "reach" });
  pose("p_oW2", { lean: -3, bob: 2, front: { dx: 3 }, back: { dx: -5 }, arm: "over2", backArm: "reach", coat: 1 });
  pose("p_oW3", { lean: -3, bob: 3, front: { dx: 3 }, back: { dx: -5 }, arm: "over2", backArm: "reach", coat: 2 });
  pose("p_oS", { lean: 4, bob: 1, front: { dx: 6 }, back: { dx: -5 }, arm: "chop", backArm: "swingB", coat: 3, hair: 2, smear: "over" });
  pose("p_oH", { lean: 4, bob: 3, front: { dx: 6 }, back: { dx: -5 }, arm: "slam", backArm: "swingB", coat: 3, hair: 2 });
  pose("p_oF", { lean: 3, bob: 3, front: { dx: 5 }, back: { dx: -5 }, arm: "slam", backArm: "swingB", coat: 2, hair: 1 });
  pose("p_oR", { lean: 1, bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "lowHold", backArm: "rest", coat: 1 });
  // dodge
  pose("p_d0", { lean: 2, bob: 3, front: { dx: 4 }, back: { dx: -4 }, arm: "tuck", backArm: "swingB", coat: 2, hair: 1 });
  pose("p_d1", { lean: 4, bob: 6, front: { dx: 6, lift: 4 }, back: { dx: -7 }, arm: "tuck", backArm: "swingB", coat: 3, hair: 2 });
  pose("p_d2", { lean: 4, bob: 5, front: { dx: 5, lift: 3 }, back: { dx: -6, lift: 1 }, arm: "tuck", backArm: "swingB", coat: 3, hair: 2 });
  pose("p_d3", { lean: 1, bob: 2, front: { dx: 3 }, back: { dx: -3 }, arm: "swingF", backArm: "swingB", coat: 3, hair: 1 });
  // guard / parry
  pose("p_g0", { bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "guard", backArm: "tuck" });
  pose("p_g1", { bob: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "guard", backArm: "tuck", coat: 1 });
  pose("p_parry", { lean: -2, bob: 2, front: { dx: 3 }, back: { dx: -4 }, arm: "guardPush", backArm: "tuck", coat: 2, hair: 2 });
  // Cơ Sư (Phase 4): aiming and the kick; kneeling to set a trap. Ngự Linh: the staff planted for Mộc Linh
  pose("p_aim", { lean: 1, front: { dx: 4 }, back: { dx: -4 }, arm: "aim", backArm: "tuck" });
  pose("p_recoil", { lean: -1, front: { dx: 4 }, back: { dx: -4 }, arm: "recoil", backArm: "tuck", coat: 1, hair: 1 });
  pose("p_kneel", { bob: 6, front: { dx: 4, lift: 1 }, back: { dx: -5 }, arm: "fall", backArm: "tuck" });
  pose("p_plant", { bob: 1, lean: 1, front: { dx: 3 }, back: { dx: -3 }, arm: "plant", backArm: "reach", coat: 1, hair: 1 });
  pose("p_charge0", { lean: -3, bob: 2, front: { dx: 3 }, back: { dx: -5 }, arm: "over2", backArm: "reach", coat: 1 });
  pose("p_charge1", { lean: -3, bob: 3, front: { dx: 3 }, back: { dx: -5 }, arm: "over2", backArm: "reach", coat: 2, hair: 1 });
  // hurt / death / heal
  pose("p_hurt0", { lean: -3, bob: 1, front: { dx: -1, lift: 1 }, back: { dx: -3 }, arm: "hurt", backArm: "swingB", coat: 0, hair: 0, eyes: "closed" });
  pose("p_hurt1", { lean: -1, bob: 1, front: { dx: 1 }, back: { dx: -3 }, arm: "hurt", backArm: "swingB", coat: 1 });
  pose("p_death0", { lean: -3, bob: 2, front: { dx: -1 }, back: { dx: -3 }, arm: "hurt", backArm: "swingB", eyes: "closed" });
  pose("p_death1", { lean: 2, bob: 7, front: { dx: 4, lift: 4 }, back: { dx: -3 }, arm: "fall", backArm: "rest", eyes: "closed" });
  pose("p_death2", { lean: 5, bob: 11, front: { dx: 5, lift: 6 }, back: { dx: -4, lift: 2 }, arm: "fall", backArm: "fall", eyes: "closed" });
  add("p_death3", () => protagonistLying());
  pose("p_heal0", { bob: 4, front: { dx: 3, lift: 1 }, back: { dx: -4 }, arm: "reach", backArm: "tuck" });
  pose("p_heal1", { bob: 4, front: { dx: 3, lift: 1 }, back: { dx: -4 }, arm: "mouth", backArm: "tuck", eyes: "closed" });

}

/**
 * Redraw the hero for another weapon (the class chosen in Ch. I changes what he carries). Only generated frames are
 * redrawn; their outlines are rebuilt by the caller. Call while no sprite shows a hero frame (the stage's create).
 */
export function rebuildHero(scene: Phaser.Scene, weapon: Weapon): boolean {
  if (weapon === WEAPON && generatedHero.size) return false;
  setWeapon(weapon);
  for (const key of generatedHero) { scene.textures.remove(key); if (scene.textures.exists(key + "_ol")) scene.textures.remove(key + "_ol"); }
  generatedHero.clear();
  registerHero(scene);
  return true;
}

export function registerTextures(scene: Phaser.Scene): void {
  const add = (key: string, px: Px) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, px.toCanvas()); };
  registerHero(scene);
  // boar
  for (let i = 0; i < 2; i++) add(`boar_idle${i}`, boar({ bodyDy: i }));
  for (let i = 0; i < 4; i++) add(`boar_walk${i}`, boar({ legs: i }));
  for (let i = 0; i < 2; i++) add(`boar_paw${i}`, boar({ headDy: 2, legs: i * 2, bodyDy: 1 }));
  for (let i = 0; i < 2; i++) add(`boar_gal${i}`, boar({ gallop: true, legs: i }));
  for (let i = 0; i < 2; i++) add(`boar_stun${i}`, boar({ headDy: 3, squint: true, bodyDy: i }));
  add("boar_hurt", boar({ recoil: 2, squint: true }));
  add("boar_dead0", boar({ headDy: 3, bodyDy: 2, squint: true }));
  add("boar_dead1", boar({ side: true }));
  // the rooted boar (S6): same frames, roots through the shoulder
  for (let i = 0; i < 2; i++) add(`rboar_idle${i}`, boar({ bodyDy: i, roots: true }));
  for (let i = 0; i < 4; i++) add(`rboar_walk${i}`, boar({ legs: i, roots: true }));
  for (let i = 0; i < 2; i++) add(`rboar_paw${i}`, boar({ headDy: 2, legs: i * 2, bodyDy: 1, roots: true }));
  for (let i = 0; i < 2; i++) add(`rboar_gal${i}`, boar({ gallop: true, legs: i, roots: true }));
  for (let i = 0; i < 2; i++) add(`rboar_stun${i}`, boar({ headDy: 3, squint: true, bodyDy: i, roots: true }));
  add("rboar_hurt", boar({ recoil: 2, squint: true, roots: true }));
  add("rboar_dead0", boar({ headDy: 3, bodyDy: 2, squint: true, roots: true }));
  add("rboar_dead1", boar({ side: true }));
  // Nanh Rễ
  for (let i = 0; i < 4; i++) add(`nanh_idle${i}`, nanhRe({ bob: i === 1 || i === 2 ? 1 : 0, sway: [0, 1, 0, -1][i] }));
  for (let i = 0; i < 4; i++) add(`nanh_walk${i}`, nanhRe({ legs: i, bob: i % 2, sway: i % 2 ? -1 : 1 }));
  for (let i = 0; i < 2; i++) add(`nanh_gal${i}`, nanhRe({ gallop: true, legs: i, bob: i, sway: -2 }));
  for (let i = 0; i < 2; i++) add(`nanh_low${i}`, nanhRe({ pose: "low", legs: i * 2, bob: i, sway: -1 }));
  add("nanh_rear0", nanhRe({ pose: "rear", sway: 1 }));
  add("nanh_rear1", nanhRe({ pose: "rear", bob: 1, sway: 2 }));
  add("nanh_slam", nanhRe({ pose: "slam", sway: -2 }));
  add("nanh_toss", nanhRe({ pose: "toss", sway: 2 }));
  add("nanh_skid", nanhRe({ pose: "skid", sway: 4 }));
  for (let i = 0; i < 2; i++) add(`nanh_wind${i}`, nanhRe({ pose: "winded", bob: i, sway: i ? -1 : 0 }));
  add("split_tree", splitTree());
  for (let i = 0; i < 2; i++) add(`nanh_daze${i}`, nanhRe({ pose: "daze", bob: i, sway: i ? -1 : 1 }));
  add("nanh_flinch", nanhRe({ pose: "flinch", sway: -2 }));
  for (let i = 1; i <= 3; i++) add(`nanh_fall${i}`, nanhRe({ collapse: i }));
  add("piglet0", piglet(0)); add("piglet1", piglet(1));
  // hazards, props, environment
  for (let i = 0; i < 3; i++) add(`root${i}`, rootSpike(i));
  for (let i = 0; i < 3; i++) add(`bush${i}`, bush([0, 1, -1][i]));
  for (let i = 0; i < 3; i++) add(`herb${i}`, herb(i));
  for (let i = 0; i < 3; i++) add(`antidote${i}`, antidote(i));
  add("spore0", sporePuff(0)); add("spore1", sporePuff(1));
  add("ma_reGiu", machAnIcon("#7ee08a"));
  add("shrine_off", shrine(false));
  for (let i = 0; i < 3; i++) add(`shrine_on${i}`, shrine(true, i));
  add("sign", sign());
  add("ground", groundTile());
  add("dirt", dirtTile());
  add("bg_thanhmoc", thanhMocBackground());
  // FX
  for (let lv = 0; lv < 3; lv++) for (let fr = 0; fr < 3; fr++) add(`slash${lv}_${fr}`, slash(lv, fr));
  for (let i = 0; i < 3; i++) { add(`dust${i}`, dustFrame(i)); add(`spark${i}`, sparkFrame(i)); add(`impact${i}`, impactFrame(i)); add(`ring${i}`, ringFrame(i)); add(`tuft${i}`, tuftFrame(i)); }
  add("mote", moteFrame());
  add("leaf0", leafFrame(0)); add("leaf1", leafFrame(1));
  if (!scene.anims.exists("piglet")) scene.anims.create({ key: "piglet", frames: [{ key: "piglet0" }, { key: "piglet1" }], frameRate: 6, repeat: -1 });
}
