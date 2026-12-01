/**
 * The class kits' things in the world (Phase 4): Cơ Sư's crossbow bolts and clamp traps. Ngự Linh's spirits act at
 * once (src/scenes/Stage.ts) and leave nothing behind. Tuning: `CO` in src/tuning.ts; Combat Bible §3.
 */
import Phaser from "phaser";
import { CO } from "./tuning";
import type { PlayerHit } from "./combat";

let nextBoltId = 5_000_000;

/** A bolt in flight. It hits the first body it meets (a Nỏ Ba bolt pierces, hitting each body once) and is gone at range. */
export class Bolt {
  readonly img: Phaser.GameObjects.Image;
  done = false;
  private travelled = 0;
  private readonly struck = new Set<object>();
  readonly hit: PlayerHit;
  constructor(scene: Phaser.Scene, public x: number, readonly y: number, readonly dir: 1 | -1, readonly pierce: boolean) {
    this.img = scene.add.image(x, y, pierce ? "boltNoBa" : "bolt").setDepth(11).setFlipX(dir < 0);
    const d = pierce ? CO.noBa : CO.bolt;
    this.hit = { id: nextBoltId++, rect: new Phaser.Geom.Rectangle(), damage: d.damage, guardBreak: false, poise: d.poise, direction: dir, push: d.push };
  }
  tick(dt: number): void {
    if (this.done) return;
    const step = CO.bolt.speed * dt / 1000;
    this.x += this.dir * step; this.travelled += step;
    this.img.setX(this.x);
    // the bolt flies at his shoulder, but its reach covers down to the knees: low beasts (boars, pods) are not shot over
    this.hit.rect.setTo(this.x - 6, this.y - 4, 12, 22);
    if (this.travelled > CO.bolt.range) this.end();
  }
  /** May it strike this body? (each body once; a plain bolt only one body) */
  canStrike(t: object): boolean { return !this.done && !this.struck.has(t); }
  struckBody(t: object): void { this.struck.add(t); if (!this.pierce) this.end(); }
  end(): void { if (!this.done) { this.done = true; this.img.destroy(); } }
}

/** A clamp trap on the ground: set, then primed after `CO.primeMs`; sprung once, then it is taken up. */
export class Trap {
  readonly img: Phaser.GameObjects.Image;
  sprungAt: number | null = null;
  readonly rect: Phaser.Geom.Rectangle;
  constructor(private readonly scene: Phaser.Scene, readonly x: number, groundY: number, readonly setAt: number) {
    this.img = scene.add.image(x, groundY + 1, "trap_open").setOrigin(0.5, 1).setDepth(8);
    this.rect = new Phaser.Geom.Rectangle(x - 10, groundY - 14, 20, 14);
  }
  armed(now: number): boolean { return this.sprungAt === null && now - this.setAt >= CO.primeMs; }
  tick(now: number): void { if (this.sprungAt === null) this.img.setTexture(this.armed(now) ? "trap_armed" : "trap_open"); }
  spring(now: number): void {
    this.sprungAt = now; this.img.setTexture("trap_shut");
    this.scene.tweens.add({ targets: this.img, alpha: 0, delay: 900, duration: 300, onComplete: () => this.img.destroy() });
  }
  /** Taken up (a third trap replaces the oldest; a respawn clears them). */
  remove(): void { this.sprungAt ??= -1; this.img.destroy(); }
  get gone(): boolean { return this.sprungAt !== null; }
}
