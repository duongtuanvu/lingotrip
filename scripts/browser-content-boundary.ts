/** Vite/Rollup module IDs, not substrings in valid published dialogue. */
export function assertBrowserContentModules(ids: Iterable<string>) {
  for (const id of ids) {
    const path = id.split("?")[0].replaceAll("\\", "/");
    if (
      path.includes("/content/learning/") ||
      path.endsWith("/content/language/legacy-scene-notes.json") ||
      path.endsWith("/packages/core/vocabulary.ts")
    )
      throw new Error(
        "Raw language source may not ship in the browser: " + path,
      );
  }
}
