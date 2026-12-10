import type Phaser from "phaser";
import type { Entity, Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";

export const lifeBadmintonCourt = {
  world: "beihai",
  npc: "life-beihai-badminton-partner",
  partner: { x: 3.55, y: 9.82 },
  npcApproach: { x: 3.55, y: 10.55 },
  net: "life-beihai-badminton-net",
  netCenter: { x: 5.05, y: 9.9 },
  receive: {
    left: { x: 6.8, y: 10.42 },
    right: { x: 6.8, y: 9.38 },
  },
} as const;

const edges = { left: 3.1, right: 7.25, top: 9.16, bottom: 10.64 };
const netSpan = { left: 5, right: 5.1, top: 9.25, bottom: 10.55 };
const layouts = new WeakMap<World, World>();

/** Apply only to the authored layered Life preview, after beihaiPark(). */
export function beihaiBadmintonCourt(world: World): World {
  if (world.id !== lifeBadmintonCourt.world || !world.navigation) return world;
  if (world.entities.some((entity) => entity.id === lifeBadmintonCourt.net))
    return world;
  const existing = layouts.get(world);
  if (existing) return existing;
  const partner: Entity = {
    id: lifeBadmintonCourt.npc,
    kind: "npc",
    ...lifeBadmintonCourt.partner,
    label: "Lâm Ninh",
    role: "Bạn tập cầu lông ở Bắc Hải",
  };
  const net: Entity = {
    id: lifeBadmintonCourt.net,
    kind: "building",
    ...lifeBadmintonCourt.netCenter,
  };
  const layout: World = {
    ...world,
    entities: [...world.entities, partner, net],
    navigation: {
      ...world.navigation,
      footprints: { ...world.navigation.footprints, [net.id]: netSpan },
      approaches: {
        ...world.navigation.approaches,
        [partner.id]: lifeBadmintonCourt.npcApproach,
      },
    },
  };
  layouts.set(world, layout);
  return layout;
}

function segment(
  art: Phaser.GameObjects.Graphics,
  a: Point,
  b: Point,
  color: number,
  width: number,
  alpha = 1,
) {
  art.lineStyle(width, color, alpha);
  art.lineBetween(a.x, a.y, b.x, b.y);
}
const fixed = (x: number, y: number) => layerProject({ x, y });
function rectangle(bounds: typeof edges, inset = 0): Point[] {
  const { left, right, top, bottom } = bounds;
  return [
    fixed(left + inset, top + inset),
    fixed(right - inset, top + inset),
    fixed(right - inset, bottom - inset),
    fixed(left + inset, bottom - inset),
  ];
}
function racket(art: Phaser.GameObjects.Graphics, at: Point, color: number) {
  const p = layerProject(at);
  art.fillStyle(0x283d39, 0.22).fillEllipse(p.x, p.y + 1.5, 13, 5);
  art.fillStyle(0xe9e8d9, 0.95).fillEllipse(p.x + 1, p.y - 2, 8, 4.2);
  art.lineStyle(1, color).strokeEllipse(p.x + 1, p.y - 2, 8, 4.2);
  segment(
    art,
    { x: p.x - 2.2, y: p.y - 0.9 },
    { x: p.x - 7, y: p.y + 1.2 },
    color,
    1.5,
  );
}

export function paintBeihaiBadmintonCourt(scene: Phaser.Scene, world: World) {
  if (!world.entities.some(({ id }) => id === lifeBadmintonCourt.net)) return;
  const floor = scene.add.graphics().setDepth(-20);
  // A cushioned practice lane painted onto the existing paving. Leave the
  // routes outside both ends visibly open rather than drawing a new fence.
  floor.fillStyle(0x526b5e, 0.4).fillPoints(rectangle(edges, -0.07), true);
  floor.fillStyle(0x4d8c7b).fillPoints(rectangle(edges), true);
  floor
    .fillStyle(0x548f81)
    .fillPoints(
      rectangle({ ...edges, left: lifeBadmintonCourt.netCenter.x }),
      true,
    );
  floor
    .lineStyle(1.4, 0xf9f1cb, 0.95)
    .strokePoints(rectangle(edges, 0.085), true);
  for (const x of [4.27, 5.83])
    segment(
      floor,
      fixed(x, edges.top + 0.09),
      fixed(x, edges.bottom - 0.09),
      0xf9f1cb,
      1.05,
      0.9,
    );
  segment(
    floor,
    fixed(edges.left + 0.085, lifeBadmintonCourt.netCenter.y),
    fixed(edges.right - 0.085, lifeBadmintonCourt.netCenter.y),
    0xf9f1cb,
    1.05,
    0.9,
  );
  for (const position of Object.values(lifeBadmintonCourt.receive)) {
    const p = layerProject(position);
    floor.lineStyle(1.1, 0xf9f1cb, 0.75).strokeEllipse(p.x, p.y, 14, 7);
  }
  racket(floor, { x: 3.34, y: 9.43 }, 0xdda162);
  racket(floor, { x: 7.06, y: 10.14 }, 0x346b91);

  const top = fixed(lifeBadmintonCourt.netCenter.x, netSpan.top);
  const bottom = fixed(lifeBadmintonCourt.netCenter.x, netSpan.bottom);
  segment(floor, top, bottom, 0x283f36, 4, 0.27);
  floor.fillStyle(0x283f36, 0.28).fillEllipse(top.x, top.y + 1, 9, 5);
  floor.fillStyle(0x283f36, 0.28).fillEllipse(bottom.x, bottom.y + 1, 9, 5);
  const stick = (p: Point, h: number): Point => ({ x: p.x, y: p.y - h });
  const lift = 27;
  const skirt = 8;
  const mesh = scene.add.graphics().setDepth(top.y + 0.1);
  mesh
    .fillStyle(0x234a48, 0.28)
    .fillPoints(
      [
        stick(top, lift),
        stick(bottom, lift),
        stick(bottom, skirt),
        stick(top, skirt),
      ],
      true,
    );
  for (let i = 0; i <= 9; i++) {
    const up = i / 9;
    const p = {
      x: top.x + (bottom.x - top.x) * up,
      y: top.y + (bottom.y - top.y) * up,
    };
    segment(mesh, stick(p, lift), stick(p, skirt), 0xd4e6cf, 0.64, 0.68);
  }
  for (const h of [8, 12, 16, 20, 24])
    segment(mesh, stick(top, h), stick(bottom, h), 0xd4e6cf, 0.64, 0.68);
  segment(mesh, stick(top, lift), stick(bottom, lift), 0xf9f1cb, 2.6);
  for (const at of [top, bottom]) {
    const post = scene.add.graphics().setDepth(at.y + 0.2);
    segment(post, at, stick(at, lift + 2), 0x334c53, 3);
    segment(post, stick(at, lift - 2), stick(at, lift + 2), 0xefbd75, 2);
  }
}

export function paintBeihaiBadmintonTarget(
  scene: Phaser.Scene,
  side: keyof typeof lifeBadmintonCourt.receive,
) {
  const p = layerProject(lifeBadmintonCourt.receive[side]);
  return scene.add
    .graphics()
    .setDepth(-19)
    .fillStyle(0xf9bf64, 0.32)
    .fillEllipse(p.x, p.y, 23, 12)
    .lineStyle(2, 0xffdc92, 1)
    .strokeEllipse(p.x, p.y, 23, 12)
    .fillStyle(0xffead2)
    .fillCircle(p.x, p.y, 2.2);
}
