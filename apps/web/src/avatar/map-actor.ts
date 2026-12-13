import type Phaser from "phaser";
import type { Profile } from "../../../../packages/core/profile.ts";
import type { ActorStyle, DrawActor } from "./actor.js";

// The existing image remains the movement / contact anchor. Draw the model
// at its exact world depth, including occasions when a counter obscures it.
export function attachMapActor(
  scene: Phaser.Scene,
  anchor: Phaser.GameObjects.Image,
  read: () => Profile,
  style: ActorStyle = { role: "student" },
) {
  const data = scene.game.canvas.dataset;
  const key = "career-model";
  let draw: DrawActor | undefined,
    active = true;
  let last = "",
    phase = 0,
    angle = 0,
    step = -1;
  const texture = scene.textures.createCanvas(key, 216, 324);
  if (!texture) return;
  const model = scene.add.image(0, 0, key).setVisible(false);
  const restore = () => {
    model.setVisible(false);
    anchor.setAlpha(1);
    delete data.careerModel;
    delete data.careerAction;
    last = "";
  };
  const paint = () => {
    if (!draw) return;
    const { avatar } = read();
    if (avatar !== "traveler-male" && avatar !== "traveler-female") {
      if (last) restore();
      return;
    }
    const seat = anchor.texture.key.startsWith("pilot-seat-");
    const action = seat
      ? anchor.texture.key.endsWith("-eat")
        ? "eat"
        : "sit"
      : data.pilotAction === "jump"
        ? "jump"
        : "idle";
    const yaw = seat ? 0.84 : angle;
    const frame = action === "idle" ? step : -1;
    const stamp = [avatar, frame, yaw, action].join("/");
    if (last !== stamp) {
      try {
        draw(
          texture.getContext(),
          avatar,
          style.role,
          style.hair,
          style.outfit,
          yaw,
          frame,
          action,
        );
        texture.refresh();
      } catch {
        draw = undefined;
        restore();
        return;
      }
      last = stamp;
      data.careerModel = avatar + "-" + style.role;
      data.careerAction = action === "idle" && frame >= 0 ? "walk" : action;
      anchor.setAlpha(0);
    }
    // Legacy wardrobe sheets vary in padding. Measure against the same 81px
    // silhouette, scaling only when the map uses depth perspective.
    const height = anchor.texture.key.startsWith("life-wardrobe-")
      ? 81
      : anchor.displayHeight;
    model
      .setVisible(anchor.visible)
      .setDepth(anchor.depth)
      .setPosition(anchor.x, anchor.y)
      .setOrigin(0.5, 0.953)
      .setScale((height * 1.085) / 324);
  };
  scene.events.on("postupdate", paint);
  scene.events.once("shutdown", () => {
    active = false;
    scene.events.off("postupdate", paint);
    scene.textures.remove(key);
    delete data.careerModel;
    delete data.careerAction;
  });
  void import("./actor.js")
    .then((m) => m.loadActor())
    .then((result) => {
      if (active) draw = result;
    })
    .catch(() => {
      /* Existing sprite remains available offline or on unsupported devices. */
    });
  return {
    rest(back: boolean) {
      angle = back ? Math.PI : 0;
      step = -1;
      phase = 0;
    },
    move(dx: number, dy: number, travel: number, reduced: boolean) {
      if (travel > 0.0001 && Math.hypot(dx, dy) > 0.001) {
        angle = (Math.round((Math.atan2(dx, dy) * 4) / Math.PI) * Math.PI) / 4;
        phase = (phase + travel / 0.88) % 1;
        step = reduced ? -1 : Math.floor(phase * 8);
      } else step = -1;
    },
    pause() {
      step = -1;
    },
  };
}
