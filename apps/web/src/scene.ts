import Phaser from "phaser";
import { worldById } from "../../../packages/core/content.ts";
import {
  distance,
  move,
  project,
  route,
  unproject,
  type Entity,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { avatars, type Profile } from "../../../packages/core/profile.ts";

type Hooks = {
  get: () => Profile;
  move: (p: Point) => void;
  visit: (world: string, p: Point) => void;
  open: (entity: Entity) => void;
  ready: () => void;
  blocked: () => void;
  paused: () => boolean;
};
type SceneWithHooks = Phaser.Scene & {
  interact: (id: string) => void;
  joystick: (p: Point) => void;
  nearest: () => Entity | undefined;
};
const view = (x: number, y: number) => project({ x, y });
const themes: Record<string, [string, number, number]> = {
  airport: ["#a7bfc2", 0xb5c9c5, 0xe6dfbf],
  metro: ["#92acb1", 0x99b2ac, 0xc1c8aa],
  street: ["#b4c1aa", 0xa9b990, 0xddc9a5],
  hutong: ["#b8b6ad", 0xa3b28b, 0xd4bca4],
  hotel: ["#b8aa93", 0xb5ad85, 0xdfcaa4],
  food: ["#c0a891", 0xc1a887, 0xe6c9a1],
  market: ["#b8bf9e", 0xb1c58f, 0xe3cd93],
  shop: ["#aec9b5", 0xa8c4af, 0xdedbc0],
  park: ["#a5c4a8", 0xa3c793, 0xe3d2aa],
  palace: ["#c0aaa5", 0xc2ae8c, 0xe1c5a5],
};
const art = [
  "terminal",
  "train",
  "streetfront",
  "siheyuan",
  "redgate",
  "counter",
  "dining",
  "marketstall",
  "shelf",
  "luggage",
  "lake",
  "pagoda",
  "tree",
  "building",
  "pond",
  "fence",
  "lamp",
  "object",
  "portal",
  "npc",
  ...avatars,
];
const actionable = (e: Entity) => !!e.label;
export function createGame(parent: HTMLElement, hooks: Hooks) {
  const joystick = { x: 0, y: 0 };
  let scene!: SceneWithHooks;
  class Trip extends Phaser.Scene {
    private world!: World;
    private player!: Phaser.GameObjects.Image;
    private marker!: Phaser.GameObjects.Graphics;
    private floor!: Phaser.GameObjects.Graphics;
    private point!: Point;
    private path: Point[] = [];
    private target: Entity | undefined;
    private elapsed = 0;
    private travelAt = 0;
    private controls?: Record<string, Phaser.Input.Keyboard.Key>;
    constructor() {
      super("trip");
    }
    preload() {
      for (const k of art) this.load.svg(k, "/art/" + k + ".svg");
    }
    create() {
      // eslint-disable-next-line @typescript-eslint/no-this-alias -- Phaser constructs the scene instance.
      scene = this;
      this.world = worldById.get(hooks.get().world)!;
      this.point = hooks.get().position;
      this.floor = this.add.graphics().setDepth(-20);
      this.drawFloor();
      for (const entity of this.world.entities) {
        const p = project(entity),
          sprite = this.add
            .image(
              p.x,
              p.y,
              entity.look && this.textures.exists(entity.look)
                ? entity.look
                : entity.kind,
            )
            .setOrigin(0.5, 0.91)
            .setDepth(p.y);
        if (entity.kind === "building") sprite.setScale(1.03);
        if (entity.kind === "npc") sprite.setScale(0.91);
        if (
          entity.kind === "pond" &&
          (!entity.look || ["lake", "luggage"].includes(entity.look))
        )
          sprite.setOrigin(0.5, 0.5).setDepth(0);
        if (actionable(entity)) {
          const bob =
            entity.kind === "npc" ? 66 : entity.kind === "portal" ? 83 : 61;
          const mark = this.add
            .circle(p.x, p.y - bob, 5, 0xfce5a0)
            .setStrokeStyle(2, 0x385d52)
            .setDepth(3000);
          mark.setInteractive({ useHandCursor: true });
          mark.on(
            "pointerdown",
            (
              _p: unknown,
              _x: unknown,
              _y: unknown,
              event: Phaser.Types.Input.EventData,
            ) => {
              event.stopPropagation();
              this.interact(entity.id);
            },
          );
          sprite.setInteractive({ useHandCursor: true });
          sprite.on(
            "pointerdown",
            (
              _p: unknown,
              _x: unknown,
              _y: unknown,
              event: Phaser.Types.Input.EventData,
            ) => {
              event.stopPropagation();
              this.interact(entity.id);
            },
          );
        }
      }
      const p = project(this.point);
      this.marker = this.add.graphics().setDepth(1);
      this.player = this.add
        .image(p.x, p.y, hooks.get().avatar)
        .setOrigin(0.5, 0.91)
        .setDepth(p.y);
      const cam = this.cameras.main;
      cam.setBackgroundColor(themes[this.world.theme || ""]?.[0] ?? "#aac6a6");
      this.fit();
      cam.centerOn(p.x, p.y);
      this.scale.on("resize", this.fit, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        this.scale.off("resize", this.fit, this),
      );
      this.input.on(
        "pointerdown",
        (
          pointer: Phaser.Input.Pointer,
          _over: Phaser.GameObjects.GameObject[],
        ) => {
          if (_over.length || hooks.paused()) return;
          const goal = unproject(cam.getWorldPoint(pointer.x, pointer.y));
          const nearby = this.world.entities
            .filter(actionable)
            .find((e) => distance(e, goal) < 0.55);
          if (nearby) {
            this.interact(nearby.id);
            return;
          }
          this.target = undefined;
          this.path = route(this.world, this.point, goal);
          this.marker.clear();
          const end = this.path.at(-1);
          if (end) {
            const t = project(end);
            this.marker
              .lineStyle(2, 0xfff3b7, 0.84)
              .strokeEllipse(t.x, t.y, 25, 13);
          }
        },
      );
      this.controls = this.input.keyboard?.addKeys(
        "W,A,S,D,UP,LEFT,DOWN,RIGHT",
        false,
        false,
      ) as typeof this.controls;
      this.input.keyboard?.on("keydown-E", (event: KeyboardEvent) => {
        if (
          hooks.paused() ||
          event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLButtonElement
        )
          return;
        const e = this.nearest();
        if (e) this.interact(e.id);
      });
      hooks.ready();
    }
    private fit() {
      const width = this.scale.width;
      this.cameras.main.setZoom(Math.max(0.64, Math.min(1.16, width / 660)));
    }
    private shape(points: Point[], color: number) {
      this.floor.fillStyle(color).fillPoints(
        points.map((p) => new Phaser.Geom.Point(p.x, p.y)),
        true,
      );
    }
    private drawFloor() {
      const w = this.world;
      const corners = [
        view(0, 0),
        view(w.width, 0),
        view(w.width, w.height),
        view(0, w.height),
      ];
      for (const [i, d] of [21, 14, 8].entries()) {
        this.floor
          .fillStyle([0x729785, 0x83a88a, 0x9fb892][i], 0.46)
          .fillEllipse(
            22,
            ((w.width + w.height) * 16) / 2 + 28,
            Math.max(w.width, w.height) * 61 + d * 4,
            (w.width + w.height) * 16 * 0.88 + d * 2,
          );
      }
      this.shape(
        [
          corners[3],
          corners[2],
          { ...corners[2], y: corners[2].y + 15 },
          { ...corners[3], y: corners[3].y + 15 },
        ],
        0x729675,
      );
      this.shape(
        [
          corners[2],
          corners[1],
          { ...corners[1], y: corners[1].y + 15 },
          { ...corners[2], y: corners[2].y + 15 },
        ],
        0x5b8874,
      );
      for (let y = 0; y < w.height; y++)
        for (let x = 0; x < w.width; x++) {
          const ground = w.tiles[y * w.width + x],
            q = [
              view(x, y),
              view(x + 1, y),
              view(x + 1, y + 1),
              view(x, y + 1),
            ],
            p = view(x + 0.53, y + 0.54);
          const shade = (x * 19 + y * 23 + x * y) % 5;
          const grass = [0xa6cb91, 0xa2c88b, 0xa8ca91, 0x9dc38a, 0xa6c78b],
            path = [0xe5d6ad, 0xe7d8b0, 0xe0d0a4, 0xe3d5ae, 0xe9dcb7];
          const theme = themes[w.theme || ""];
          const tone = (ground === 1 ? grass : path)[shade];
          const tileColor = theme
            ? Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.IntegerToColor(tone),
                Phaser.Display.Color.IntegerToColor(
                  theme[ground === 1 ? 1 : 2],
                ),
                4,
                3,
              )
            : null;
          this.shape(
            q,
            tileColor
              ? Phaser.Display.Color.GetColor(
                  tileColor.r,
                  tileColor.g,
                  tileColor.b,
                )
              : tone,
          );
          if (ground === 2) {
            this.floor.lineStyle(0.6, 0xa98e69, 0.28).strokePoints(q, true);
          }
          if (ground === 1 && shade < 3) {
            const g = this.floor;
            g.fillStyle(shade === 0 ? 0xc8dca3 : 0x87b483, 0.85);
            g.fillEllipse(p.x + 6, p.y - 3, 4, 2);
            g.fillEllipse(p.x + 11, p.y - 7, 3, 2);
            g.fillEllipse(p.x - 8, p.y + 2, 3, 2);
            if (shade === 0) {
              g.fillStyle(0xf2ded1).fillCircle(p.x + 2, p.y + 4, 2);
              g.fillStyle(0xf3cb83).fillCircle(p.x - 2, p.y + 3, 1.5);
            }
          }
        }
    }
    nearest() {
      return this.world.entities
        .filter(actionable)
        .sort((a, b) => distance(a, this.point) - distance(b, this.point))[0];
    }
    joystick(p: Point) {
      joystick.x = p.x;
      joystick.y = p.y;
    }
    interact(id: string) {
      if (hooks.paused()) return;
      const e = this.world.entities.find((a) => a.id === id && actionable(a));
      if (!e) return;
      this.target = e;
      this.marker.clear();
      if (distance(e, this.point) <= 1.12) {
        this.finish(e);
        return;
      }
      this.path = route(this.world, this.point, e, 1.02);
      if (!this.path.length) {
        this.target = undefined;
        hooks.blocked();
      }
    }
    private finish(e: Entity) {
      this.path = [];
      this.target = undefined;
      this.marker.clear();
      if (e.kind === "portal" && e.target) {
        const next = worldById.get(e.target)!;
        hooks.visit(next.id, { ...next.spawn });
        this.scene.restart();
      } else hooks.open(e);
    }
    update(_time: number, delta: number) {
      const current = hooks.get();
      const cam = this.cameras.main;
      if (this.player.texture.key !== current.avatar)
        this.player.setTexture(current.avatar);
      if (hooks.paused()) {
        joystick.x = joystick.y = 0;
        return;
      }
      const blockedTarget =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement;
      const k = (key: string) =>
        !blockedTarget && !!this.controls?.[key]?.isDown;
      const ax =
        Number(k("RIGHT") || k("D")) - Number(k("LEFT") || k("A")) + joystick.x;
      const ay =
        Number(k("DOWN") || k("S")) - Number(k("UP") || k("W")) + joystick.y;
      const step = Math.min(delta, 40) * 0.0052;
      const past = this.point;
      if (ax || ay) {
        this.target = undefined;
        this.path = [];
        this.marker.clear();
        const d = unproject({ x: ax * 32, y: ay * 23 });
        const l = Math.max(1, Math.hypot(d.x, d.y));
        this.point = move(this.world, this.point, {
          x: (d.x * step) / l,
          y: (d.y * step) / l,
        });
      } else if (this.path.length) {
        const next = this.path[0],
          l = distance(next, this.point);
        if (l <= Math.max(0.007, step)) {
          this.point = move(this.world, this.point, {
            x: next.x - this.point.x,
            y: next.y - this.point.y,
          });
          this.path.shift();
        } else
          this.point = move(this.world, this.point, {
            x: ((next.x - this.point.x) * step) / l,
            y: ((next.y - this.point.y) * step) / l,
          });
        if (distance(past, this.point) < 0.0001 && l > 0.01) this.path.shift();
        if (!this.path.length) {
          this.marker.clear();
          if (this.target) {
            if (distance(this.target, this.point) < 1.28) {
              this.finish(this.target);
              return;
            }
            this.target = undefined;
            hooks.blocked();
          }
        }
      }
      const moving = distance(past, this.point) > 0.0001,
        p = project(this.point);
      if (moving) {
        this.travelAt += delta;
        this.elapsed += delta;
        if (this.elapsed > 120) {
          this.elapsed = 0;
          hooks.move(this.point);
        }
      } else if (this.elapsed) {
        this.elapsed = 0;
        hooks.move(this.point);
      }
      const dx = p.x - this.player.x;
      if (moving && Math.abs(dx) > 0.25) this.player.setFlipX(dx < 0);
      const bob =
        moving && !current.settings.reducedMotion
          ? Math.sin(this.travelAt * 0.022) * 1.7
          : 0;
      this.player.setPosition(p.x, p.y + bob).setDepth(p.y + 0.2);
      this.player.setAngle(
        moving && !current.settings.reducedMotion
          ? Math.sin(this.travelAt * 0.016) * 2.4
          : 0,
      );
      const center = cam.midPoint,
        factor = current.settings.reducedMotion ? 1 : Math.min(1, delta / 76);
      cam.centerOn(
        center.x + (p.x - center.x) * factor,
        center.y + (p.y - center.y) * factor,
      );
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    scene: Trip,
    scale: { mode: Phaser.Scale.RESIZE },
    transparent: false,
    banner: false,
    fps: { target: 60 },
    render: { antialias: true },
  });
  return {
    interact: (id: string) => scene?.interact(id),
    nearest: () => scene?.nearest(),
    joystick: (p: Point) => scene?.joystick(p),
    destroy: () => game.destroy(true),
  };
}
