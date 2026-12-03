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
 * An art trial is on (`?art=…` or a review scene, `?arttrial=…`; src/core/artTrial.ts). Trial runs keep their own save
 * (src/core/save.ts) and never migrate the player's legacy data, so reviewing candidate art cannot change a real save.
 */
export function isArtTrial(): boolean {
  if (typeof location === "undefined") return false;
  const q = new URLSearchParams(location.search);
  return q.has("art") || q.has("arttrial");
}
