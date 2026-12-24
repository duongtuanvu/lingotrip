import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const work = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ" });
const pose = "data-life-logistics-work-pose";
const key = "lingotrip:life:career:logistics:v2:china";
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";
const sun = designMarketFloor(worldById.get("market")!).entities.find(
  ({ id }) => id === "sun",
)!;

async function tap(page: Page, isMobile: boolean, point: Point, lift: number) {
  const stage = canvas(page);
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const camera = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const p = layerProject(point);
  const x = box.x + box.width / 2 + (p.x - camera.x) * camera.zoom;
  const y = box.y + box.height / 2 + (p.y - camera.y - lift) * camera.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const storage = (page: Page, keys: string[]) =>
  page.evaluate(
    (keys) =>
      Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
    keys,
  );

test("Tôn Mỹ cycles the market packing pose only in a Life shift and pauses for real NPC interaction", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(65_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (records) => {
      for (const [name, value] of Object.entries(records)) {
        if (localStorage.getItem(name) === null)
          localStorage.setItem(name, JSON.stringify(value));
      }
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "Lữ khách An",
          role: "logistics",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: "market", position: { x: 7.55, y: 9.1 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
  const stableKeys = [
    key,
    profileKey,
    travelKey,
    walletKey,
    "lingotrip:life:career:logistics:v1:china",
    "lingotrip:life:inventory:v1:china",
  ];
  const stage = canvas(page);
  await page.goto(normal);
  await expect(stage).toHaveAttribute("data-scene", "market");
  await expect(stage).not.toHaveAttribute(pose, /.+/);
  const stable = await storage(page, stableKeys);
  expect(stable[key]).toBeNull();
  expect(stable[walletKey]).toBeNull();

  await page.goto(preview);
  await expect(stage).toHaveAttribute("data-scene", "market");
  await stage.scrollIntoViewIfNeeded();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("11:45");
  const probe = await stage.evaluateHandle((element, attr) => {
    const seen = new Set<string>();
    const capture = () => {
      const state = element.getAttribute(attr);
      if (state) seen.add(state);
    };
    const observer = new MutationObserver(capture);
    observer.observe(element, { attributes: true, attributeFilter: [attr] });
    capture();
    return { seen, observer };
  }, pose);
  await expect
    .poll(() => probe.evaluate(({ seen }) => [...seen]), { timeout: 20_000 })
    .toEqual(
      expect.arrayContaining(["pick-parcel", "fold-parcel", "return-parcel"]),
    );
  await probe.evaluate(({ observer }) => observer.disconnect());
  await probe.dispose();
  await expect(stage).toHaveAttribute(pose, /^(pick|fold|return)-parcel$/);
  await stage.screenshot({
    path: info.outputPath("market-packing-on-shift.png"),
    scale: "css",
  });

  await tap(page, isMobile, sun, 34);
  const panel = work(page);
  await expect(
    panel.getByRole("button", { name: "Nhận yêu cầu đóng gói", exact: true }),
  ).toBeVisible();
  // Do not accept an order: the visual activity must not increment career state.
  await expect(stage).not.toHaveAttribute(pose, /.+/);
  await panel.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(stage).toHaveAttribute(pose, /^(pick|fold|return)-parcel$/, {
    timeout: 15_000,
  });
  expect(await storage(page, stableKeys)).toEqual(stable);
  await expect(page.getByLabel("Thời gian trong game")).toContainText("11:45");

  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("12:00");
  await expect(stage).not.toHaveAttribute(pose, /.+/);
  await stage.screenshot({
    path: info.outputPath("market-packing-after-shift.png"),
    scale: "css",
  });
  expect(await storage(page, stableKeys)).toEqual(stable);
});
