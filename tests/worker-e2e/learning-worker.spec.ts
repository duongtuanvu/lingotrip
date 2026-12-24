import { test, expect, type Page } from "@playwright/test";

const scenes = [
  "courtyard",
  "station",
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

test("real Worker provides the 500 P2 terms across the 12 playable scenes", async ({
  request,
}) => {
  const all = new Set<string>();
  for (const scene of scenes) {
    const words = new Set<string>();
    let page: number | null = 0;
    let requests = 0;
    while (page !== null && requests++ < 10) {
      const response = await request.get(
        "/api/v1/language/zh-Hans-CN/" + scene + "?page=" + page,
      );
      expect(response.ok(), scene).toBe(true);
      const { data } = (await response.json()) as {
        data: { records: { kind: string; id: string }[]; next: number | null };
      };
      expect(data.records.length).toBeLessThanOrEqual(48);
      for (const term of data.records)
        if (term.kind === "vocabulary") words.add(term.id);
      page = data.next;
    }
    expect(page, scene).toBeNull();
    expect(words.size, scene).toBeGreaterThan(0);
    for (const word of words) all.add(word);
  }
  expect(all.size).toBe(500);
});

test("real Worker shows airport vocabulary, keeps a saved word, and explains alternate answers", async ({
  page,
}, info) => {
  await page.goto("/?mode=travel");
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

test("real Worker scopes to a hotspot and pages the cross-world public catalog", async ({
  request,
}) => {
  const base = "/api/v1/language/zh-Hans-CN/";
  const allScene = await (await request.get(base + "pek-arrivals")).json();
  const response = await request.get(base + "pek-arrivals?point=bags-info");
  expect(response.ok()).toBe(true);
  const point = (await response.json()).data.records;
  expect(point.length).toBeLessThan(allScene.data.records.length);
  expect(
    point.filter((r: { kind: string }) => r.kind === "lesson"),
  ).not.toHaveLength(0);
  const invalid = await request.get(base + "pek-arrivals?point=bad%20id");
  expect(invalid.status()).toBe(400);
  const seen = new Set<string>();
  let pages = 0;
  let next: number | null = 0;
  while (next !== null && pages++ < 100) {
    const res = await request.get(base + "catalog?page=" + next);
    expect(res.ok()).toBe(true);
    const { data } = await res.json();
    expect(data.records.length).toBeLessThanOrEqual(48);
    for (const v of data.records) if (v.kind === "vocabulary") seen.add(v.id);
    next = data.next;
  }
  expect(next).toBeNull();
  expect(seen.size).toBeGreaterThanOrEqual(71);
});

test("a word saved at the airport is available in the notebook after going to the metro", async ({
  page,
}) => {
  await page.goto("/?mode=travel");
  await openPoint(page, "Biển nhận hành lý");
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page
    .getByRole("button", { name: "Xuống Airport Express", exact: true })
    .click();
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-world",
    "dongzhimen",
  );
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page.getByRole("button", { name: /行李.*hành lý/ }).click();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("xíngli");
});

test("the airport quest accepts a verified alternate answer, never an ungraded one", async ({
  page,
}) => {
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  await quests.click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await local.getByRole("button", { name: "Nhận nhiệm vụ luyện câu" }).click();
  await close();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Lý Mai", exact: true }).click();
  const exercise = page.getByRole("region", { name: "Bài tập đã xuất bản" });
  const answer = exercise.getByRole("textbox", { name: "Câu trả lời" });
  const submit = exercise.getByRole("button", { name: "Kiểm tra câu trả lời" });
  await answer.fill("unrecognised");
  await submit.click();
  await expect(exercise).toContainText("Chưa chấm được");
  await answer.fill("请问，我在哪里可以取行李？");
  await submit.click();
  await expect(exercise).toContainText("cách diễn đạt khác");
  await close();
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close();
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});
