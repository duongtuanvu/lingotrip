import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { worlds } from "../packages/core/content.ts";
import { avatars } from "../packages/core/profile.ts";
import { chibiArt, getChibi } from "../apps/web/src/chibi-art.ts";
import { chibiFrontDiagonalAtlases } from "../apps/web/src/chibi-diagonal-walk.ts";
import { chibiRearDiagonalAtlases } from "../apps/web/src/chibi-rear-diagonal-walk.ts";
import { chibiSideAtlases } from "../apps/web/src/chibi-side-walk.ts";
import { chibiWalkAtlas } from "../apps/web/src/chibi-walk.ts";
import { convenienceInsideDoor } from "../apps/web/src/convenience-interior.ts";
import {
  hotelAssets,
  hotelDoor,
  hotelTower,
} from "../apps/web/src/hotel-interior.ts";
import { marketDistantRoofs } from "../apps/web/src/layered-market.ts";
import { marketCastAssets } from "../apps/web/src/market-cast.ts";
import {
  marketGreetingAtlas,
  marketNpcWalkAtlas,
  marketPackingAtlas,
} from "../apps/web/src/npc-walk-art.ts";
import {
  restaurantDoor,
  restaurantPropAssets,
} from "../apps/web/src/restaurant-interior.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";
import { atlasTextures, atlasURL } from "../apps/web/src/scene-sprites.ts";
import {
  marketFloorRaster,
  marketTextureNames,
} from "../apps/web/src/world-art-registry.ts";
import { worldSurface } from "../apps/web/src/world-perspective.ts";

const dist = resolve(process.argv[2] ?? "dist");
const publicDir = resolve("apps/web/public");
const ambient = (path: string) => path.startsWith("/audio/ambience/");
const api = (path: string) => path.startsWith("/api/");
const slash = (path: string) => "/" + path.replaceAll("\\", "/");
async function filenames(root: string) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return new Set(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) =>
        slash(resolve(entry.parentPath, entry.name).slice(root.length + 1)),
      ),
  );
}
const sw = await readFile(dist + "/sw.js", "utf8");
const header =
  /^const CACHE="lingotrip-(?:v2-)?[a-f0-9]+", FILES=(\[[^\n]*\]);/u.exec(sw);
assert.ok(header, "Run npm run build to generate the offline worker");
const paths: string[] = JSON.parse(header[1]);
const precache = new Set(paths);
assert.equal(precache.size, paths.length, "duplicate precache URL");

const builtPaths = await filenames(dist);
const publicPaths = await filenames(publicDir);
const caseFolded = new Set<string>();
for (const path of builtPaths) {
  const lower = path.toLowerCase();
  assert.ok(!caseFolded.has(lower), "ambiguous asset case: " + path);
  caseFolded.add(lower);
}
for (const path of paths) {
  assert.ok(
    builtPaths.has(path),
    "precache references a missing file: " + path,
  );
  assert.ok(!ambient(path) && !api(path), "unexpected precache URL: " + path);
}
for (const path of publicPaths) {
  assert.ok(
    builtPaths.has(path),
    "public file missing or case changed: " + path,
  );
  assert.equal(
    precache.has(path),
    !ambient(path),
    "wrong precache policy: " + path,
  );
  assert.ok(
    (await readFile(publicDir + path)).equals(await readFile(dist + path)),
    "stale or different build artifact: " + path,
  );
}
for (const path of builtPaths) {
  assert.equal(
    precache.has(path),
    path !== "/sw.js" && !ambient(path) && !api(path),
    "build file omitted from the precache: " + path,
  );
}

function requireAssets(list: Iterable<string>, scope: string) {
  for (const url of list) {
    assert.ok(
      publicPaths.has(url),
      scope + " missing exact source path " + url,
    );
    assert.ok(precache.has(url), scope + " missing precache URL " + url);
  }
}

