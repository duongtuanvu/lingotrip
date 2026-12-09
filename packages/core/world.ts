export type Point = { x: number; y: number };
export type Kind =
  | "npc"
  | "object"
  | "portal"
  | "tree"
  | "building"
  | "pond"
  | "fence"
  | "lamp";
export type Entity = Point & {
  id: string;
  kind: Kind;
  label?: string;
  message?: string;
  target?: string;
  look?: string;
  role?: string;
};
export type NavigationRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
export type NavigationGeometry = {
  walkable: readonly NavigationRect[];
  footprints: Readonly<Record<string, NavigationRect>>;
  approaches: Readonly<Record<string, Point>>;
};
export type World = {
  id: string;
  title: string;
  subtitle: string;
  theme?: string;
  source?: string;
  width: number;
  height: number;
  tiles: number[];
  spawn: Point;
  entities: Entity[];
  navigation?: NavigationGeometry;
};
const kinds: readonly string[] = [
  "npc",
  "object",
  "portal",
  "tree",
  "building",
  "pond",
  "fence",
  "lamp",
];
const identifier = /^[a-z][a-z0-9-]{0,35}$/;
const object = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new Error("Invalid Tiled object");
  return v as Record<string, unknown>;
};
const list = (v: unknown): unknown[] => {
  if (!Array.isArray(v)) throw new Error("Invalid Tiled list");
  return v;
};
const info = (v: unknown) =>
  Object.fromEntries(
    list(v ?? []).map((item) => {
      const p = object(item);
      return [typeof p.name === "string" ? p.name : "", p.value];
    }),
  );
const label = (v: unknown, max = 100) => {
  if (typeof v !== "string" || !v.trim() || v.length > max)
    throw new Error("Invalid world label");
  return v;
};
const bounded = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new Error("Invalid coordinate");
  return v;
};
const idOf = (v: unknown) => {
  if (typeof v !== "string" || !identifier.test(v))
    throw new Error("Invalid world identifier");
  return v;
};
const linkedSource = (v: unknown) => {
  if (typeof v !== "string" || v.length > 300)
    throw new Error("Invalid source URL");
  const url = new URL(v);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("Invalid source URL");
  return url.href;
};
export const radius = (kind: Kind) =>
  ({
    npc: 0.36,
    object: 0.28,
    portal: 0,
    tree: 0.45,
    building: 1.22,
    pond: 0.88,
    fence: 0.43,
    lamp: 0.23,
  })[kind];
