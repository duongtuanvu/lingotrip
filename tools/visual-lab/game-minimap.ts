import { buildMinimap } from "./minimap-model.ts";
import { rooms, type RoomId } from "./rooms.ts";
import "./game-minimap.css";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgNode(
  tag: "rect" | "circle",
  props: Record<string, string | number>,
) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(props))
    node.setAttribute(name, String(value));
  return node;
}

export function mountMinimap(panel: HTMLElement, world: HTMLElement) {
  const svg = panel.querySelector<SVGSVGElement>("svg")!;
  const caption = panel.querySelector<HTMLElement>("#minimap-location")!;
  const exitsList = panel.querySelector<HTMLUListElement>("#minimap-exits")!;
  let plannedKey = "";
  let visibleExits = "";
  let marker: SVGCircleElement;

  function update() {
    if (panel.hidden || world.dataset.ready !== "true") return;
    const id = world.dataset.room;
    if (!id || !Object.hasOwn(rooms, id)) return;
    const room = rooms[id as RoomId];
    const coords = world.dataset.position?.split(",").map(Number);
    if (!coords || coords.length !== 2 || !coords.every(Number.isFinite))
      return;
    const [x, y] = coords;
    // Reachability is refreshed in half-tile navigation cells, not every frame.
    const next = `${id}:${Math.floor(x * 2)},${Math.floor(y * 2)}`;
    if (plannedKey !== next) {
      plannedKey = next;
      const model = buildMinimap(room, { x, y });
      const changedRoom = svg.dataset.room !== id;
      if (changedRoom) {
        svg.setAttribute(
          "viewBox",
          `-0.25 -0.25 ${model.width + 0.5} ${model.height + 0.5}`,
        );
        svg.dataset.room = id;
        svg.replaceChildren(
          svgNode("rect", {
            x: 0,
            y: 0,
            width: model.width,
            height: model.height,
            class: "minimap-background",
          }),
          ...model.walkable.map((point) =>
            svgNode("rect", {
              x: point.x,
              y: point.y,
              width: model.cell,
              height: model.cell,
              class: "minimap-walkable",
            }),
          ),
        );
        caption.textContent = room.label;
        marker = svgNode("circle", {
          r: 0.23,
          class: "minimap-player",
          "data-minimap-player": "",
        }) as SVGCircleElement;
        svg.append(marker);
      }
      const signature = model.exits.map(({ id: exit }) => exit).join(",");
      if (changedRoom || signature !== visibleExits) {
        visibleExits = signature;
        svg
          .querySelectorAll(".minimap-exit")
          .forEach((element) => element.remove());
        exitsList.replaceChildren();
        for (const exit of model.exits) {
          svg.insertBefore(
            svgNode("rect", {
              x: exit.approach.x - 0.155,
              y: exit.approach.y - 0.155,
              width: 0.31,
              height: 0.31,
              class: "minimap-exit",
              "data-exit": exit.id,
            }),
            marker!,
          );
          const item = document.createElement("li");
          item.dataset.exit = exit.id;
          item.textContent = `${exit.label} → ${rooms[exit.to].label}`;
          exitsList.append(item);
        }
        if (!model.exits.length) {
          const item = document.createElement("li");
          item.textContent = "Không có cửa đi tới được từ vị trí này.";
          exitsList.append(item);
        }
      }
    }
    marker!.setAttribute("cx", String(x));
    marker!.setAttribute("cy", String(y));
  }

  const observer = new MutationObserver(update);
  observer.observe(world, {
    attributes: true,
    attributeFilter: ["data-room", "data-position", "data-ready"],
  });
  observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  update();
  return () => observer.disconnect();
}
