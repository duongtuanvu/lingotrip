import type { World, Point, Entity } from "../../../../packages/core/world.ts";
import type { ActorStyle } from "../avatar/actor.js";
export type Stage3D = {
  paint(state: {
    gesture?: number;
    female?: boolean;
    point: Point;
    seat?: string;
    jump: number;
    eat: boolean;
    lit: boolean;
    extra: Entity[];
    quiet: boolean;
    quest?: string;
    goal?: Point;
    zoom: number;
    weather?: string;
    light?: string;
    hidden: string[];
  }): void;
  direction(x: number, y: number): Point;
  dispose(): void;
};
export function openWorld(
  canvas: HTMLCanvasElement,
  world: World,
  style: Partial<ActorStyle> & { female: boolean },
  controls: {
    composite: boolean;
    stopped(): boolean;
    paused(): boolean;
    select(id: string): void;
    walk(to: Point): void;
  },
): Promise<Stage3D | undefined>;
