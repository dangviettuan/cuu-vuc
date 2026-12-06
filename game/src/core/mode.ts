/**
 * Quick mode (`?quick=1`): for the playtest tools and quick iteration. Boots straight into the stage with a throwaway
 * save under its own storage key, so it never touches the player's real save.
 */
export function isQuick(): boolean {
  return typeof location !== "undefined" && new URLSearchParams(location.search).get("quick") === "1";
}

/** Quick mode can start at a later stage (`?quick=1&stage=prologue-s7`), so tests reach it without replaying the rest. */
export function quickStage(): string | null {
  return typeof location === "undefined" ? null : new URLSearchParams(location.search).get("stage");
}

/**
 * Art trials (issue #12; src/core/artTrial.ts). The one place the trial flags are read, against a whitelist: an
 * unknown or empty value is no trial at all (no trial art, no review scene, the player's own save).
 * - `?art=trial` (Batch A) or `?art=reset-c` (Reset C), in the game;
 * - `?arttrial=1` (Batch A) or `?arttrial=reset-c` (Reset C), the review scene.
 * A review value wins over a game value.
 */
export type TrialSet = "batch-a" | "reset-c";
const GAME_FLAG: Record<string, TrialSet> = { trial: "batch-a", "reset-c": "reset-c" };
const REVIEW_FLAG: Record<string, TrialSet> = { "1": "batch-a", "reset-c": "reset-c" };
const params = () => (typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search));

export function artTrialSet(): TrialSet | null {
  const q = params(), rev = q.get("arttrial"), art = q.get("art");
  if (rev && Object.hasOwn(REVIEW_FLAG, rev)) return REVIEW_FLAG[rev];
  if (art && Object.hasOwn(GAME_FLAG, art)) return GAME_FLAG[art];
  return null;
}
/** The review scene: a recognised `?arttrial=` value. */
export function isArtTrialScene(): boolean {
  const rev = params().get("arttrial");
  return !!rev && Object.hasOwn(REVIEW_FLAG, rev);
}
/**
 * A recognised art trial is on. Trial runs keep their own save (src/core/save.ts) and never migrate the player's
 * legacy data, so reviewing candidate art cannot change a real save.
 */
export function isArtTrial(): boolean { return artTrialSet() !== null; }
/**
 * The E1 approach plate (`&approach=e1a`, W1-4b; src/core/artTrial.ts `approachOn()`): the one whitelisted value. It
 * counts only together with `?art=reset-c&arena=e1`; any other value, or the flag without both, is no approach trial.
 */
const APPROACH_FLAG = ["e1a"] as const;
export type ApproachFlag = (typeof APPROACH_FLAG)[number];
export function approachFlag(): ApproachFlag | null {
  const a = params().get("approach");
  return a !== null && (APPROACH_FLAG as readonly string[]).includes(a) ? (a as ApproachFlag) : null;
}
