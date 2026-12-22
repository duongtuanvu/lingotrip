import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import {
  buildRelease,
  locatePointRelease,
  releaseInput,
} from "../../packages/language/release.ts";

test("the market vocabulary card plays the bundled recorded word at the chosen speed", async ({
  page,
}) => {
  const release = await buildRelease(releaseInput, new Date().toISOString());
  const records = locatePointRelease(
    release,
    "zh-Hans-CN",
    "market",
    "produce-sign",
  );
  expect(
    records.some(
      (r) =>
        r.kind === "audio" && r.payload.assetPath === "/audio/zh-cn/apple.mp3",
    ),
  ).toBe(true);
  await page.route("**/api/v1/language/**", (route) =>
    route.fulfill({
      json: { data: { version: release.version, records } },
      headers: { "Cache-Control": "no-store" },
    }),
  );
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    localStorage.setItem("lingotrip:experience:v1", "beijing");
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 5.3, y: 9.75 } }),
    );
  }, profile);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toHaveAttribute("data-scene", "market");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển khu rau quả", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("apple");
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card).toContainText("苹果");
  const media = card.locator('audio[src="/audio/zh-cn/apple.mp3"]');
  await expect(media).toHaveCount(1);
  const event = media.evaluate(
    (el: HTMLAudioElement) =>
      new Promise<{ rate: number; duration: number }>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("Recorded audio did not play")),
          7000,
        );
        el.addEventListener(
          "playing",
          () => {
            clearTimeout(timer);
            resolve({ rate: el.playbackRate, duration: el.duration });
          },
          { once: true },
        );
      }),
  );
  await card
    .getByRole("button", { name: "Nghe bản thu chậm", exact: true })
    .click();
  const result = await event;
  expect(result.rate).toBe(0.75);
  expect(result.duration).toBeGreaterThan(0.15);
  await expect(
    card.getByRole("button", { name: "Nghe bản thu chậm", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
