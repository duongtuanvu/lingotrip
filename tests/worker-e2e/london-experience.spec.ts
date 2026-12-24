import { expect, test, type Page } from "@playwright/test";

async function chooseExperience(page: Page, id: "beijing" | "london") {
  await page.getByRole("button", { name: "Cài đặt", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Ngôn ngữ và hành trình" })
    .selectOption(id);
}
async function openPoint(page: Page, name: string) {
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("London has real independent scenes, English lessons and separate progress", async ({
  page,
}, info) => {
  test.setTimeout(100_000);
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?mode=travel");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage).toHaveAttribute("data-world", "pek-arrivals");
  await openPoint(page, "Biển nhận hành lý");
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("行李");
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();

  await chooseExperience(page, "london");
  await expect(stage).toHaveAttribute("data-world", "london-tube");
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await expect(
    page.getByRole("button", { name: "Nhiệm vụ", exact: true }),
  ).toHaveCount(0);
  await stage.screenshot({ path: info.outputPath("london-tube.png") });
  await openPoint(page, "Máy bán vé");
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card).toContainText("single ticket");
  await expect(card.locator('[lang="en-GB"]').first()).toContainText(
    "single ticket",
  );
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();

  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /single ticket.*vé một chiều/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /行李.*hành lý/ })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Mở buổi ôn" }).click();
  await page
    .getByRole("group", { name: "Cách ôn" })
    .getByRole("button", { name: /^Dịch sang/ })
    .click();
  await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
  const round = page.getByRole("region", { name: "Bài ôn đang làm" });
  await expect(round).toContainText("từ tiếng Anh");
  await round
    .getByRole("button", { name: "single ticket", exact: true })
    .click();
  await expect(round.getByRole("status")).toContainText("Lần ôn tiếp theo");
  const data = await page.evaluate(() => ({
    en: JSON.parse(localStorage.getItem("lingotrip:review:v1:london") || "{}"),
    zh: localStorage.getItem("lingotrip:review:v1"),
  }));
  expect(data.en.entries["london-tube-single-ticket"].stage).toBe(1);
  expect(data.zh).toBeNull();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();

  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page
    .getByRole("button", { name: "Ra phố đến quán cà phê", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "london-cafe");
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "london-cafe",
  );
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await stage.screenshot({ path: info.outputPath("london-cafe.png") });
  await openPoint(page, "Sam");
  const exercise = page.getByRole("region", { name: "Bài tập đã xuất bản" });
  await exercise
    .getByRole("textbox", { name: "Câu trả lời" })
    .fill("I would like a cup of coffee with oat milk, please.");
  await exercise.getByRole("button", { name: "Kiểm tra câu trả lời" }).click();
  await expect(exercise.getByRole("status")).toContainText(
    "cách diễn đạt khác",
  );

  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "london-cafe");
  await chooseExperience(page, "beijing");
  await expect(stage).toHaveAttribute("data-world", "pek-arrivals");
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /行李.*hành lý/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /single ticket.*vé một chiều/i }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
