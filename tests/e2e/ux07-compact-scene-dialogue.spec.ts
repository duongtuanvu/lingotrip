import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  stationTrainIds,
  stationTrainVestibule,
} from "../../apps/web/src/station-train-vestibule.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

const key = "lingotrip:profile:v1";
const room = stationTrainVestibule(worldById.get(stationTrainIds.room)!);
const sign = room.entities.find(({ id }) => id === stationTrainIds.transfer)!;
const name = "Bảng chỉ dẫn chuyển tuyến";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");

async function openSign(page: Page, touch: boolean, flag = "") {
  const guest = fresh(room.id);
  guest.settings.reducedMotion = true;
  await page.addInitScript(
    ({ key, guest }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(guest));
    },
    { key, guest },
  );
  await page.goto("/" + (flag || "?mode=travel"));
  await expect(canvas(page)).toHaveAttribute("data-scene", room.id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas(page).boundingBox())!;
  const [cx, cy, z] = await canvas(page).evaluate((node) => [
    Number(node.dataset.cameraX),
    Number(node.dataset.cameraY),
    Number(node.dataset.cameraZoom),
  ]);
  const at = layerProject({ x: sign.x, y: sign.y - 0.02 });
  const x = box.x + box.width / 2 + (at.x - cx) * z;
  const y = box.y + box.height / 2 + (at.y - cy - 35) * z;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  return page.getByRole("dialog", { name, exact: true });
}

for (const size of [undefined, { width: 320, height: 640 }]) {
  test(
    "ordinary train sign preserves modal behavior and world view " +
      (size?.width ?? "default"),
    async ({ page, isMobile }, info) => {
      if (size) await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const popup = await openSign(page, isMobile);
      await expect(popup).toHaveClass("dialog-scene-compact");
      await expect(popup).toContainText(sign.message!);
      const close = popup.getByRole("button", { name: "Đóng", exact: true });
      await expect(close).toBeFocused();
      const bounds = (await popup.boundingBox())!;
      const control = (await close.boundingBox())!;
      const play = (await canvas(page).boundingBox())!;
      const { width, height } = page.viewportSize()!;
      expect(bounds.x).toBeGreaterThanOrEqual(7);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 7);
      expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(height - 20);
      expect(bounds.height).toBeLessThanOrEqual(height * 0.52 + 1);
      expect(bounds.y).toBeGreaterThan(play.y + play.height * 0.35);
      expect(control.width).toBeGreaterThanOrEqual(44);
      expect(control.height).toBeGreaterThanOrEqual(44);
      await expect(popup).toHaveCSS("animation-name", "none");
      await page.screenshot({
        path: info.outputPath("compact-train-sign.png"),
      });
      if (isMobile) await close.tap();
      else await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(
        stage(page).getByRole("button", { name: "Tương tác quanh đây" }),
      ).toBeEnabled();
      await expect(canvas(page)).toBeVisible();
    },
  );
}

test("legacy HUD keeps the existing ordinary-dialogue presentation", async ({
  page,
  isMobile,
}) => {
  const popup = await openSign(page, isMobile, "?hud=legacy");
  await expect(popup).toHaveClass("dialog-wide");
  await expect(popup).toContainText(sign.message!);
  await popup.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await expect(popup).toHaveCount(0);
});
