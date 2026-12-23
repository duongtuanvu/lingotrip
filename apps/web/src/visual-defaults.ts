type Search = string | URLSearchParams;
const params = (search: Search) =>
  typeof search === "string" ? new URLSearchParams(search) : search;

/** Old Cartoon links still work; a plain URL selects the approved art. */
export function useCartoonArt(search: Search): boolean {
  const style = params(search).get("visual-style");
  return style === null || style === "cartoon";
}

/** Explicit fallback remains available, without changing a player's save. */
export function useMapActions(search: Search): boolean {
  const flags = params(search);
  const choice = flags.get("map-actions");
  return useCartoonArt(flags) && (choice === null || choice === "preview");
}

/** Old bookmarks for the painted market floor are map-specific, not a global renderer preference. */
export function useClassicWorld(world: string, search: Search): boolean {
  const query = params(search);
  const explicit = query.get("view");
  if (explicit !== null) return explicit === "classic";
  return (
    world === "market" &&
    query.get("layered") === "market" &&
    query.get("marketLayout") === "polish" &&
    query.get("market") !== "legacy"
  );
}
