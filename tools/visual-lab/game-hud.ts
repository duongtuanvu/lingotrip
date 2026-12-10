import "./game-hud.css";
import { mountStudyMenu } from "./study-menu.ts";
import { mountMinimap } from "./game-minimap.ts";

const panels = [
  {
    toggle: document.querySelector<HTMLButtonElement>("#hud-studies")!,
    panel: document.querySelector<HTMLElement>("#studies-panel")!,
  },
  {
    toggle: document.querySelector<HTMLButtonElement>("#hud-settings")!,
    panel: document.querySelector<HTMLElement>("#settings-panel")!,
  },
  {
    toggle: document.querySelector<HTMLButtonElement>("#hud-nearby")!,
    panel: document.querySelector<HTMLElement>("#nearby-panel")!,
  },
  {
    toggle: document.querySelector<HTMLButtonElement>("#hud-minimap")!,
    panel: document.querySelector<HTMLElement>("#minimap-panel")!,
  },
];
mountMinimap(
  document.querySelector<HTMLElement>("#minimap-panel")!,
  document.querySelector<HTMLElement>("#world")!,
);
mountStudyMenu(
  document.querySelector<HTMLElement>("#studies-panel")!,
  document.querySelector<HTMLElement>("#world")!,
);
type Panel = (typeof panels)[number];
let active: Panel | undefined;

function setPanel(item: Panel, open: boolean) {
  item.panel.hidden = !open;
  item.toggle.setAttribute("aria-expanded", String(open));
}

function close(restoreFocus: boolean) {
  if (!active) return;
  const finished = active;
  active = undefined;
  setPanel(finished, false);
  if (restoreFocus) finished.toggle.focus({ preventScroll: true });
}

// Phaser also listens for mouse/touch starting on window outside its canvas.
// A HUD panel can overlap the world, so stop the start from reaching that
// listener without preventing native clicks, selects, scrolling, or focus.
for (const surface of document.querySelectorAll(
  ".game-hud, .hud-panel, .game-feedback",
)) {
  for (const event of ["mousedown", "touchstart"])
    surface.addEventListener(event, (native) => native.stopPropagation(), {
      passive: true,
    });
}

for (const item of panels) {
  item.toggle.addEventListener("click", () => {
    if (active === item) {
      close(true);
      return;
    }
    close(false);
    active = item;
    setPanel(item, true);
    item.panel
      .querySelector<HTMLButtonElement>("[data-hud-close]")
      ?.focus({ preventScroll: true });
  });
  item.panel
    .querySelector("[data-hud-close]")
    ?.addEventListener("click", () => close(true));
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !active) return;
  event.preventDefault();
  close(true);
});
document
  .querySelector("#world")
  ?.addEventListener("pointerdown", () => close(false));
document
  .querySelector("#object-actions")
  ?.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("button"))
      close(true);
  });
