import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

async function voices(page: Page, local: boolean) {
  await page.addInitScript((localService) => {
    const spoken: Array<
      { text: string; name: string; rate: number } | "cancel"
    > = [];
    const update = () => {
      document.body.dataset.speech = JSON.stringify(spoken);
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          {
            lang: "zh-Hans-CN",
            localService: false,
            default: true,
            name: "Remote",
          },
          {
            lang: "zh-CN",
            localService,
            default: true,
            name: "Test local voice",
          },
          {
            lang: "zh-TW",
            localService: true,
            default: true,
            name: "Other locale",
          },
        ],
        speak: (u: SpeechSynthesisUtterance) => {
          spoken.push({
            text: u.text,
            name: u.voice?.name ?? "",
            rate: u.rate,
          });
          update();
        },
        cancel: () => {
          spoken.push("cancel");
          update();
        },
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
  }, local);
}

async function openApple(page: Page) {
  await page.addInitScript(
    (profile) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile)),
    fresh("market"),
  );
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển khu rau quả", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("apple");
}

test("verified word recording slows down, cedes playback to the sentence, and stops on close", async ({
  page,
}, info) => {
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 640 });
  await voices(page, true);
  await openApple(page);
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  const media = card.locator("audio");
  await expect(media).toHaveAttribute("src", "/audio/zh-cn/apple.mp3");
  await card.getByText("Luyện nghe câu ví dụ", { exact: true }).click();
  await card.getByRole("button", { name: "Nghe bản thu chậm" }).click();
  await expect
    .poll(() => media.evaluate((el: HTMLAudioElement) => el.playbackRate))
    .toBe(0.75);
  await expect
    .poll(() => media.evaluate((el: HTMLAudioElement) => el.duration))
    .toBeGreaterThan(0.5);
  await card
    .getByRole("button", { name: "Nghe chậm câu ví dụ", exact: true })
    .click();
  await expect
    .poll(() => media.evaluate((el: HTMLAudioElement) => el.paused))
    .toBe(true);
  await expect(page.locator("body")).toHaveAttribute(
    "data-speech",
    JSON.stringify([
      { text: "我想买两个苹果。", name: "Test local voice", rate: 0.72 },
    ]),
  );
  await page.screenshot({ path: info.outputPath("sentence-audio.png") });
  await card.getByText("Luyện nghe câu ví dụ", { exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-speech", /"cancel"/);
});

test("the real airport sample and branching lines use the same local locale and release old turns", async ({
  page,
}) => {
  await voices(page, true);
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Lý Mai", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Nghe đoạn hội thoại mẫu", { exact: true }).click();
  await dialog
    .getByRole("button", { name: "Nghe hội thoại mẫu", exact: true })
    .click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-speech",
    /请问，我可以在哪里取行李？.*行李转盘号码/u,
  );
  const card = dialog.getByRole("region", { name: "Hỏi nơi nhận hành lý" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card.getByText("Nghe lại lượt nói", { exact: true }).click();
  await card
    .getByRole("button", { name: "Nghe lời nhân vật", exact: true })
    .click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-speech",
    /"cancel".*您好，我可以帮您做什么？/u,
  );
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/i }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-speech",
    /"cancel"\]$/u,
  );
  await card.getByText("Nghe lại lượt nói", { exact: true }).click();
  await card
    .getByRole("button", { name: "Nghe câu bạn đã chọn", exact: true })
    .click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-speech",
    /"cancel",\{"text":"请问，我可以在哪里取行李？"/u,
  );
});

test("unavailable recordings and remote-only Mandarin voices fail without playing external speech", async ({
  page,
}) => {
  await voices(page, false);
  await page.route("**/audio/zh-cn/apple.mp3", (route) => route.abort());
  await openApple(page);
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await card.getByRole("button", { name: "Nghe tốc độ chuẩn" }).click();
  await expect(
    card.getByText("Bản thu chưa mở được.", { exact: false }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Nghe từ", exact: true }).click();
  await expect(
    card.getByText("Trình duyệt chưa tìm thấy giọng đọc phù hợp", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-speech", /.+/);
});
