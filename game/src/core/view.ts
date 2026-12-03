import Phaser from "phaser";

/**
 * Render resolution. The game is laid out at 480×270 (VIEW, ADR-0009), but the canvas is drawn at VIEW × zoom device
 * pixels and every camera zooms by `zoom` (main.ts picks it from the window). Art keeps its pixel grid (each art pixel
 * is zoom × zoom device pixels, nearest-neighbour) while text is rasterised at full resolution (`trackText`), so the
 * pixel font is sharp instead of a 480×270 raster blown up 3–4×.
 *
 * Phaser zooms a camera around its centre and scrolls it in unzoomed pixels. Every camera here instead has origin
 * (0, 0), so the game's coordinates mean what they meant at zoom 1: `scrollX` is the left edge of the view, a
 * scroll-factor-0 object at (x, y) is at view pixel (x, y), parallax is unchanged. The patches below make Phaser's
 * follow, deadzone, bounds, pan, centerOn and shake agree with that origin.
 */
let zoom = 1;

const texts = new Set<Phaser.GameObjects.Text>();

/** Rasterise this text at the render resolution, now and after every zoom change. */
export function trackText(t: Phaser.GameObjects.Text): void {
  rasterise(t);
  texts.add(t);
  t.once(Phaser.GameObjects.Events.DESTROY, () => texts.delete(t));
}

/** A text's shadow is offset in canvas pixels, which the resolution does not scale: one view pixel is `zoom`. */
function rasterise(t: Phaser.GameObjects.Text): void {
  if (t.style.shadowFill && t.style.shadowOffsetX !== zoom) t.style.setShadowOffset(zoom, zoom);
  if (t.style.resolution !== zoom) t.setResolution(zoom);
}

/** The render zoom: device pixels per view pixel. */
export const viewZoom = (): number => zoom;

/** Set the render resolution: cameras pick it up on their next frame (`fit`), text is re-rasterised now. */
export function setViewZoom(z: number): void {
  if (z === zoom) return;
  zoom = z;
  for (const t of texts) rasterise(t);
}

type Cam = Phaser.Cameras.Scene2D.Camera & {
  _bounds: Phaser.Geom.Rectangle;
  _follow: { x: number; y: number } | null;
};

/** The camera's view in world pixels (480×270 when it fills the canvas). */
const viewW = (c: Cam) => c.width / c.zoomX;
const viewH = (c: Cam) => c.height / c.zoomY;

/** Full-canvas size, origin (0, 0) and the current zoom. Cheap when nothing changed, so it runs every frame. */
function fit(c: Cam): void {
  const s = c.scene.sys.scale;
  if (c.width !== s.width || c.height !== s.height) c.setSize(s.width, s.height);
  if (c.originX !== 0 || c.originY !== 0) c.setOrigin(0, 0);
  if (c.zoomX !== zoom || c.zoomY !== zoom) c.setZoom(zoom);
}

/** Centre the view on the follow target at once (Phaser's startFollow and setDeadzone do this for origin 0.5). */
function snap(c: Cam): void {
  const f = c._follow; if (!f) return;
  // A zero deadzone moves the camera exactly as Phaser's no-deadzone follow does, with the origin-0 centre below.
  if (!c.deadzone) c.deadzone = new Phaser.Geom.Rectangle(0, 0, 0, 0);
  const fx = f.x - c.followOffset.x, fy = f.y - c.followOffset.y;
  c.midPoint.set(fx, fy);
  c.scrollX = fx - viewW(c) / 2;
  c.scrollY = fy - viewH(c) / 2;
  if (c.useBounds) { c.scrollX = c.clampX(c.scrollX); c.scrollY = c.clampY(c.scrollY); }
  Phaser.Geom.Rectangle.CenterOn(c.deadzone, fx, fy);
}

let patched = false;

/** Install the origin-(0, 0) camera patches. Call once, before the game is created. */
export function patchCameras(): void {
  if (patched) return;
  patched = true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Fn = (this: Cam, ...a: any[]) => unknown;
  const P = Phaser.Cameras.Scene2D.Camera.prototype as unknown as Record<string, Fn>;
  const { preRender, startFollow, setDeadzone, shake } = P;

  P.clampX = function (this: Cam, x: number) {
    const b = this._bounds;
    return Phaser.Math.Clamp(x, b.x, Math.max(b.x, b.x + b.width - viewW(this)));
  };
  P.clampY = function (this: Cam, y: number) {
    const b = this._bounds;
    return Phaser.Math.Clamp(y, b.y, Math.max(b.y, b.y + b.height - viewH(this)));
  };
  // Pan and centerOn: the scroll that puts (x, y) in the middle of the view.
  P.getScroll = function (this: Cam, x: number, y: number, out?: Phaser.Math.Vector2) {
    const o = out ?? new Phaser.Math.Vector2();
    o.x = x - viewW(this) / 2; o.y = y - viewH(this) / 2;
    if (this.useBounds) { o.x = this.clampX(o.x); o.y = this.clampY(o.y); }
    return o;
  };
  P.centerOnX = function (this: Cam, x: number) {
    this.midPoint.x = x;
    this.scrollX = x - viewW(this) / 2;
    if (this.useBounds) this.scrollX = this.clampX(this.scrollX);
    return this;
  };
  P.centerOnY = function (this: Cam, y: number) {
    this.midPoint.y = y;
    this.scrollY = y - viewH(this) / 2;
    if (this.useBounds) this.scrollY = this.clampY(this.scrollY);
    return this;
  };
  P.startFollow = function (this: Cam, ...a: unknown[]) {
    fit(this); startFollow.apply(this, a); snap(this); return this;
  };
  P.setDeadzone = function (this: Cam, ...a: unknown[]) {
    fit(this); setDeadzone.apply(this, a); snap(this); return this;
  };
  // Shake moves the view by intensity × width × zoom: with the canvas zoom× wider, divide once to keep its size.
  P.shake = function (this: Cam, duration: number, intensity?: number | Phaser.Math.Vector2, ...rest: unknown[]) {
    const k = 1 / this.zoomX, i = intensity ?? 0.05;
    const scaled = typeof i === "number" ? i * k : new Phaser.Math.Vector2(i.x * k, i.y * k);
    return shake.call(this, duration, scaled, ...rest);
  };
  P.preRender = function (this: Cam) {
    fit(this);
    preRender.call(this);
    // Phaser leaves these at the zoom-around-centre values; the deadzone is centred on midPoint next frame.
    const w = viewW(this), h = viewH(this);
    this.midPoint.set(this.scrollX + w / 2, this.scrollY + h / 2);
    this.worldView.setTo(this.scrollX, this.scrollY, w, h);
  };
}
