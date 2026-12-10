import type Phaser from "phaser";
import source from "./authoring/attendant-talk/attendant-talk-metadata.json" with { type: "json" };

export const attendantTalkId = "study-attendant-talk";

export function talkPose(elapsed: number): number | undefined {
  let remaining = Math.max(0, elapsed);
  for (const frame of source.frames) {
    if (remaining < frame.durationMs) return frame.index;
    remaining -= frame.durationMs;
  }
}

/** Swap the texture of the real stationary NPC, never create a second body. */
export function mountAttendantTalk(
  sprite: Phaser.GameObjects.Sprite,
  animatedTexture: string,
  host: HTMLElement,
  prefersReduced: () => boolean,
) {
  const originalTexture = sprite.texture.key;
  const origin = {
    x: sprite.originX,
    y: sprite.originY,
    scaleX: sprite.scaleX,
    scaleY: sprite.scaleY,
  };
  let elapsed: number | undefined;
  let shown: number | undefined;
  const reportAnchor = () => {
    host.dataset.attendantTalkAnchor = `${sprite.x.toFixed(3)},${sprite.y.toFixed(3)},${sprite.depth.toFixed(3)}`;
  };
  reportAnchor();

  function restore() {
    elapsed = undefined;
    if (shown !== undefined && sprite.scene)
      sprite
        .setTexture(originalTexture)
        .setOrigin(origin.x, origin.y)
        .setScale(origin.scaleX, origin.scaleY);
    shown = undefined;
    delete host.dataset.attendantTalkFrame;
  }

  function paint(frame: number) {
    if (frame === shown) return;
    if (shown === undefined) sprite.setTexture(animatedTexture, frame);
    else sprite.setFrame(frame);
    sprite.setOrigin(origin.x, origin.y).setScale(origin.scaleX, origin.scaleY);
    shown = frame;
    reportAnchor();
    host.dataset.attendantTalkFrame = String(frame);
  }

  return {
    cue() {
      if (prefersReduced()) return;
      elapsed = 0;
      paint(0);
    },
    update(delta: number) {
      if (elapsed === undefined) return;
      if (prefersReduced()) {
        restore();
        return;
      }
      const frame = talkPose(elapsed);
      if (frame === undefined) {
        restore();
        return;
      }
      paint(frame);
      elapsed += Math.max(0, Math.min(delta, 65));
    },
    close: restore,
    dispose() {
      restore();
      delete host.dataset.attendantTalkAnchor;
    },
  };
}
