import Phaser from "phaser";
import { canTint } from "./render";
import { settings } from "./core/settings";

/** A damaging area produced by an enemy this frame. */
export interface EnemyHit {
  id: string; // unique per swing; the player is hit at most once per id
  rect: Phaser.Geom.Rectangle;
  damage: number;
  knockback: number; // px/s, signed by direction
  parryable: boolean; // heavy/unblockable attacks must be dodged
  onParried?: () => void;
  /** Ch. I: poison buildup this hit adds if it lands (Thanh Mộc độc thảo, Độc Đằng). */
  poison?: number;
  /** Ch. I: a net or a vine that holds him this long (ms) if it lands (Cương's operatives). */
  snare?: number;
}

/** A damaging area produced by the player this frame. */
export interface PlayerHit {
  id: number;
  rect: Phaser.Geom.Rectangle;
  damage: number;
  guardBreak: boolean;
  /** Poise damage to bosses (AttackDef.poise, else `damage` for guard breaks, else 0). */
  poise: number;
  direction: 1 | -1;
  /** Knockback scale (default 1). A bolt barely pushes, or a stream of them would hold a walking enemy off for good. */
  push?: number;
}

export type HitResult = "hit" | "dodged" | "perfectDodge" | "parried" | "warded" | "blocked" | "ignored";

/** Anything the player can strike. */
export interface Hittable {
  hp: number;
  hurtbox(): Phaser.Geom.Rectangle;
  takeHit(hit: PlayerHit): void;
  isAlive(): boolean;
}

export function overlaps(a: Phaser.Geom.Rectangle, b: Phaser.Geom.Rectangle): boolean {
  return Phaser.Geom.Intersects.RectangleToRectangle(a, b);
}

/**
 * White hit-flash using the v4 tint API (ADR-0008). On Canvas (no tints) the sprite is drawn additively instead.
 * With "reduce flashes" (Settings), a hit darkens the sprite briefly instead of flashing it white, and Canvas skips
 * the additive blend: the hit still reads (sparks, shake, sound), without a bright full-body flash.
 */
export function flash(sprite: Phaser.GameObjects.Sprite, on: boolean, color = 0xffffff): void {
  const reduced = settings().reduceFlashes;
  if (!canTint(sprite)) { sprite.setBlendMode(on && !reduced ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL); return; }
  if (on && reduced) sprite.setTint(0x8a8a8a).setTintMode(Phaser.TintModes.MULTIPLY);
  else if (on) sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
  else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
}
