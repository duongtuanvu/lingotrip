import { expect, test, type Page } from "@playwright/test";
const game = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
async function travel(page: Page, name: string, to: string) {
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page.getByRole("button", { name, exact: true }).click();
  // The player walks the full physical route between portals; loading is not instant.
  await expect(game(page)).toHaveAttribute("data-world", to, {
    timeout: 15000,
  });
  await expect(game(page).locator("canvas")).toHaveAttribute("data-scene", to);
  await expect(game(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    [
      "hotel",
      "restaurant",
      "dongzhimen",
      "dongcheng",
      "convenience",
      "market",
      "hutong",
      "pek-arrivals",
      "beihai",
      "palace",
    ].includes(to)
      ? "layered"
      : "perspective",
  );
}
test("new explorer visits all ten Beijing areas, reads NPC role and keeps the kit on reload", async ({
  page,
}, info) => {
  test.setTimeout(150_000);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await expect(game(page)).toHaveAttribute("data-world", "pek-arrivals");
  await expect(game(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(page.getByRole("dialog")).toContainText("300 CNY trong game");
  await expect(page.getByRole("dialog")).toContainText("Hộ chiếu trong game");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Lý Mai", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Nhân viên sân bay");
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.screenshot({
    path: info.outputPath("airport.png"),
    fullPage: true,
  });
  for (const [gate, to] of [
    ["Xuống Airport Express", "dongzhimen"],
    ["Ra phố Đông Thành", "dongcheng"],
    ["Đến khách sạn", "hotel"],
    ["Về phố Đông Thành", "dongcheng"],
    ["Vào cửa hàng tiện lợi", "convenience"],
    ["Về phố Đông Thành", "dongcheng"],
    ["Vào ngõ Hutong", "hutong"],
    ["Ghé nhà hàng", "restaurant"],
    ["Về ngõ Hutong", "hutong"],
    ["Đi chợ địa phương", "market"],
    ["Về ngõ Hutong", "hutong"],
    ["Về phố Đông Thành", "dongcheng"],
    ["Đến công viên Bắc Hải", "beihai"],
    ["Đến khu Cố Cung", "palace"],
  ])
    await travel(page, gate, to);
  await page.screenshot({
    path: info.outputPath("palace.png"),
    fullPage: true,
  });
  await page.reload();
  await expect(game(page)).toHaveAttribute("data-world", "palace");
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await expect(page.getByText("Các khu ở Bắc Kinh (10/10)")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Sơ đồ kết nối 10 khu/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
