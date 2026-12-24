import { expect, test, type Page } from "@playwright/test";

const modes = {
  flash: "Thẻ ghi nhớ",
  read: "Đọc và chọn nghĩa",
  listen: "Nghe và chọn nghĩa",
  translate: "Dịch sang tiếng Trung",
  assemble: "Xếp câu tiếng Trung",
  story: "Luyện theo tình huống",
};

async function openPractice(page: Page, mode: keyof typeof modes) {
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page.getByRole("button", { name: "Mở buổi ôn" }).click();
  const choice = page
    .getByRole("group", { name: "Cách ôn" })
    .getByRole("button", { name: modes[mode], exact: true });
  await choice.click();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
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
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("行李");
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

async function switchApp(page: Page) {
  await page.evaluate(async () => {
    let state: DocumentVisibilityState = "hidden";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => state,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((done) => setTimeout(done, 200));
    state = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

test("a graded flashcard can continue after switching apps and losing the network", async ({
  page,
  context,
}) => {
  await seedWords(page, ["apple", "hotel", "tea"]);
  await page.goto("/?mode=travel");
  await openPractice(page, "flash");
  await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
  const round = page.getByRole("region", { name: "Bài ôn đang làm" });
  const stats = page.locator(".practice-stats");
  await round.getByRole("button", { name: "Lật thẻ xem nghĩa" }).click();
  // Leaving before grading keeps the revealed card.
  const checked = page.waitForResponse((r) => r.url().includes("/catalog"));
  await switchApp(page);
  await checked;
  await round.getByRole("button", { name: "Tôi nhớ được" }).click();
  await expect(round.getByRole("status")).toContainText("Bạn đã nhớ đúng.");

  await switchApp(page);
  await expect(round.getByRole("status")).toContainText("Lần ôn tiếp theo:");
  await context.setOffline(true);
  await expect(page.getByText("Buổi ôn dùng những từ đã lưu")).toBeVisible();
  await expect(round.getByRole("status")).toContainText("Lần ôn tiếp theo:");
  await round.getByRole("button", { name: "Tiếp tục ôn" }).click();
  await expect(round.getByRole("status")).toHaveCount(0);
  await round.getByRole("button", { name: "Lật thẻ xem nghĩa" }).click();
  await round.getByRole("button", { name: "Tôi cần ôn lại" }).click();
  await expect(stats).toContainText("2 lượt ôn trong phiên");
  await context.setOffline(false);
  await expect(page.getByText("Buổi ôn dùng những từ đã lưu")).toHaveCount(0);
  await round.getByRole("button", { name: "Tiếp tục ôn" }).click();
  await expect(
    round.getByRole("button", { name: "Lật thẻ xem nghĩa" }),
  ).toBeVisible();
});

test("words met online can be reviewed offline, and a first visit offline explains what to do", async ({
  page,
  context,
}) => {
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("行李");
  await context.setOffline(true);
  // A lesson at a map point is still checked online before it is shown.
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /行李.*hành lý/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mở buổi ôn" }).click();
  await page.getByRole("button", { name: "Ôn từ tới hạn" }).click();
  await expect(
    page.getByRole("region", { name: "Bài ôn đang làm" }),
  ).toContainText("行李");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.evaluate(() => localStorage.removeItem("lingotrip:words:v1"));
  await openPractice(page, "flash");
  await expect(page.getByText("thiết bị chưa lưu từ nào để ôn")).toBeVisible();
});
