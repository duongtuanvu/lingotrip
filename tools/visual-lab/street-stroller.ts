import type Phaser from "phaser";
import { project, type Point, type World } from "../../packages/core/world.ts";
import { createPreviewSprite, queuePreviewPack } from "./textures.ts";
import {
  advanceStreetStroll,
  createStreetStroll,
  streetStrollAsset,
  streetStrollDirections,
  streetStrollFrameHeight,
} from "./street-stroll-model.ts";

export function mountStreetStroller(
  scene: Phaser.Scene,
  world: World,
  assets: ReturnType<typeof queuePreviewPack>,
  host: HTMLElement,
) {
  const initial = createStreetStroll(world);
  if (
    !initial ||
    !streetStrollDirections.every((d) => assets.has(streetStrollAsset(d)))
  )
    return;
  let state = initial;
  const [se, nw] = streetStrollDirections.map((d) =>
    createPreviewSprite(
      scene,
      assets,
      streetStrollAsset(d),
      0,
      0,
      streetStrollFrameHeight,
    ),
  );
  if (!se || !nw) {
    se?.sprite.destroy();
    nw?.sprite.destroy();
    return;
  }
  const sprite = { se, nw };
  const holder = scene.add.container(0, 0).add([se.sprite, nw.sprite]);
  const shadow = scene.add.ellipse(0, 0, 30, 11, 0x162019, 0.38).setDepth(-89);
  function draw() {
    const p = project(state.at);
    holder.setPosition(p.x, p.y).setDepth(p.y + 0.012);
    shadow.setPosition(p.x, p.y);
    for (const d of streetStrollDirections)
      sprite[d].sprite.setVisible(d === state.heading);
    sprite[state.heading].sprite.setFrame(state.frame);
    host.dataset.streetPedestrian = `${state.at.x.toFixed(3)},${state.at.y.toFixed(3)}`;
    host.dataset.streetPedestrianFrame = `${state.heading}:${state.frame}`;
  }
  draw();
  return {
    update(player: Point, dt: number, motion: boolean) {
      const next = advanceStreetStroll(state, world, player, dt, motion);
      const dirty =
        next.at !== state.at ||
        next.frame !== state.frame ||
        next.heading !== state.heading;
      state = next;
      if (dirty) draw();
    },
    dispose() {
      delete host.dataset.streetPedestrian;
      delete host.dataset.streetPedestrianFrame;
    },
  };
}
