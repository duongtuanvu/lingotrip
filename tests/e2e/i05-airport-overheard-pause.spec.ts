import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { airportOverheard } from "../../packages/core/life-overheard-scene.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const world = airportOverheard.world;
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";
const speaker = "data-life-overheard-speaker";

test("hiding the airport conversation pauses the current NPC turn, then resumes it", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await page.emulateMedia({
    reducedMotion: isMobile ? "reduce" : "no-preference",
  });
  await page.addInitScript(
    (rows) => {
      for (const [key, value] of Object.entries(rows)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "logistics",
          beginning: "arrival",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world, position: { x: 13.55, y: 8.4 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 480 },
      },
      [travelKey]: "travel-sentinel",
    },
  );
  const protectedSnapshot = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [clockKey, profileKey, travelKey, walletKey],
    );

  await page.goto("/?life=walk&destination=china&life-clock=preview");
  const area = page.getByRole("region", { name: "Khu đi thử Life" });
  const canvas = area.locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", world);
  await expect(canvas).not.toHaveAttribute(speaker, /.+/);
  const baseline = await protectedSnapshot();

  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const camera = await canvas.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const approach = layerProject(airportOverheard.listener);
  const x = box.x + box.width / 2 + (approach.x - camera.x) * camera.zoom;
  const y = box.y + box.height / 2 + (approach.y - camera.y) * camera.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);

  const talk = page.getByRole("region", {
    name: "Trò chuyện ở sảnh đến",
    exact: true,
  });
  const hide = page.getByRole("button", {
    name: "Tạm ẩn hội thoại",
    exact: true,
  });
  const show = page.getByRole("button", {
    name: "Hiện lại hội thoại",
    exact: true,
  });
  const join = page.getByRole("button", {
    name: "Tham gia cuộc trò chuyện",
    exact: true,
  });
  await expect(talk).toContainText(airportOverheard.turns[0].zh);

  // Pause the second line, so reappearing with the first speaker cannot
  // accidentally pass as resuming the original dialogue.
  await expect(canvas).toHaveAttribute(speaker, "zhang", { timeout: 20_000 });
  await expect(talk).toContainText(airportOverheard.turns[1].zh);
  const gesture = "data-life-overheard-gesture";
  if (isMobile) await expect(canvas).not.toHaveAttribute(gesture, /.+/);
  else await expect(canvas).toHaveAttribute(gesture, "zhang");
  await hide.click();
  await expect(show).toBeVisible();
  await expect(canvas).not.toHaveAttribute(gesture, /.+/);
  await expect(canvas).not.toHaveAttribute(speaker, /.+/);
  await expect(
    talk.getByText(airportOverheard.turns[1].zh, { exact: true }),
  ).toHaveCount(0);
  await expect(join).toHaveCount(0);

  // Observe real frames across more than the full 5 s line duration.
  const unexpected = await canvas.evaluate(async (element, attr) => {
    const shown: string[] = [];
    const start = performance.now();
    do {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      const value = element.getAttribute(attr);
      if (value) shown.push(value);
    } while (performance.now() - start < 5_400);
    return shown;
  }, speaker);
  expect(unexpected).toEqual([]);
  await expect(join).toHaveCount(0);
  await show.click();
  await expect(canvas).toHaveAttribute(speaker, "zhang");
  await expect(talk).toContainText(airportOverheard.turns[1].zh);
  await expect(canvas).toHaveAttribute(speaker, "liu", { timeout: 20_000 });
  await expect(talk).toContainText(airportOverheard.turns[2].zh);
  expect(await protectedSnapshot()).toEqual(baseline);
});
