import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { stationPlatform } from "../../apps/web/src/station-platform.ts";
import {
  stationTrainBoardArt,
  stationTrainIds,
  stationTrainVestibule,
  withStationTrainBoarding,
} from "../../apps/web/src/station-train-vestibule.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh, type Profile } from "../../packages/core/profile.ts";
import { canStand, distance, type Point } from "../../packages/core/world.ts";

const profileKey = "lingotrip:profile:v1";
const platform = withStationTrainBoarding(
  stationPlatform(worldById.get(stationTrainIds.platform)!),
);
const room = stationTrainVestibule(worldById.get(stationTrainIds.room)!);
const door = platform.entities.find(
  (entity) => entity.id === stationTrainIds.board,
)!;
const exit = room.entities.find(
  (entity) => entity.id === stationTrainIds.exit,
)!;
const transfer = room.entities.find(
  (entity) => entity.id === stationTrainIds.transfer,
)!;
const platformStart = { x: 8.19, y: 4.45 };
const blockedTrack = { x: 8.2, y: 0.75 };
const cabinWalk = { x: 3.5, y: 3.58 };
const baggage = 321;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const at = ({ x, y }: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;

async function ready(page: Page, id: string) {
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-scene", id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(
    stage(page).getByRole("button", {
      name: "Tương tác quanh đây",
      exact: true,
    }),
  ).toBeEnabled();
}

async function tap(page: Page, mobile: boolean, point: Point, raise = 0) {
  const bounds = (await canvas(page).boundingBox())!;
  const camera = await canvas(page).evaluate((node) => ({
    x: Number(node.dataset.cameraX),
    y: Number(node.dataset.cameraY),
    zoom: Number(node.dataset.cameraZoom),
  }));
  const target = layerProject(point);
  const x = bounds.x + bounds.width / 2 + (target.x - camera.x) * camera.zoom;
  const y =
    bounds.y + bounds.height / 2 + (target.y - camera.y - raise) * camera.zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function tapDoor(page: Page, mobile: boolean, anchor: Point) {
  // The right jamb is opaque metal, away from the center action badge.
  await tap(page, mobile, { x: anchor.x + 0.5, y: anchor.y + 0.11 }, 33);
}

async function offlineReload(page: Page, id: string) {
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  const response = await page.reload();
  expect(response?.ok()).toBe(true);
  expect(response?.fromServiceWorker()).toBe(true);
  await ready(page, id);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
}

function storedProfile(page: Page): Promise<Profile | null> {
  return page.evaluate((key) => {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    return data?.profile ?? data;
  }, profileKey);
}

test("Cartoon cabin preserves physical train doors, offline save, and original mode", async ({
  page,
  context,
  isMobile,
}, info) => {
  test.setTimeout(65_000);
  const profile = {
    ...fresh(stationTrainIds.platform),
    name: "Khách nhà ga",
    position: platformStart,
    journey: { wallet: baggage, passport: true as const, bag: true as const },
  };
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    ({ key, profile }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(profile));
    },
    { key: profileKey, profile },
  );
  if (context.browser()?.browserType().name() === "chromium") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  }
  await page.goto("/?mode=travel&view=classic&map-actions=off");
  await ready(page, stationTrainIds.platform);
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          navigator.serviceWorker
            .getRegistration()
            .then((r) => r?.active?.state),
        ),
      { timeout: 15_000 },
    )
    .toBe("activated");
  await page.reload();
  await ready(page, stationTrainIds.platform);
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  await offlineReload(page, stationTrainIds.platform);
  await expect(stage(page)).toHaveAttribute("data-position", at(platformStart));

  expect(canStand(platform, blockedTrack)).toBe(false);
  await tap(page, isMobile, blockedTrack);
  await expect(
    page.getByText("Chưa tới được điểm này. Thử chọn lối khác."),
  ).toBeVisible();
  await expect(stage(page)).toHaveAttribute("data-position", at(platformStart));
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.screenshot({
    path: info.outputPath("train-platform-boarding.png"),
  });
  expect(door.target).toBe(stationTrainIds.room);
  await tapDoor(page, isMobile, stationTrainBoardArt);
  await ready(page, stationTrainIds.room);
  await expect(canvas(page)).toHaveAttribute("data-train-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", at(room.spawn));

  await tap(page, isMobile, { x: transfer.x, y: transfer.y - 0.02 }, 35);
  const sign = page.getByRole("dialog", {
    name: "Bảng chỉ dẫn chuyển tuyến",
    exact: true,
  });
  await expect(sign).toContainText(
    "Bạn hãy quay lại sân ga và đi theo biển chỉ dẫn để đến lối chuyển tuyến.",
  );
  await page.screenshot({
    path: info.outputPath("train-cabin-local-sign.png"),
  });
  await sign.getByRole("button", { name: "Đóng", exact: true }).click();

  await tap(page, isMobile, cabinWalk);
  await expect
    .poll(async () => {
      const raw = (await stage(page).getAttribute("data-position"))!;
      const [x, y] = raw.split(",").map(Number);
      return distance({ x, y }, cabinWalk);
    })
    .toBeLessThan(0.065);
  await expect
    .poll(async () => {
      const saved = await storedProfile(page);
      return (
        !!saved &&
        saved.world === stationTrainIds.room &&
        distance(saved.position, cabinWalk) < 0.065 &&
        at(saved.position) === (await stage(page).getAttribute("data-position"))
      );
    })
    .toBe(true);
  const saved = (await storedProfile(page))!;
  expect(saved.interactions).toContain(
    `${stationTrainIds.room}-${transfer.id}`,
  );
  await offlineReload(page, stationTrainIds.room);
  await expect(canvas(page)).toHaveAttribute("data-train-art", "cartoon");
  await expect(stage(page)).toHaveAttribute(
    "data-position",
    at(saved.position),
  );
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText(profile.name);
  await expect(
    page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
  ).toContainText(`${baggage} CNY`);
  await page.screenshot({
    path: info.outputPath("train-cartoon-after-reload.png"),
  });

  await tapDoor(page, isMobile, exit);
  await ready(page, stationTrainIds.platform);
  await expect(canvas(page)).not.toHaveAttribute("data-train-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", at(platformStart));
  expect(canStand(platform, platformStart)).toBe(true);
  await expect
    .poll(async () => (await storedProfile(page))?.world)
    .toBe(stationTrainIds.platform);

  await context.setOffline(false);
  await page.goto(
    "/?mode=travel&view=classic&trainArt=original&map-actions=off",
  );
  await ready(page, stationTrainIds.platform);
  await tapDoor(page, isMobile, stationTrainBoardArt);
  await ready(page, stationTrainIds.room);
  await expect(canvas(page)).not.toHaveAttribute("data-train-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", at(room.spawn));
});