export function loadWorld(input: unknown): World {
  const m = object(input),
    meta = info(m.properties);
  if (
    m.orientation !== "isometric" ||
    m.tilewidth !== 64 ||
    m.tileheight !== 32 ||
    m.infinite !== false
  )
    throw new Error("Only finite 64×32 isometric Tiled maps are supported");
  const width = bounded(m.width, 5, 44),
    height = bounded(m.height, 5, 44);
  if (!Number.isInteger(width) || !Number.isInteger(height))
    throw new Error("Invalid grid dimensions");
  const layers = list(m.layers).map(object),
    ground = layers.find((l) => l.name === "Ground" && l.type === "tilelayer"),
    items = layers.find(
      (l) => l.name === "Objects" && l.type === "objectgroup",
    );
  const tiles = list(ground?.data).map((v) => {
    if (v !== 1 && v !== 2) throw new Error("Unknown tile");
    return v;
  });
  if (tiles.length !== width * height) throw new Error("Invalid grid length");
  const seen = new Set<string>();
  let spawn: Point | undefined;
  const entities = list(items?.objects).flatMap((it) => {
    const o = object(it),
      id = idOf(o.name),
      p = info(o.properties),
      x = bounded(o.x, 0, width * 32) / 32,
      y = bounded(o.y, 0, height * 32) / 32;
    if (seen.has(id)) throw new Error("Duplicate map object");
    seen.add(id);
    if (o.type === "spawn") {
      if (spawn) throw new Error("Duplicate spawn");
      spawn = { x, y };
      return [];
    }
    if (typeof o.type !== "string" || !kinds.includes(o.type))
      throw new Error("Unknown object kind");
    const kind = o.type as Kind;
    return [
      {
        id,
        kind,
        x,
        y,
        ...(["npc", "object", "portal"].includes(kind)
          ? { label: label(p.label) }
          : {}),
        ...(kind === "object" && p.message !== undefined
          ? { message: label(p.message, 240) }
          : {}),
        ...(p.look === undefined ? {} : { look: idOf(p.look) }),
        ...(p.role === undefined ? {} : { role: label(p.role) }),
        ...(kind === "portal" ? { target: idOf(p.target) } : {}),
      },
    ];
  });
  if (!spawn || !canStand({ width, height, entities }, spawn))
    throw new Error("Spawn is blocked");
  return {
    id: idOf(meta.id),
    title: label(meta.title),
    subtitle: label(meta.subtitle),
    ...(meta.theme === undefined ? {} : { theme: idOf(meta.theme) }),
    ...(meta.source === undefined ? {} : { source: linkedSource(meta.source) }),
    width,
    height,
    tiles,
    spawn,
    entities,
  };
}
export function validateWorlds(maps: World[]) {
  const ids = new Set(maps.map((m) => m.id));
  if (ids.size !== maps.length) throw new Error("Duplicate world");
  for (const m of maps)
    for (const e of m.entities)
      if (e.target && !ids.has(e.target))
        throw new Error("Unknown portal target");
}
export const project = ({ x, y }: Point): Point => ({
  x: (x - y) * 32,
  y: (x + y) * 16,
});
export const unproject = ({ x, y }: Point): Point => ({
  x: y / 32 + x / 64,
  y: y / 32 - x / 64,
});
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
type Surface = Pick<World, "width" | "height" | "entities" | "navigation">;
const playerRadius = 0.25;
function inside(rect: NavigationRect, p: Point, margin = 0) {
  return (
    p.x >= rect.left - margin &&
    p.y >= rect.top - margin &&
    p.x <= rect.right + margin &&
    p.y <= rect.bottom + margin
  );
}
export function canStand(w: Surface, p: Point) {
  return (
    p.x >= playerRadius &&
    p.y >= playerRadius &&
    p.x <= w.width - playerRadius &&
    p.y <= w.height - playerRadius &&
    (!w.navigation || w.navigation.walkable.some((rect) => inside(rect, p))) &&
    w.entities.every((e) => {
      const footprint = w.navigation?.footprints[e.id];
      return footprint
        ? !inside(footprint, p, playerRadius)
        : !radius(e.kind) || distance(e, p) >= radius(e.kind) + playerRadius;
    })
  );
}
export function move(w: Surface, from: Point, delta: Point): Point {
  const length = Math.hypot(delta.x, delta.y);
  if (!Number.isFinite(length) || length > 64) return from;
  const pieces = Math.max(1, Math.ceil(length / 0.16));
  let p = { ...from };
  for (let i = 0; i < pieces; i++) {
    const x = { x: p.x + delta.x / pieces, y: p.y };
    if (canStand(w, x)) p = x;
    const y = { x: p.x, y: p.y + delta.y / pieces };
    if (canStand(w, y)) p = y;
  }
  return p;
}
export function route(w: World, from: Point, to: Point, range = 0.15): Point[] {
  const n = w.width * 2,
    m = w.height * 2,
    key = (i: number, j: number) => i + j * n,
    grid = (k: number) => ({
      x: ((k % n) + 0.5) / 2,
      y: (Math.floor(k / n) + 0.5) / 2,
    });
  const start = key(
    Math.min(n - 1, Math.max(0, Math.floor(from.x * 2))),
    Math.min(m - 1, Math.max(0, Math.floor(from.y * 2))),
  );
  const todo = [start],
    parent = new Map<number, number>([[start, -1]]);
  let closest = start;
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i],
      a = grid(p);
    if (distance(a, to) < distance(grid(closest), to)) closest = p;
    if (distance(a, to) <= range && canStand(w, a)) {
      closest = p;
      break;
    }
    for (const [x, y] of [
      [(p % n) + 1, Math.floor(p / n)],
      [(p % n) - 1, Math.floor(p / n)],
      [p % n, Math.floor(p / n) + 1],
      [p % n, Math.floor(p / n) - 1],
    ]) {
      const k = key(x, y),
        b = grid(k);
      if (
        x < 0 ||
        y < 0 ||
        x >= n ||
        y >= m ||
        parent.has(k) ||
        !canStand(w, b) ||
        !canStand(w, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      )
        continue;
      parent.set(k, p);
      todo.push(k);
    }
  }
  const path: Point[] = [];
  for (let k = closest; k !== start; k = parent.get(k) ?? start)
    path.unshift(grid(k));
  const end = path.at(-1) ?? from;
  if (
    range < 0.3 &&
    canStand(w, to) &&
    distance(end, to) < 0.75 &&
    canStand(w, { x: (end.x + to.x) / 2, y: (end.y + to.y) / 2 })
  )
    path.push(to);
  return path;
}

/**
 * Route to interaction range. The search starts at a grid cell center;
 * that center can be in range even when the player's real position is not.
 * In that case try a route toward the target rather than treating an empty
 * grid path as a blocked interaction.
 */
export function interactionRoute(
  w: World,
  from: Point,
  target: Point,
): Point[] {
  const nearby = route(w, from, target, 1.02);
  if (nearby.length || distance(from, target) <= 1.12) return nearby;
  const closer = route(w, from, target, 0.16);
  const stop = closer.at(-1);
  return stop && distance(stop, target) <= 1.12 ? closer : [];
}
