import { test, expect, type Page } from "@playwright/test";

const scenes = [
  "pek-arrivals",
  "dongzhimen",
  "dongcheng",
  "hutong",
  "hotel",
  "restaurant",
  "market",
  "convenience",
  "beihai",
  "palace",
];
async function openPoint(page: Page, name: string) {
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click({
    timeout: 15_000,
  });
  await page.getByRole("button", { name, exact: true }).click();
}

test("real Worker provides the 77 P2 terms across all ten Beijing scenes", async ({
  request,
}) => {
  const all = new Set<string>();
  for (const scene of scenes) {
    const response = await request.get("/api/v1/language/zh-Hans-CN/" + scene);
    expect(response.ok(), scene).toBe(true);
    const {
      data: { records },
    } = (await response.json()) as {
      data: { records: { kind: string; id: string }[] };
    };
    const words = records.filter((r) => r.kind === "vocabulary");
    expect(words.length, scene).toBeGreaterThan(0);
    for (const word of words) all.add(word.id);
  }
  expect(all.size).toBe(77);
});

test("real Worker shows airport vocabulary, keeps a saved word, and explains alternate answers", async ({
  page,
}, info) => {
  await page.goto("/");
  await openPoint(page, "Biển nhận hành lý");
  const word = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(word.getByText("xíngli", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await openPoint(page, "Lý Mai");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(
    "Xin hỏi, tôi có thể lấy hành lý ở đâu ạ?",
  );
  const exercise = page.getByRole("region", { name: "Bài tập đã xuất bản" });
  await exercise
    .getByRole("textbox", { name: "Câu trả lời" })
    .fill("请问，我在哪里可以取行李？");
  await exercise.getByRole("button", { name: "Kiểm tra câu trả lời" }).click();
  await expect(exercise.getByRole("status")).toContainText(
    "cách diễn đạt khác",
  );
  await expect(exercise).toContainText("Cụm 取行李 có nghĩa là lấy hành lý.");
  await page.screenshot({
    path: info.outputPath("airport-lesson.png"),
    fullPage: true,
  });
  await page.reload();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Lọc từ đã gặp" })
    .selectOption("saved");
  await expect(
    page.getByRole("button", { name: /行李.*hành lý/ }),
  ).toBeVisible();
});
