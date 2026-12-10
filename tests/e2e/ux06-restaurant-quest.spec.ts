import { restaurantInterior } from "../../apps/web/src/restaurant-interior.ts";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (page: Page) =>
  page.getByRole("button", { name: "Tương tác quanh đây" });
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();
async function boot(page: Page, pilot: boolean) {
  const profile = fresh("restaurant");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto(
    pilot ? "/?visual-pilot=restaurant-b" : "/?visual-style=classic",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
for (const pilot of [false, true]) {
  test(`layered restaurant corrects the wrong meal only after inspecting the pickup tray${pilot ? " [Style B]" : " [original]"}`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    await boot(page, pilot);
    const rendered = stage(page).locator("canvas");
    await expect(rendered).toHaveAttribute("data-scene", "restaurant");
    if (pilot)
      await expect(rendered).toHaveAttribute(
        "data-visual-pilot",
        "restaurant-b",
      );
    else expect(await rendered.getAttribute("data-visual-pilot")).toBeNull();
    async function openPoint(name: string) {
      await nearby(page).click();
      await page.getByRole("button", { name, exact: true }).click();
      await expect(
        page.getByRole("dialog", { name, exact: true }),
      ).toBeVisible();
    }
    const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
    const card = page.getByRole("region", { name: "Nhờ đổi món phục vụ nhầm" });
    const clue = page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" });
    await quests.click();
    await page
      .getByRole("button", { name: "Nhận nhiệm vụ sửa món nhầm" })
      .click();
    await close(page);
    await openPoint("Cao Giai");
    await expect(card).toHaveCount(0);
    await expect(clue).toContainText("một bát mì bò");
    await close(page);
    await openPoint("Thực đơn");
    await expect(clue).toHaveCount(0);
    await close(page);
    await openPoint("Bộ dao nĩa và đồ ăn");
    await expect(clue).toHaveCount(0);
    await close(page);
    const canvas = stage(page).locator("canvas");
    const box = (await canvas.boundingBox())!;
    const w = restaurantInterior(worldById.get("restaurant")!);
    const prop = layerProject(
      w.entities.find((entity) => entity.id === "pickup-tray")!,
    );
    const cx = Number(await canvas.getAttribute("data-camera-x"));
    const cy = Number(await canvas.getAttribute("data-camera-y"));
    const zoom = layerCamera(w, box, prop).zoom;
    const out = process.env.LINGOTRIP_SERVICE_EVIDENCE;
    if (out)
      await page.screenshot({
        path:
          out +
          (isMobile
            ? `/375-service-${pilot ? "b" : "original"}.jpg`
            : `/desktop-service-${pilot ? "b" : "original"}.jpg`),
        type: "jpeg",
        quality: 70,
      });
    const x = box.x + box.width / 2 + (prop.x - cx) * zoom;
    const y = box.y + box.height / 2 + (prop.y - cy - 30) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(
      page.getByRole("dialog", { name: "Quầy nhận món", exact: true }),
    ).toBeVisible();
    await expect(clue).toContainText("một đĩa sủi cảo");
    await close(page);
    await page.reload();
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await openPoint("Cao Giai");
    const start = card.getByRole("button", { name: "Bắt đầu hội thoại" });
    await start.click();
    await card.getByRole("button", { name: /muốn thanh toán hóa đơn/ }).click();
    await expect(card).toContainText("Bạn chưa nói rõ món bị nhầm");
    await close(page);
    await openPoint("Cao Giai");
    await start.click();
    await card
      .getByRole("button", { name: /gọi một bát mì bò, không phải sủi cảo/ })
      .click();
    await expect(card).toContainText("Nhân viên đã xác nhận đổi món");
    await expect(card).toContainText("nhận một bưu thiếp khu phố");
    await close(page);
    await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
    await expect(
      page
        .getByRole("list", { name: "Vật phẩm mang theo" })
        .getByText("Bưu thiếp khu phố", { exact: true }),
    ).toHaveCount(1);
  });
}
