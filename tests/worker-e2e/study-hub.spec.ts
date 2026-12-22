import { test, expect } from "@playwright/test";
test("guest chooses language and studies published words, persists SRS and keeps language progress separate", async ({
  page,
}, info) => {
  test.setTimeout(150000);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hôm nay bạn muốn học gì?" }),
  ).toBeVisible();
  await expect(page.locator(".paths a")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("home.png") });
  const initial = await page.viewportSize();
  if (info.project.name === "mobile" && initial) {
    await page.setViewportSize({ width: 320, height: initial.height });
    await expect(page.locator(".paths")).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.setViewportSize(initial);
  }
  await page.getByRole("button", { name: "Tiếng Anh" }).click();
  await expect(page.locator(".worldpath")).toHaveAttribute(
    "href",
    "/?mode=life&destination=uk",
  );
  const released = page.waitForResponse(
    (r) => r.url().includes("/api/v1/language/en-GB/catalog") && r.ok(),
  );
  await page.locator(".wordpath").click();
  await released;
  await expect(page.locator(".flashheading")).toContainText("Tiếng Anh");
  await expect(page.locator(".hub-answer strong")).toHaveAttribute(
    "lang",
    "en-GB",
  );
  const first = (await page.locator(".hub-answer strong").innerText()).trim();
  expect(first.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Phát âm" }).click();
  await expect(page.locator(".hub-speaker button").first()).toBeVisible();
  await page.getByRole("button", { name: "Lật thẻ" }).click();
  await expect(page.locator(".hub-answer strong")).toHaveAttribute(
    "lang",
    "vi",
  );
  await expect(page.locator(".hub-answer>b")).toHaveText(first);
  await page.getByRole("button", { name: "Phát âm" }).click();
  await page.screenshot({ path: info.outputPath("flashcard-back.png") });
  await page.getByRole("button", { name: "Đã nhớ" }).click();
  await expect(page.locator(".flash-progress")).toContainText("Thẻ 2 /");
  const snapshot = await page.evaluate(() => ({
    london: JSON.parse(
      localStorage.getItem("lingotrip:review:v1:london") ?? "null",
    ),
    beijing: localStorage.getItem("lingotrip:review:v1"),
    profile: localStorage.getItem("lingotrip:life:character:v1:uk"),
  }));
  expect(Object.values(snapshot.london.entries)).toContainEqual(
    expect.objectContaining({ stage: 1 }),
  );
  expect(snapshot.beijing).toBeNull();
  expect(snapshot.profile).toBeNull();
  await page.reload();
  await expect(page.locator(".hub-answer strong")).not.toHaveText(first);
  await page.getByLabel("Thẻ ôn", { exact: true }).selectOption("due");
  await expect(
    page.getByRole("heading", { name: "Chưa có thẻ đến hạn" }),
  ).toBeVisible();
  await page.locator(".return").click();
  await page.getByRole("button", { name: "Tiếng Trung" }).click();
  await expect(page.locator(".worldpath")).toHaveAttribute(
    "href",
    "/?mode=life&destination=china",
  );
  await page.locator(".wordpath").click();
  await expect(page.locator(".hub-answer strong")).toHaveAttribute(
    "lang",
    "zh-Hans-CN",
    { timeout: 45000 },
  );
  const topics = await page
    .getByLabel("Chủ đề", { exact: true })
    .locator("option")
    .allTextContents();
  expect(topics.length).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Lật thẻ" }).click();
  await page.getByRole("button", { name: "Ôn lại" }).click();
  const latest = await page.evaluate(() => ({
    london: JSON.parse(
      localStorage.getItem("lingotrip:review:v1:london") ?? "null",
    ),
    beijing: JSON.parse(localStorage.getItem("lingotrip:review:v1") ?? "null"),
  }));
  expect(latest.london).toEqual(snapshot.london);
  expect(Object.values(latest.beijing.entries)).toContainEqual(
    expect.objectContaining({ stage: 0 }),
  );
  await page.locator(".return").click();
  await page.getByRole("button", { name: "Tiếng Hàn" }).click();
  await expect(page.locator(".worldpath")).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await expect(page.locator(".worldpath")).toContainText(
    "Chưa có thế giới ảo cho tiếng Hàn",
  );
  await expect(page.locator(".paths a[href]")).toHaveCount(1);
  await expect(page.locator(".wordpath")).toHaveAttribute(
    "href",
    "/?mode=flashcard&lang=ko",
  );
  const koResponse = page.waitForResponse(
    (r) => r.url().includes("/api/v1/language/ko-KR/catalog") && r.ok(),
  );
  await page.locator(".wordpath").click();
  await koResponse;
  await expect(page.locator(".flashheading")).toContainText("Tiếng Hàn");
  const koreanWord = page.locator(".hub-answer strong");
  await expect(koreanWord).toHaveAttribute("lang", "ko-KR");
  await expect(koreanWord).toHaveText(/[가-힣]/u);
  const firstKo = (await koreanWord.innerText()).trim();
  await page.getByRole("button", { name: "Lật thẻ" }).click();
  await expect(koreanWord).toHaveAttribute("lang", "vi");
  await expect(koreanWord).not.toHaveText(firstKo);
  await expect(page.locator(".hub-answer>b")).toHaveText(firstKo);
  await page.screenshot({ path: info.outputPath("korean-back.png") });
  await page.getByRole("button", { name: "Đã nhớ" }).click();
  await expect(page.locator(".flash-progress")).toContainText("Thẻ 2 /");
  await page.reload();
  await expect(koreanWord).toHaveAttribute("lang", "ko-KR");
  await expect(koreanWord).not.toHaveText(firstKo);
  const books = await page.evaluate(() =>
    [
      "lingotrip:review:v1",
      "lingotrip:review:v1:london",
      "lingotrip:review:v1:ko-KR",
    ].map((k) => JSON.parse(localStorage.getItem(k) ?? "null")),
  );
  expect(books[0]).toEqual(latest.beijing);
  expect(books[1]).toEqual(latest.london);
  expect(Object.values(books[2].entries)).toContainEqual(
    expect.objectContaining({ stage: 1 }),
  );
  await page.locator(".return").click();
  await expect(page.getByRole("button", { name: "Tiếng Hàn" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Tiếng Trung" }).click();
  await page.locator(".worldpath").click();
  await expect(page).toHaveURL(/mode=life&destination=china/);
  await expect(
    page.getByRole("heading", { name: "Studio nhân vật" }),
  ).toBeVisible({ timeout: 20000 });
  await expect(page.locator(".study-shell")).toHaveCount(0);
});
