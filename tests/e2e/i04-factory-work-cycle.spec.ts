import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const stableKeys = [profileKey, travelKey, "lingotrip:life:wallet:v1:china"];
const main = "/?life=walk&destination=china";
const preview = main + "&life-clock=preview";
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const manager = (page: Page) =>
  page.getByRole("region", { name: "Thực hành với quản ca Lâm" });

async function seed(page: Page, saved?: { point: Point; minute: number }) {
  const world = lifeFactoryWorld;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "factory",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: world.id, position: saved?.point ?? world.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: saved?.minute ?? 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
}
async function tap(
  page: Page,
  mobile: boolean,
  target: Point,
  alreadyProjected = false,
) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const center = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const at = alreadyProjected ? target : layerProject(target);
  const x = box.x + box.width / 2 + (at.x - center.x) * center.zoom;
  const y = box.y + box.height / 2 + (at.y - center.y) * center.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const stored = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

function readPoint(value: string | null): Point | undefined {
  const pair = value?.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  return pair ? { x: Number(pair[1]), y: Number(pair[2]) } : undefined;
}

const poseAttr = "data-life-factory-work-pose";
const careerKey = "lingotrip:life:career:v1:china:factory-quality";
test("Lâm inspects a label independently in a shift without altering H15", async ({
  page,
  isMobile,
}, info) => {
  await seed(page);
  await page.goto(main);
  const stage = canvas(page);
  await expect(stage).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(stage).not.toHaveAttribute(poseAttr, /.+/);
  const stable = [...stableKeys, walkKey, careerKey, clockKey];
  const before = await stored(page, stable);
  await page.addInitScript((attribute) => {
    const poses: string[] = [];
    Object.defineProperty(window, "__lingoFactoryPoses", { value: poses });
    const observer = new MutationObserver((changes) => {
      for (const change of changes) {
        if (!(change.target instanceof HTMLCanvasElement)) continue;
        const pose = change.target.getAttribute(attribute) ?? "idle";
        if (poses.at(-1) !== pose) poses.push(pose);
      }
    });
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: [attribute],
    });
  }, poseAttr);
  await page.goto(preview);
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute(poseAttr, "read-label");
  await stage.screenshot({
    path: info.outputPath("working-label.png"),
    scale: "css",
  });
  // The return pose only lasts 660 ms. Capture the actual ordered poses
  // before taking the screenshot, which can consume a full animation phase.
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __lingoFactoryPoses?: string[];
              }
            ).__lingoFactoryPoses?.join(",") ?? "observer-not-installed",
        ),
      { timeout: 15_000, message: "Lâm reads and returns the label in order" },
    )
    .toMatch(/(?:^|,)pick-label,read-label,return-label,idle(?:,|$)/);
  await expect(stage).not.toHaveAttribute(poseAttr, /.+/, { timeout: 10_000 });
  await stage.screenshot({
    path: info.outputPath("idle-label.png"),
    scale: "css",
  });
  expect(await stored(page, stable)).toEqual(before);

  const badge = readPoint(
    await stage.getAttribute("data-life-factory-npc-badge"),
  );
  expect(badge).toBeDefined();
  await tap(page, isMobile, badge!, true);
  await expect(
    manager(page).getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" }),
  ).toBeVisible();
  await expect(stage).not.toHaveAttribute(poseAttr, /.+/);
  await manager(page)
    .getByRole("button", { name: "Đóng", exact: true })
    .click();
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("12:00");
  await expect(stage).not.toHaveAttribute(poseAttr, /.+/);
  expect(await stored(page, [careerKey, ...stableKeys])).toEqual([
    before[stable.indexOf(careerKey)],
    ...before.slice(0, stableKeys.length),
  ]);
});
