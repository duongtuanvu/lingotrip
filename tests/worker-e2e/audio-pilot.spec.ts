import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("the real game downloads and decodes the attributed Mandarin clip from its own origin", async ({
  page,
}) => {
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, fresh("market"));
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển khu rau quả", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("apple");
  const sound = page.locator("audio");
  await expect(sound).toHaveAttribute("src", "/audio/zh-cn/apple.mp3");
  const duration = await sound.evaluate(async (el: HTMLAudioElement) => {
    el.muted = true;
    await el.play();
    return el.duration;
  });
  expect(duration).toBeGreaterThan(0.8);
  expect(duration).toBeLessThan(2);
  const credits = await page.request.get("/audio/credits.html");
  expect(credits.ok()).toBe(true);
  expect(await credits.text()).toMatch(/Wei\s+Gao/u);
});
