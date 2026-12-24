import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { atlasTextures, atlasURL } from "../../apps/web/src/scene-sprites.ts";
import {
  stationFurniture,
  stationPlatform,
} from "../../apps/web/src/station-platform.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test.use({ serviceWorkers: "block" });

const station = stationPlatform(worldById.get("dongzhimen")!);
const atlasPaths = Object.values(atlasTextures).map(
  ({ file }) => atlasURL + file,
);

async function openStation(page: Page, legacy = false) {
  const requests = new Set<string>();
  const errors: string[] = [];
  page.on("request", (request) =>
    requests.add(new URL(request.url()).pathname),
  );
  page.on("pageerror", (error) => errors.push(error.message));
  const profile = {
    ...fresh("dongzhimen"),
    position: { x: 3.4, y: 6.35 },
    settings: { reducedMotion: true, largeText: false },
  };
  await page.addInitScript((p) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
  await page.goto(legacy ? "/?station=legacy" : "/?mode=travel");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(stage).toHaveAttribute("data-world", station.id);
  await expect(canvas).toHaveAttribute("data-scene", station.id);
  await expect(canvas).toHaveAttribute(
    "data-renderer",
    legacy ? "perspective" : "layered",
  );
  await expect(canvas).toBeVisible();
  return { requests, errors, canvas };
}

test("fresh layered Dongzhimen keeps cast and does not fetch unused diorama atlases", async ({
  page,
  isMobile,
}) => {
  // All modeled station items are generated assets; Hà Bình is the one
  // authored entity that still needs legacy sprite fallback.
  expect(
    station.entities
      .filter((e) => !stationFurniture.size(e.id))
      .map((e) => [e.id, e.look]),
  ).toEqual([["he", "player-dusk"]]);
  const { requests, errors, canvas } = await openStation(page);
  expect(atlasPaths.filter((path) => requests.has(path))).toEqual([
    atlasURL + atlasTextures.cast.file,
  ]);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/u);
  const [cx, cy, zoom] = await canvas.evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const box = (await canvas.boundingBox())!;
  const kiosk = layerProject(
    station.entities.find((e) => e.id === "ticket-machine")!,
  );
  const x = box.x + box.width / 2 + (kiosk.x - cx) * zoom;
  const y = box.y + box.height / 2 + (kiosk.y - 28 - cy) * zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(
    page.getByRole("dialog", { name: "Máy bán vé", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  const out = process.env.LINGOTRIP_STATION_ATLAS_EVIDENCE;
  if (out)
    await canvas.screenshot({
      path: `${out}/station-atlas-${isMobile ? "375" : "desktop"}.jpg`,
      type: "jpeg",
      quality: 82,
    });
});

test("legacy Dongzhimen still requests its original three diorama atlases", async ({
  page,
}) => {
  const { requests, errors } = await openStation(page, true);
  expect(atlasPaths.filter((path) => requests.has(path))).toEqual(atlasPaths);
  expect(errors).toEqual([]);
});
