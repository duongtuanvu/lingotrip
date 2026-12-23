import { expect, test, type Page } from "@playwright/test";

async function openPractice(page: Page, mode: string) {
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page.getByRole("button", { name: "Mở buổi ôn" }).click();
  await page.getByRole("combobox", { name: "Cách ôn" }).selectOption(mode);
}

async function seedWords(page: Page, ids: string[]) {
  await page.addInitScript((terms) => {
    if (localStorage.getItem("lingotrip:vocab:v1")) return;
    localStorage.setItem(
      "lingotrip:vocab:v1",
      JSON.stringify(
        Object.fromEntries(
          terms.map((id) => [
            id,
            {
              id,
              seen: 1,
              saved: false,
              reviews: 0,
              mastered: false,
              lastSeen: Date.now(),
            },
          ]),
        ),
      ),
    );
  }, ids);
}

test("a word encountered in the real airport enters the review queue and keeps its schedule after reload", async ({
  page,
}, info) => {
  test.setTimeout(75_000);
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  // Selecting a point walks there and opens its dialog. The nearby action can
  // become visible mid-walk; clicking it would race the dialog opening.
  const dialog = page.getByRole("dialog", {
    name: "Biển nhận hành lý",
    exact: true,
  });
  await expect(dialog).toBeVisible({ timeout: 35_000 });
  const source = dialog.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(source).toContainText("行李", { timeout: 15_000 });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await openPractice(page, "flash");
  await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
  const round = page.getByRole("region", { name: "Bài ôn đang làm" });
  await expect(round).toContainText("行李");
  await round.getByRole("button", { name: "Lật thẻ xem nghĩa" }).click();
  await round.getByRole("button", { name: "Tôi nhớ được" }).click();
  await expect(round.getByRole("status")).toContainText("Lần ôn tiếp theo:");
  await page.screenshot({ path: info.outputPath("review.png") });
  await page.reload();
  await openPractice(page, "flash");
  await expect(
    page.getByText("Bạn đã ôn hết các từ tới hạn", { exact: false }),
  ).toBeVisible();
  const history = await page.evaluate(() => ({
    review: JSON.parse(localStorage.getItem("lingotrip:review:v1")!),
    old: JSON.parse(localStorage.getItem("lingotrip:vocab:v1")!),
  }));
  expect(history.review.entries.luggage.stage).toBe(1);
  expect(history.old.luggage.seen).toBe(1);
});

for (const [mode, answer] of [
  ["read", "quả táo"],
  ["translate", "苹果"],
  ["listen", "quả táo"],
  ["assemble", ""],
] as const) {
  test(
    "P5 reviews an available published word using " + mode,
    async ({ page }) => {
      await seedWords(page, ["apple"]);
      await page.goto("/?mode=travel");
      await openPractice(page, mode);
      await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
      const round = page.getByRole("region", { name: "Bài ôn đang làm" });
      if (mode === "assemble") {
        for (const piece of ["我想", "买", "两个苹果"])
          await round.getByRole("button", { name: piece, exact: true }).click();
        await round.getByRole("button", { name: "Kiểm tra thứ tự" }).click();
      } else {
        const pick = round.getByRole("button", { name: answer, exact: true });
        if (mode === "listen") {
          await expect(pick).toBeDisabled();
          const sound = round.locator("audio");
          await expect(sound).toHaveAttribute("src", "/audio/zh-cn/apple.mp3");
          const duration = await sound.evaluate(
            async (el: HTMLAudioElement) => {
              el.muted = true;
              await el.play();
              return el.duration;
            },
          );
          expect(duration).toBeGreaterThan(0.5);
        }
        await pick.click();
      }
      await expect(round.getByRole("status")).toContainText("Bạn đã nhớ đúng.");
      await expect(round.getByRole("status")).toContainText("Lần ôn tiếp theo");
    },
  );
}

test("situation practice does not complete tasks or start the review schedule", async ({
  page,
}) => {
  await page.goto("/?mode=travel");
  await openPractice(page, "story");
  await page
    .getByRole("combobox", { name: "Tình huống" })
    .selectOption("restaurant-order-v1");
  const story = page.getByRole("region", { name: "Gọi món tại quán ăn" });
  await story.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await story
    .getByRole("button", { name: /tôi muốn gọi một bát mì bò/i })
    .click();
  await story.getByRole("button", { name: /thêm một cốc trà nóng/i }).click();
  await expect(story.getByRole("heading")).toHaveText(
    "Bạn đã gọi mì bò và trà nóng",
  );
  expect(
    await page.evaluate(() => localStorage.getItem("lingotrip:review:v1")),
  ).toBeNull();
  expect(
    await page.evaluate(() => localStorage.getItem("lingotrip:quests:v1")),
  ).toBeNull();
});

test("a mistaken answer explains both words and schedules a short retry", async ({
  page,
}) => {
  await seedWords(page, ["apple"]);
  await page.goto("/?mode=travel");
  await openPractice(page, "read");
  await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
  const round = page.getByRole("region", { name: "Bài ôn đang làm" });
  await round
    .locator(".practice-choices button")
    .filter({ hasNotText: "quả táo" })
    .first()
    .click();
  await expect(round.getByRole("status")).toContainText("Bạn đã chọn");
  await expect(round.getByRole("status")).toContainText("nghĩa là “quả táo”");
  const entry = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("lingotrip:review:v1")!).entries.apple,
  );
  expect(entry.stage).toBe(0);
  expect(entry.due - Date.now()).toBeGreaterThan(9 * 60_000);
  expect(entry.due - Date.now()).toBeLessThanOrEqual(10 * 60_000);
});
