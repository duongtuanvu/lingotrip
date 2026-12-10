import type Phaser from "phaser";
import { project, type Point } from "../../packages/core/world.ts";
import {
  phoneArtHeight,
  phoneLayers,
  phonePose,
  phoneReadFrame,
} from "./phone-study.ts";
import { createPreviewSprite, type queuePreviewPack } from "./textures.ts";

type Phase = "opening" | "reading" | "closing";

export function mountPhonePreview(
  scene: Phaser.Scene,
  pack: ReturnType<typeof queuePreviewPack>,
  host: HTMLElement,
  callbacks: {
    allowed: () => boolean;
    reduced: () => boolean;
    position: () => Point;
    enter: () => void;
    exit: () => void;
  },
) {
  if (!phoneLayers.every((id) => pack.has(id))) return;
  const layers = phoneLayers.map((id) =>
    createPreviewSprite(scene, pack, id, 0, 0, phoneArtHeight),
  );
  if (layers.some((entry) => !entry)) {
    for (const item of layers) item?.sprite.destroy();
    return;
  }
  for (const layer of layers) layer!.sprite.setVisible(false);
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Mở điện thoại mẫu";
  let phase: Phase | undefined;
  let time = 0;
  let origin: Point | undefined;

  function paint(frame: number) {
    const p = project(origin!);
    if (host.dataset.phoneFrame === String(frame)) return;
    for (const [index, layer] of layers.entries()) {
      layer!.sprite
        .setPosition(p.x, p.y)
        .setDepth(p.y + 0.016 + index * 0.001)
        .setFrame(frame)
        .setVisible(true);
    }
    host.dataset.phoneFrame = String(frame);
  }

  function announce(next: Phase) {
    phase = next;
    host.dataset.phonePhase = next;
    button.textContent =
      next === "reading"
        ? "Đóng điện thoại mẫu"
        : next === "opening"
          ? "Đang mở điện thoại mẫu"
          : "Đang đóng điện thoại mẫu";
    button.disabled = next !== "reading";
    time = 0;
  }

  function close() {
    phase = undefined;
    origin = undefined;
    time = 0;
    delete host.dataset.phonePhase;
    delete host.dataset.phoneFrame;
    button.disabled = false;
    button.textContent = "Mở điện thoại mẫu";
    for (const layer of layers) layer!.sprite.setVisible(false);
    callbacks.exit();
  }

  button.onclick = () => {
    if (phase === "reading") {
      if (callbacks.reduced()) close();
      else announce("closing");
    } else if (!phase && callbacks.allowed()) {
      origin = { ...callbacks.position() };
      callbacks.enter();
      if (callbacks.reduced()) {
        announce("reading");
        paint(phoneReadFrame);
      } else {
        announce("opening");
        paint(0);
      }
    }
  };

  return {
    button,
    active: () => phase !== undefined,
    update(delta: number) {
      if (!phase || phase === "reading") return;
      if (callbacks.reduced()) {
        if (phase === "closing") close();
        else {
          announce("reading");
          paint(phoneReadFrame);
        }
        return;
      }
      const next = phonePose(phase, time);
      if (next !== undefined) {
        paint(next);
        time += Math.min(65, Math.max(delta, 0));
      } else if (phase === "opening") {
        announce("reading");
        paint(phoneReadFrame);
      } else close();
    },
    dispose() {
      button.onclick = null;
      button.remove();
      delete host.dataset.phonePhase;
      delete host.dataset.phoneFrame;
      for (const layer of layers) layer!.sprite.destroy();
    },
  };
}
