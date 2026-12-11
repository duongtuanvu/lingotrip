import { expect, test, type Page } from "@playwright/test";
import { travelFromHotelToFreshMarket } from "./helpers/j11-logistics-route.ts";

const labels = {
  hotel: "Về phố Đông Thành",
  dongcheng: "Vào ngõ Hutong",
  hutong: "Đi chợ địa phương",
  market: "Nhận yêu cầu đóng gói",
};

async function create(page: Page, role: "logistics" | "hospitality") {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?life=create&destination=china");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An");
  await studio.getByLabel("Nghề nghiệp").selectOption(role);
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.goto("/?mode=life&life=walk&destination=china");
}

const quest = (page: Page) =>
  page.getByRole("complementary", { name: "Nhiệm vụ hiện tại" });

test("the first logistics commute names each real door until the market job takes over", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await create(page, "logistics");
  await travelFromHotelToFreshMarket(page, isMobile, async (world) => {
    const panel = quest(page);
    const toggle = panel.locator("summary");
    await expect(toggle).toContainText(labels[world]);
    // Desktop uses its original rail above the canvas. The preceding door
    // helper may scroll down to a waypoint; mobile must stay on-screen.
    if (!isMobile) await toggle.scrollIntoViewIfNeeded();
    await expect(toggle).toBeInViewport();
    if (world === "market") return;
    const box = (await toggle.boundingBox())!;
    const map = await page
      .getByRole("button", { name: /^Bản đồ:/u })
      .boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(map!.x);
    const collapsed =
      (await panel.locator("details").getAttribute("open")) === null;
    if (collapsed) await toggle.click();
    await expect(panel.locator("p")).toBeVisible();
    await expect(panel.locator("p")).toContainText(labels[world]);
    if (isMobile && world === "hutong")
      await page.screenshot({
        path: info.outputPath("hutong-first-commute.png"),
      });
    if (collapsed) await toggle.click();
  });

  // Merely passing the doors never accepts the job or creates a wage.
  const state = await page.evaluate(() => [
    localStorage.getItem("lingotrip:life:career:logistics:v2:china"),
    localStorage.getItem("lingotrip:life:wallet:v1:china"),
  ]);
  expect(state).toEqual([null, null]);
});

test("the hotel route does not send a receptionist to the market", async ({
  page,
}) => {
  await create(page, "hospitality");
  await expect(quest(page)).toContainText("Thực hành tại quầy lễ tân");
  await expect(quest(page)).not.toContainText(labels.hotel);
});

test("outside the first shift, the hotel does not advertise the commute", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "lingotrip:life:clock:v1:china",
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 720 },
      }),
    );
  });
  await create(page, "logistics");
  await expect(quest(page)).toContainText("Khám phá khu vực");
  await expect(quest(page)).not.toContainText(labels.hotel);
});
