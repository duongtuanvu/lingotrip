import {
  canStand,
  distance,
  radius,
  type Entity,
  type Point,
  type World,
} from "./world.ts";

export type RuntimeEntity = {
  id: string;
  kind: "npc" | "object";
  x: number;
  y: number;
  asset: string;
  label: string;
  visible: boolean;
  solid: boolean;
  interactive: boolean;
  emotion?: "calm" | "happy" | "surprised" | "concerned";
  speech?: string;
};

export type RuntimeEntitySnapshot = {
  version: 1;
  experience: string;
  world: string;
  entities: RuntimeEntity[];
};

type Update = Partial<Omit<RuntimeEntity, "id" | "kind">>;
type EntityView = Pick<World, "width" | "height" | "entities" | "navigation">;
const limit = 64;
const idPattern = /^dyn:[a-z0-9][a-z0-9-]{0,47}$/;
const emotions = ["calm", "happy", "surprised", "concerned"];
const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const safeText = (value: unknown, max: number): value is string =>
  typeof value === "string" &&
  value === value.trim() &&
  value.length > 0 &&
  value.length <= max &&
  ![...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });

const worldEntity = (entity: RuntimeEntity): Entity => ({
  id: entity.id,
  kind: entity.kind,
  x: entity.x,
  y: entity.y,
  label: entity.label,
  look: entity.asset,
});

/** One map overlay. It owns no Phaser objects, clocks, listeners, or player progress. */
export class RuntimeEntities {
  private rows = new Map<string, RuntimeEntity>();
  private readonly assets: ReadonlySet<string>;
  private readonly protectedPoints: readonly Point[];
  private readonly base: EntityView;
  private readonly worldId: string;
  private readonly experience: string;

  constructor(experience: string, world: World, assetIds: readonly string[]) {
    this.experience = experience;
    this.worldId = world.id;
    this.base = {
      width: world.width,
      height: world.height,
      entities: world.entities.map((item) => ({ ...item })),
      navigation: world.navigation,
    };
    this.protectedPoints = [
      { ...world.spawn },
      ...world.entities
        .filter((item) => item.kind === "portal")
        .map(({ x, y }) => ({ x, y })),
    ];
    this.assets = new Set(assetIds);
  }

  private read(value: unknown): RuntimeEntity | undefined {
    const o = record(value);
    if (!o) return;
    const {
      id,
      kind,
      x,
      y,
      asset,
      label,
      visible,
      solid,
      interactive,
      emotion,
      speech,
    } = o;
    if (
      typeof id !== "string" ||
      !idPattern.test(id) ||
      (kind !== "npc" && kind !== "object") ||
      typeof x !== "number" ||
      typeof y !== "number" ||
      typeof asset !== "string" ||
      !this.assets.has(asset) ||
      !safeText(label, 100) ||
      typeof visible !== "boolean" ||
      typeof solid !== "boolean" ||
      typeof interactive !== "boolean" ||
      (emotion !== undefined &&
        (typeof emotion !== "string" || !emotions.includes(emotion))) ||
      (speech !== undefined && !safeText(speech, 200))
    )
      return;

    if (!canStand(this.base, { x, y })) return;
    if (
      visible &&
      solid &&
      this.protectedPoints.some(
        (p) => distance(p, { x, y }) < radius(kind) + 0.6,
      )
    )
      return;

    return {
      id,
      kind,
      x,
      y,
      asset,
      label,
      visible,
      solid,
      interactive,
      ...(emotion === undefined
        ? {}
        : { emotion: emotion as RuntimeEntity["emotion"] }),
      ...(speech === undefined ? {} : { speech }),
    };
  }

  private overlaps(
    row: RuntimeEntity,
    rows: ReadonlyMap<string, RuntimeEntity>,
  ) {
    if (!row.visible || !row.solid) return false;
    for (const item of rows.values())
      if (
        item.id !== row.id &&
        item.visible &&
        item.solid &&
        distance(item, row) < radius(item.kind) + radius(row.kind)
      )
        return true;
    return false;
  }

  spawn(value: RuntimeEntity): boolean {
    const row = this.read(value);
    if (
      !row ||
      this.rows.has(row.id) ||
      this.rows.size >= limit ||
      this.overlaps(row, this.rows)
    )
      return false;
    this.rows.set(row.id, row);
    return true;
  }

  move(id: string, point: Point): boolean {
    return this.update(id, { x: point.x, y: point.y });
  }

  update(id: string, changes: Update): boolean {
    const old = this.rows.get(id);
    if (!old) return false;
    // Runtime input cannot overwrite the identity, even when it came from JS.
    const row = this.read({ ...old, ...changes, id: old.id, kind: old.kind });
    if (!row || this.overlaps(row, this.rows)) return false;
    this.rows.set(id, row);
    return true;
  }

  despawn(id: string): boolean {
    return this.rows.delete(id);
  }

  get(id: string): RuntimeEntity | undefined {
    const row = this.rows.get(id);
    return row && { ...row };
  }

  visible(): RuntimeEntity[] {
    return [...this.rows.values()]
      .filter((item) => item.visible)
      .map((item) => ({ ...item }));
  }

  interactionTargets(): Entity[] {
    return this.visible()
      .filter((item) => item.interactive)
      .map(worldEntity);
  }

  collisionSurface(): EntityView {
    return {
      width: this.base.width,
      height: this.base.height,
      navigation: this.base.navigation,
      entities: [
        ...this.base.entities.map((item) => ({ ...item })),
        ...this.visible()
          .filter((item) => item.solid)
          .map(worldEntity),
      ],
    };
  }

  snapshot(): RuntimeEntitySnapshot {
    return {
      version: 1,
      experience: this.experience,
      world: this.worldId,
      entities: [...this.rows.values()]
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((item) => ({ ...item })),
    };
  }

  /** Validate everything before replacing the active overlay. */
  restore(value: unknown): boolean {
    const data = record(value);
    if (
      !data ||
      data.version !== 1 ||
      data.experience !== this.experience ||
      data.world !== this.worldId ||
      !Array.isArray(data.entities) ||
      data.entities.length > limit
    )
      return false;
    const after = new Map<string, RuntimeEntity>();
    for (const raw of data.entities) {
      const row = this.read(raw);
      if (!row || after.has(row.id) || this.overlaps(row, after)) return false;
      after.set(row.id, row);
    }
    this.rows = after;
    return true;
  }
}
