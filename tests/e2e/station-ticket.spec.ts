import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { stationTrainBoardArt } from "../../apps/web/src/station-train-vestibule.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const preview = "/?map-actions=preview&visual-style=cartoon";
const world = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => world(page).locator("canvas");
const openDialog = async (page: Page, name: string) => {
  await world(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  const list = page.getByRole("dialog");
  const search = list.getByRole("searchbox");
  if (await search.count()) await search.fill(name);
  await list.getByRole("button", { name: new RegExp(name, "i") }).click();
  const modal = page.getByRole("dialog", { name, exact: true });
  await expect(modal).toBeVisible({ timeout: 20000 });
  return modal;
};

async function clickWorld(
  page: Page,
  mobile: boolean,
  point: Point,
  raise: number,
) {
  const bounds = (await canvas(page).boundingBox())!;
  const camera = await canvas(page).evaluate((node) => ({
    x: Number(node.dataset.cameraX),
    y: Number(node.dataset.cameraY),
    zoom: Number(node.dataset.cameraZoom),
  }));
  const p = layerProject(point);
  const x = bounds.x + bounds.width / 2 + (p.x - camera.x) * camera.zoom;
  const y =
    bounds.y + bounds.height / 2 + (p.y - camera.y - raise) * camera.zoom;
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test.beforeEach(async ({ page }) => {
  const profile = { ...fresh("dongzhimen"), position: { x: 8.19, y: 4.45 } };
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
});

test("ticket purchase, scan and physical boarding; reload retains unrestricted exit", async ({
  page,
  isMobile,
}) => {
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "idle",
  );
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await clickWorld(
    page,
    isMobile,
    { x: stationTrainBoardArt.x + 0.5, y: stationTrainBoardArt.y + 0.11 },
    33,
  );
  await expect(
    page.getByText("Bạn hãy lấy vé mẫu ở máy bán vé", { exact: false }),
  ).toBeVisible();
  const machine = await openDialog(page, "Máy bán vé");
  await machine.getByRole("button", { name: "Chọn 1 vé khứ hồi" }).click();
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "selected",
  );
  await machine.getByRole("button", { name: "Hủy vé đang chọn" }).click();
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "idle",
  );
  await machine.getByRole("button", { name: "Chọn 1 vé khứ hồi" }).click();
  await machine.getByRole("button", { name: "Nhận vé từ khe trả vé" }).click();
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "printed",
  );
  await machine.getByRole("button", { name: "Đóng", exact: true }).click();

  await world(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Lên toa tàu/ })
    .click();
  await expect(
    page.getByText("Bạn hãy quét vé mẫu tại cổng soát vé", { exact: false }),
  ).toBeVisible();
  await expect(world(page)).toHaveAttribute("data-world", "dongzhimen");

  const gate = await openDialog(page, "Cổng quẹt thẻ");
  await gate.getByRole("button", { name: "Quét vé mẫu" }).click();
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "validated",
  );
  await gate.getByRole("button", { name: "Đóng", exact: true }).click();
  await world(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Lên toa tàu/ })
    .click();
  await expect(canvas(page)).toHaveAttribute(
    "data-scene",
    "dongzhimen-train-vestibule",
  );
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-scene",
    "dongzhimen-train-vestibule",
  );
  await world(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: /Về sân ga/,
    })
    .click();
  await expect(canvas(page)).toHaveAttribute("data-scene", "dongzhimen");
  await expect(canvas(page)).toHaveAttribute(
    "data-station-ticket-state",
    "idle",
  );
});

test("ordinary Cartoon mode retains unrestricted original boarding", async ({
  page,
  isMobile,
}) => {
  await page.goto("/?visual-style=cartoon");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await clickWorld(
    page,
    isMobile,
    { x: stationTrainBoardArt.x + 0.5, y: stationTrainBoardArt.y + 0.11 },
    33,
  );
  await expect(canvas(page)).toHaveAttribute(
    "data-scene",
    "dongzhimen-train-vestibule",
  );
});
