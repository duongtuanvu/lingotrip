import { expect, test, type Locator } from "@playwright/test";
import { selectHUDOption } from "./hud-test-controls.ts";

test("opens a separate sourced lesson at the real café counter and returns to the same interaction", async ({
  page,
  isMobile,
  baseURL,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().startsWith("http") &&
      new URL(r.url()).origin !== new URL(baseURL!).origin
    )
      requests.push(r.url());
  });
  const activate = (item: Locator) => (isMobile ? item.tap() : item.click());
  await page.goto("/");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "cafe");
  const world = page.locator("#world");
  const nearby = page.getByRole("button", { name: "Quanh đây", exact: true });
  await expect(world).toHaveAttribute("data-ready", "true");
  await activate(nearby);
  await activate(page.getByRole("button", { name: "Đến gần: Quầy gọi món" }));
  const dock = page.getByRole("region", { name: "Học từ qua vật thể" });
  await expect(dock).toBeVisible({ timeout: 12_000 });
  const quickAnswer = dock.getByRole("button", { name: "茶", exact: true });
  const parked = await world.getAttribute("data-position");
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh quầy gọi món",
  );
  await activate(quickAnswer);
  await expect(dock).toContainText("Đúng rồi! 茶");
  const open = dock.getByRole("button", { name: "Học sâu", exact: true });
  await activate(open);
  const title = dock.getByRole("heading", { name: "Học sâu · Gọi trà" });
  await expect(title).toBeFocused();
  await expect(quickAnswer).toHaveCount(0);
  await expect(dock).toContainText("我想点一杯热红茶。");
  await expect(dock).toContainText("Wǒ xiǎng diǎn yì bēi rè hóngchá.");
  await expect(dock).toContainText("Tôi muốn gọi một tách hồng trà nóng.");
  await expect(dock).toContainText("Họ nên nói câu tiếng Trung nào?");
  await page.screenshot({ path: info.outputPath("tea-deep-example.png") });

  await activate(
    dock.getByRole("button", { name: "我想点一杯热红茶。", exact: true }),
  );
  await expect(dock.getByRole("status")).toContainText("Chưa đúng");
  await activate(
    dock.getByRole("button", { name: "我们想点两杯绿茶。", exact: true }),
  );
  await expect(dock.getByRole("status")).toContainText("Đúng rồi!");
  await expect(dock.getByRole("status")).toContainText(
    "Wǒmen xiǎng diǎn liǎng bēi lǜchá.",
  );
  const back = dock.getByRole("button", { name: "Về quầy trà", exact: true });
  await expect(back).toBeVisible();
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(world).toHaveAttribute("data-position", parked!);
  await page.screenshot({ path: info.outputPath("tea-deep-feedback.png") });
  if (isMobile) await activate(back);
  else await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(quickAnswer).toBeVisible();
  await expect(dock).toContainText("Đúng rồi! 茶");
  await expect(world).toHaveAttribute("data-position", parked!);
  await expect(world).toHaveAttribute("data-room", "cafe");
  await activate(open);
  await expect(dock.getByRole("status")).toBeEmpty();
  await activate(back);
  await activate(dock.getByRole("button", { name: "Đóng", exact: true }));
  await expect(dock).not.toBeVisible();
  await expect(nearby).toBeFocused();
  await expect(world).toHaveAttribute("data-position", parked!);
  expect(requests).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
