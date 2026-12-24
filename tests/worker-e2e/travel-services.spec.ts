import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [scene, prop, first, next, phrase] of [
  [
    "pek-arrivals",
    "Biển cửa lên máy bay",
    "dēngjī",
    "service-departure-gate",
    "cửa lên máy bay số 12",
  ],
  [
    "convenience",
    "Kệ đồ ăn và sữa",
    "fāngbiànmiàn",
    "service-cow-milk",
    "một chai sữa bò",
  ],
  [
    "hotel",
    "Kệ đồ dùng trong phòng",
    "máojīn",
    "service-slippers",
    "hai đôi dép",
  ],
]) {
  test("uses the travel service lesson in " + scene, async ({ page }) => {
    await page.addInitScript((p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    }, fresh(scene));
    await page.goto("/?mode=travel");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: prop, exact: true }).click();
    const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
    await expect(card).toContainText(first);
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(next);
    await expect(card).toContainText(phrase);
    if (scene === "convenience") {
      const clip = card.locator("audio");
      await expect(clip).toHaveAttribute("src", "/audio/zh-cn/cow-milk.mp3");
      const length = await clip.evaluate(async (audio: HTMLAudioElement) => {
        audio.muted = true;
        await audio.play();
        return audio.duration;
      });
      expect(length).toBeGreaterThan(0.8);
      expect(length).toBeLessThan(2.5);
    }
  });
}

test("Worker returns a next page for the large airport release and no mixed cursor", async ({
  request,
}) => {
  const route = "/api/v1/language/zh-Hans-CN/pek-arrivals";
  const first = await request.get(route);
  expect(first.ok()).toBe(true);
  const { data } = await first.json();
  expect(data.next).toBe(1);
  const next = await request.get(route + "?page=1");
  expect(next.ok()).toBe(true);
  const shown = (await next.json()).data.records;
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.length).toBeLessThanOrEqual(48);
  expect((await request.get(route + "?page=1&point=bags-info")).status()).toBe(
    400,
  );
});