// Read the actual generic fallback names from the existing loader (not a second list).
const source = ts.createSourceFile(
  "scene.ts",
  await readFile("apps/web/src/scene.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
);
const art = source.statements
  .flatMap((s) =>
    ts.isVariableStatement(s) ? [...s.declarationList.declarations] : [],
  )
  .find(
    (declaration) =>
      ts.isIdentifier(declaration.name) && declaration.name.text === "art",
  )?.initializer;
if (!art || !ts.isArrayLiteralExpression(art)) {
  throw new Error(
    "Scene fallback inventory moved; update the offline asset check",
  );
}
const generic = art.elements.filter(ts.isStringLiteral).map((e) => e.text);
generic.push(...avatars.filter((key) => !getChibi(key)));
const svgNames = (items: Iterable<string>) =>
  Array.from(items, (name) => "/art/" + name + ".svg");
const urls = (items: Iterable<{ url: string }>) =>
  Array.from(items, (asset) => asset.url);
const common = [
  ...svgNames(generic),
  ...Object.values(chibiArt).flatMap((asset) => [asset.front, asset.back]),
  ...Object.values(atlasTextures).map((atlas) => atlasURL + atlas.file),
];
requireAssets(common, "shared renderer fallbacks");

const legacyFlag = {
  courtyard: "tutorial",
  station: "tutorialStation",
  "pek-arrivals": "airport",
  dongzhimen: "station",
  dongcheng: "dongcheng",
  hutong: "hutong",
  hotel: "hotel",
  restaurant: "restaurant",
  market: "market",
  convenience: "convenience",
  beihai: "beihai",
  palace: "palace",
  "london-tube": "londonTube",
  "london-cafe": "londonCafe",
};
const layeredOnly = {
  "hotel-guest-room": ["hotelRoom", "?hotel=legacy"],
  "dongzhimen-train-vestibule": ["trainRoom", "?station=legacy"],
} as const;
assert.deepEqual(
  [...Object.keys(legacyFlag), ...Object.keys(layeredOnly)].sort(),
  worlds.map((w) => w.id).sort(),
);
for (const { id } of worlds) {
  if (Object.hasOwn(layeredOnly, id)) {
    const [renderer, rollback] = layeredOnly[id as keyof typeof layeredOnly];
    assert.ok(sceneLayout(id, "")[renderer], id + " default layered interior");
    assert.ok(sceneLayout(id, rollback)[renderer], id + " safe legacy return");
    requireAssets([chibiWalkAtlas.url], id);
    continue;
  }
  const flag = legacyFlag[id as keyof typeof legacyFlag];
  assert.ok(
    !sceneLayout(id, "?" + flag + "=legacy").layered,
    id + " legacy path",
  );
  assert.ok(sceneLayout(id, "").layered, id + " default layered path");
  const surface = worldSurface(id);
  assert.ok(surface, id + " missing legacy surface");
  requireAssets([surface.url, chibiWalkAtlas.url], id);
}
const specialist = new Set([
  ...svgNames(marketTextureNames()),
  ...urls(Object.values(marketFloorRaster)),
  ...urls(Object.values(chibiSideAtlases)),
  ...urls(Object.values(chibiFrontDiagonalAtlases)),
  ...urls(Object.values(chibiRearDiagonalAtlases)),
  ...urls(marketCastAssets),
  ...urls(restaurantPropAssets),
  ...urls(hotelAssets),
  ...urls([
    marketDistantRoofs,
    marketGreetingAtlas,
    marketPackingAtlas,
    marketNpcWalkAtlas,
    restaurantDoor,
    hotelDoor,
    hotelTower,
    convenienceInsideDoor,
  ]),
]);
requireAssets(specialist, "layered and optional preview registries");

// Execute only the locally generated worker's fetch admission, with inert mocks.
// No browser, service-worker installation, real cache or fetch is involved.
const handlers = new Map<string, (event: unknown) => void>();
const origin = "https://lingotrip.test";
runInNewContext(sw, {
  URL,
  self: {
    location: { origin },
    addEventListener: (type: string, handler: (event: unknown) => void) =>
      handlers.set(type, handler),
  },
  caches: { open: () => new Promise(() => {}) },
});
const fetchHandler = handlers.get("fetch");
assert.ok(fetchHandler, "fetch handler missing");
function intercepts(path: string, mode = "same-origin") {
  let intercepted = false;
  fetchHandler?.({
    request: { url: origin + path, method: "GET", mode },
    respondWith: () => {
      intercepted = true;
    },
  });
  return intercepted;
}
assert.ok(intercepts("/art/object.svg"));
assert.ok(!intercepts("/api/content"));
assert.ok(!intercepts("/api/content", "navigate"));
const ambientPaths = [...publicPaths].filter(ambient);
assert.ok(ambientPaths.length > 0, "ambient exclusion fixture missing");
for (const path of ambientPaths)
  assert.ok(!intercepts(path), "ambience is on demand: " + path);

console.log(
  `Offline package PASS: ${Object.keys(legacyFlag).length} layered/legacy pairs and ${Object.keys(layeredOnly).length} layered-only interiors, ${new Set(common).size} shared and ${specialist.size} specialist texture URLs, ${publicPaths.size} byte-matching public files, ${precache.size} precache URLs, ${ambientPaths.length} excluded ambience files; API fetch bypass verified in Node.`,
);
