import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

test("walk the Hutong entry, north stalls and service edge without losing progression", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((seed) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
  }, profile);
  const roofs = page.waitForResponse(
    (response) =>
      response.url().endsWith("/art/market/distant-roofs-v1.webp") &&
      response.ok(),
  );
  await page.goto("/?layered=market&marketLayout=polish");
  await roofs;
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const out = process.env.LINGOTRIP_PERIMETER_EVIDENCE;
  const take = async (name: string) => {
    if (out)
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-${name}.jpg`,
        type: "jpeg",
        quality: 75,
      });
  };
  await take("entrance");
  for (const [name, capture] of [
    ["Sạp gạo, muối và đường", "north"],
    ["Sạp cà tím, cải bó xôi và cải thảo", "east"],
    ["Bàn đóng gói", "service"],
  ]) {
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await take(capture);
  }
  const position = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
      );
      return raw ? JSON.parse(raw).position : null;
    });
  const before = await position();
  expect(before.x).toBeGreaterThan(15);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect.poll(position).toEqual(before);
  await expect
    .poll(async () =>
      Math.abs(
        Number(await canvas.getAttribute("data-player-depth")) -
          layerProject(before).y -
          0.2,
      ),
    )
    .toBeLessThan(0.12);
});
