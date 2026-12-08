/** Authored persistent ownership IDs for actors that are not in static map JSON. */
export const marketHelperOwner = "npc:market:dyn-market-helper" as const;
export const authoredDynamicOwners: ReadonlySet<string> = new Set([
  marketHelperOwner,
]);
