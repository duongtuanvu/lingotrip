import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const mainUrl = "/?life=walk&destination=china";
const previewUrl = mainUrl + "&life-clock=preview";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");

async function seed(page: Page, corrupt = false) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "office",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: corrupt ? 99 : 1, elapsedMinutes: 20 * 60 + 59 },
      },
    },
  );
}

async function camera(page: Page) {
  const canvas = stage(page);
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const center = await canvas.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  return {
    box,
    project({ x, y }: Point, lift = 0) {
      const point = layerProject({ x, y });
      return {
        x: box.width / 2 + (point.x - center.x) * center.zoom,
        y: box.height / 2 + (point.y - center.y - lift) * center.zoom,
      };
    },
  };
}

async function floorLuminance(page: Page) {
  const view = await camera(page);
  // Sample fixed map coordinates on the office's open aisle, away from the
  // player at (4.50, 6.65), the props and the top-mounted DOM HUD.
  const samples = [
    { x: 4.65, y: 4.9 },
    { x: 4.68, y: 5.35 },
    { x: 5.1, y: 5.22 },
  ].map((point) => {
    const at = view.project(point);
    expect(at.x).toBeGreaterThan(5);
    expect(at.x).toBeLessThan(view.box.width - 5);
    expect(at.y).toBeGreaterThan(5);
    expect(at.y).toBeLessThan(view.box.height - 5);
    return { x: at.x / view.box.width, y: at.y / view.box.height };
  });
  const png = (await stage(page).screenshot({ scale: "css" })).toString(
    "base64",
  );
  // Decode Playwright’s actual rendered screenshot. Reading the Phaser
  // framebuffer directly can return blank pixels when WebGL does not retain it.
  return page.evaluate(
    async ({ png, samples }) => {
      const decoded = new Image();
      decoded.src = "data:image/png;base64," + png;
      await decoded.decode();
      const image = document.createElement("canvas");
      image.width = decoded.width;
      image.height = decoded.height;
      const context = image.getContext("2d")!;
      context.drawImage(decoded, 0, 0);
      let sum = 0;
      let pixels = 0;
      for (const { x, y } of samples) {
        const patch = context.getImageData(
          Math.round(x * image.width) - 3,
          Math.round(y * image.height) - 3,
          7,
          7,
        ).data;
        for (let p = 0; p < patch.length; p += 4) {
          sum +=
            0.2126 * patch[p] + 0.7152 * patch[p + 1] + 0.0722 * patch[p + 2];
          pixels++;
        }
      }
      return sum / pixels;
    },
    { png, samples },
  );
}

test("actual office lighting darkens from evening to night, restores on reload and keeps the world clickable", async ({
  page,
  isMobile,
}) => {
  await seed(page);
  await page.goto(mainUrl);
  await camera(page);
  await expect(stage(page)).not.toHaveAttribute("data-life-light", /.+/);
  const unlit = await floorLuminance(page);
  expect(unlit).toBeGreaterThan(85);

  await page.goto(previewUrl);
  await expect(stage(page)).toHaveAttribute("data-life-light", "evening");
  const evening = await floorLuminance(page);
  expect(evening).toBeLessThan(unlit - 4);
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("21:14");
  await expect(stage(page)).toHaveAttribute("data-life-light", "night");
  const night = await floorLuminance(page);
  expect(night).toBeLessThan(evening - 4);

  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-life-light", "night");
  expect(Math.abs((await floorLuminance(page)) - night)).toBeLessThan(3);

  const view = await camera(page);
  const coworker = lifeOfficeWorld.entities.find(
    ({ id }) => id === lifeOffice.coworker,
  )!;
  const at = view.project(coworker, 12);
  const x = view.box.x + at.x;
  const y = view.box.y + at.y;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(
    page.getByRole("region", { name: "Lý Mai", exact: true }),
  ).toBeVisible();
  await expect(stage(page)).toHaveAttribute("data-life-light", "night");
});

test("invalid saved clock remains visually neutral and is never overwritten", async ({
  page,
}) => {
  await seed(page, true);
  const savedClock = () =>
    page.evaluate((key) => localStorage.getItem(key), clockKey);
  await page.goto(mainUrl);
  const unlit = await floorLuminance(page);
  const invalid = await savedClock();
  expect(JSON.parse(invalid!).clock.version).toBe(99);
  await page.goto(previewUrl);
  await expect(stage(page)).not.toHaveAttribute("data-life-light", /.+/);
  const stillNeutral = await floorLuminance(page);
  expect(Math.abs(stillNeutral - unlit)).toBeLessThan(3);
  await expect(
    page.getByRole("button", { name: "Chờ 15 phút", exact: true }),
  ).toBeDisabled();
  expect(await savedClock()).toBe(invalid);
});
