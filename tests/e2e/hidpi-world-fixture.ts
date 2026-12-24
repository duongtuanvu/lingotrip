import { expect, type Page } from "@playwright/test";
import { canvasDensity } from "../../apps/web/src/canvas-density.ts";
import { worldById } from "../../packages/core/content.ts";
import { lifeWorldById } from "../../packages/core/life-worlds.ts";
import { fresh } from "../../packages/core/profile.ts";

export async function expectWorldDensity(
  page: Page,
  world: string,
  mode: "travel" | "life" = "travel",
  query = "",
) {
  const london = world.startsWith("london-");
  const map =
    mode === "life" ? lifeWorldById("china", world) : worldById.get(world);
  if (!map) throw new Error("Unknown map: " + world);
  const profile = fresh(world);
  profile.settings.reducedMotion = true;
  const position = { ...map.spawn };
  profile.position = position;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ mode, london, profile, world, position }) => {
      const initial = (key: string, value: unknown) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(value));
      };
      if (mode === "life") {
        initial("lingotrip:life:character:v1:china", {
          version: 1,
          revision: 1,
          character: {
            destination: "china",
            name: "An",
            role: "logistics",
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        });
        initial("lingotrip:life:walk:v1:china", {
          version: 1,
          walk: { world, position },
        });
      } else {
        localStorage.setItem(
          "lingotrip:experience:v1",
          london ? "london" : "beijing",
        );
        initial("lingotrip:profile:v1" + (london ? ":london" : ""), profile);
      }
    },
    { mode, london, profile, world, position },
  );
  await page.goto(
    "/" +
      (mode === "life"
        ? "?life=walk&destination=china" + (query ? "&" + query : "")
        : query
          ? "?" + query
          : "?mode=travel"),
  );
  const stage = page.getByRole("region", {
    name: mode === "life" ? "Khu đi thử Life" : "Thế giới trò chơi",
  });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", world, {
    timeout: 20_000,
  });
  const legacy = Object.values(
    Object.fromEntries(new URLSearchParams(query)),
  ).includes("legacy");
  await expect(canvas).toHaveAttribute(
    "data-renderer",
    legacy ? "perspective" : "layered",
  );
  if (!legacy)
    await expect(canvas).toHaveAttribute("data-camera-zoom", /[0-9]/);
  const enabled = new URLSearchParams(query).get("canvas-density") !== "1";
  const metrics = async () =>
    canvas.evaluate((el: HTMLCanvasElement) => {
      const size = el.getBoundingClientRect();
      return {
        width: Math.round(size.width),
        height: Math.round(size.height),
        pixelWidth: el.width,
        pixelHeight: el.height,
        dpr: window.devicePixelRatio,
        density: Number(el.dataset.renderDensity),
        textDensity: Number(el.dataset.labelDensity),
        textCount: Number(el.dataset.worldTextCount),
      };
    });
  await expect
    .poll(
      async () => {
        const d = await metrics();
        const selected = canvasDensity(
          d.width,
          d.height,
          d.dpr,
          enabled,
          !legacy,
        );
        return [
          d.density === selected,
          d.textDensity === selected,
          d.pixelWidth === d.width * selected,
          d.pixelHeight === d.height * selected,
        ];
      },
      { timeout: 10_000 },
    )
    .toEqual([true, true, true, true]);
  console.log("[canvas]", world, JSON.stringify(await metrics()));
  return { canvas, stage, metrics };
}
