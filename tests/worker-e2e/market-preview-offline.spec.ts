import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("the cached market remains playable offline without showing an unverified published lesson", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(85_000);
  const profile = fresh("market");
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, profile);
  await page.goto("/?layered=market&marketLayout=polish&visual-style=classic");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  const approach = async (name: string) => {
    await stage
      .getByRole("button", { name: "Tương tác quanh đây", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Tương tác quanh đây" })
      .getByRole("button", { name, exact: true })
      .click();
    const open = page.getByRole("dialog", { name, exact: true });
    await expect(open).toBeVisible({ timeout: 14000 });
    return open;
  };
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  const live = await approach("Sạp trái cây");
  await expect(
    live.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("xiāngjiāo");
  await live.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(canvas).toHaveAttribute(
      "data-market-produce-texture",
      "market-produce-display-v1",
    );
    expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(stage.locator("[data-market-player]")).toHaveAttribute(
      "visibility",
      "visible",
    );
    const helper = await approach("Tiểu Hà");
    await expect(helper).toContainText(
      "Bạn hãy tìm chiếc túi giấy gần lối đi và mang nó về quầy giúp tôi nhé.",
    );
    const out = process.env.LINGOTRIP_OFFLINE_EVIDENCE;
    if (out)
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-market-offline.jpg`,
        type: "jpeg",
        quality: 76,
      });
    await helper.getByRole("button", { name: "Đóng", exact: true }).click();
    const offline = await approach("Sạp trái cây");
    await expect(
      offline.getByText(
        "Bạn đang ngoại tuyến. Hãy kết nối mạng để mở thẻ từ ở sạp trái cây.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      offline.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
    ).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
});
