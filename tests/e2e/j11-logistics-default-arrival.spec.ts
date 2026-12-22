import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { pickWorld3d } from "./helpers/world3d-input.ts";
import { expect, test, type Page } from "@playwright/test";
async function begin(page: Page, settling = false) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterBeijingFromHome(page);
  await expect(page.getByLabel("Nghề nghiệp")).toHaveValue("logistics");
  await expect(page.getByLabel("Hoàn cảnh khởi đầu")).toHaveValue("arrival");
  await page.getByLabel("Tên hiển thị").fill("Minh");
  if (settling)
    await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.getByRole("link", { name: "Vào LingoTrip Life" }).click();
}
const stage = (p: Page) => p.getByRole("region", { name: "Khu đi thử Life" });
const quest = (p: Page) =>
  p.getByRole("complementary", { name: "Nhiệm vụ hiện tại" });
async function pick(
  page: Page,
  mobile: boolean,
  world: string,
  target: string,
) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-world3d", world);
  await pickWorld3d(page, canvas, target, mobile);
}
test("default visitor follows the first-job directions from the airport to the actual salt-label exercise", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(360000);
  await begin(page);
  const canvas = stage(page).locator("canvas");
  const q = quest(page);
  const check = async (world: string, door: string) => {
    await expect(canvas).toHaveAttribute("data-world3d", world, {
      timeout: 60000,
    });
    const toggle = q.locator("summary");
    if (!isMobile) await toggle.scrollIntoViewIfNeeded();
    await expect(toggle).toBeInViewport();
    if ((await q.locator("details").getAttribute("open")) === null)
      await toggle.click();
    await page.screenshot({ path: info.outputPath(world + ".png") });
    const marker = {
      "pek-arrivals": "taxi",
      dongcheng: "to-hutong",
      hutong: "marketside",
      market: "sun",
    }[world];
    const map = page.getByRole("button", { name: /^Bản đồ:/u });
    await expect(
      map.locator(
        world === "market"
          ? '[data-market-objective="sun"]'
          : '[data-spatial-interior-objective="' + marker + '"]',
      ),
    ).toHaveCount(1);
    await expect(q).toContainText(door);
    await map.click();
    const expanded = page.getByRole("dialog", { name: /^Bản đồ:/u });
    await expect(
      expanded.locator("li").filter({ hasText: "Mục tiêu:" }),
    ).toContainText(world === "market" ? "Tôn Mỹ" : door);
    await expanded.getByRole("button", { name: /Đóng/u }).click();
    await expect(q.locator("p")).toContainText("Tôn Mỹ");
    if (isMobile) await toggle.click();
  };
  await check("pek-arrivals", "Đi taxi đến Đông Thành");
  await pick(page, isMobile, "pek-arrivals", "taxi");
  await check("dongcheng", "Vào ngõ Hutong");
  // Both the taxi rank and Hutong entrance are marked, but the north
  // sidewalk is on the other side of a wide street. Approach the crossing
  // using the on-screen road sign first.
  await pick(page, isMobile, "dongcheng", "walkway-guide");
  await page
    .getByRole("button", { name: "Đóng thẻ học" })
    .click({ timeout: 30000 });
  if (!isMobile) {
    // The desktop camera is lower/narrower. Cross the marked walkway to the
    // traffic board on the north side before looking for the Hutong doorway.
    await pick(page, false, "dongcheng", "traffic-info");
    await page
      .getByRole("button", { name: "Đóng thẻ học" })
      .click({ timeout: 30000 });
  }
  await pick(page, isMobile, "dongcheng", "to-hutong");
  await check("hutong", "Đi chợ địa phương");
  await pick(page, isMobile, "hutong", "marketside");
  await check("market", "Nhận yêu cầu đóng gói");
  await pick(page, isMobile, "market", "sun");
  const shop = page.getByRole("region", { name: "Thực hành logistics ở chợ" });
  await expect(shop).toContainText("Tôn Mỹ cần gửi một túi muối", {
    timeout: 30000,
  });
  await page.screenshot({ path: info.outputPath("market-job.png") });
  await shop.getByRole("button", { name: "Nhận yêu cầu đóng gói" }).click();
  await shop.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(q).toContainText("Chọn nhãn hàng");
  await expect(
    page.locator('[data-market-objective="packing-station"]').first(),
  ).toBeVisible();
  await pick(page, isMobile, "market", "packing-station");
  await expect(shop).toContainText("chọn nhãn tiếng Trung cho túi muối", {
    timeout: 30000,
  });
  await expect(shop.getByRole("button", { name: "盐" })).toBeInViewport();
  await shop.getByRole("button", { name: "白糖" }).click();
  await expect(shop.getByRole("status")).toContainText("đường trắng");
  await page.screenshot({ path: info.outputPath("retry-label.png") });
  await shop.getByRole("button", { name: "盐" }).click();
  await expect(shop).toContainText("mang túi đến bàn giao cho Tôn Mỹ");
});
test("settling logistics intro does not direct the player away from the market job toward reception", async ({
  page,
}) => {
  await begin(page, true);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
  await expect(quest(page)).toContainText("Về phố Đông Thành");
  await quest(page).locator("summary").click();
  await expect(quest(page).locator("p")).toBeVisible();
  await expect(quest(page).locator("p")).toContainText(
    "đến chợ nhận việc từ Tôn Mỹ",
  );
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  await menu.getByText("Gợi ý khu vực", { exact: true }).click();
  const intro = menu
    .locator("p")
    .filter({ hasText: "Bạn đang ở sảnh khách sạn." });
  await expect(intro).toBeVisible();
  await expect(intro).toContainText("chợ");
  await expect(intro).not.toContainText("quầy lễ tân");
});
