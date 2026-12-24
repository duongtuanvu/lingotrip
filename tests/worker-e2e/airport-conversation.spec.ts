import { expect, test } from "@playwright/test";

test("airport conversation handles misunderstanding, two endings and reopening", async ({
  page,
}, info) => {
  if (info.project.name.includes("mobile"))
    await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?mode=travel");
  const openNpc = async () => {
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: "Lý Mai", exact: true }).click();
  };
  await openNpc();
  const card = page.getByRole("region", { name: "Hỏi nơi nhận hành lý" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await expect(card.getByRole("heading")).toBeFocused();
  await card.getByRole("button", { name: /tôi có thể mua vé máy bay/ }).click();
  await expect(card).toContainText(/nhân viên chưa biết bạn muốn lấy hành lý/i);
  await card.getByRole("button", { name: "Thử lại" }).click();
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/ }).click();
  const assist = card.getByRole("button", {
    name: /tra giúp tôi số băng chuyền/,
  });
  await expect(assist).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("airport-choices.png") });
  await card.getByRole("button", { name: /tôi sẽ đi xem màn hình/ }).click();
  await expect(card).toContainText("Bạn đã hỏi được cách tìm băng chuyền");
  await card.getByRole("button", { name: "Chơi lại hội thoại" }).click();
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/ }).click();
  await card
    .getByRole("button", { name: /tra giúp tôi số băng chuyền/ })
    .click();
  await expect(card).toContainText("Bạn đã nhờ nhân viên tra số băng chuyền");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await openNpc();
  await expect(
    card.getByRole("button", { name: "Bắt đầu hội thoại" }),
  ).toBeVisible();
  expect(
    await page.getByRole("dialog").evaluate((node) => node.scrollWidth),
  ).toBeLessThanOrEqual(
    await page.getByRole("dialog").evaluate((node) => node.clientWidth),
  );
});
