import { expect, test, type Locator } from "@playwright/test";

test("the same minimap tracks actual position, floor plan and reachable doors after walking into Store", async ({
  page,
  isMobile,
}, info) => {
  await page.goto("/");
  const world = page.locator("#world");
  const trigger = page.getByRole("button", { name: "Sơ đồ", exact: true });
  const panel = page.getByRole("region", { name: "Sơ đồ khu vực" });
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(panel).toBeHidden();

  const activate = (element: Locator) =>
    isMobile ? element.tap() : element.click();
  await activate(trigger);
  await expect(panel).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(
    panel.getByRole("button", { name: "Đóng sơ đồ khu vực" }),
  ).toBeFocused();
  const diagram = panel.locator("svg");
  await expect(diagram).toHaveAttribute("data-room", "street");
  await expect(diagram.locator(".minimap-walkable").first()).toHaveCount(1);
  await expect(
    panel
      .getByRole("listitem")
      .filter({ hasText: /cửa vào văn phòng logistics/i }),
  ).toBeVisible();
  await expect(panel.locator("#minimap-exits li[data-exit]")).toHaveCount(4);
  const player = diagram.locator("[data-minimap-player]");
  await expect(player).toHaveAttribute("cx", "7.25");
  await expect(player).toHaveAttribute("cy", "5.25");

  // Map is read-only and tracks genuine movement, not a simulated demo coordinate.
  await world.focus();
  await page.keyboard.down("ArrowUp");
  try {
    await expect(world).not.toHaveAttribute("data-position", "7.250,5.250");
  } finally {
    await page.keyboard.up("ArrowUp");
  }
  await expect
    .poll(async () => {
      const [x, y] = (await world.getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return (
        Math.abs(x - Number(await player.getAttribute("cx"))) +
        Math.abs(y - Number(await player.getAttribute("cy")))
      );
    })
    .toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("street-minimap.png") });

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await activate(page.getByRole("button", { name: "Quanh đây", exact: true }));
  await activate(
    page.getByRole("button", { name: "Đi qua: Cửa vào cửa hàng", exact: true }),
  );
  await expect(world).toHaveAttribute("data-room", "store", {
    timeout: 12_000,
  });
  await expect(world).toHaveAttribute("data-position", "6.550,1.660");

  await activate(trigger);
  await expect(diagram).toHaveAttribute("data-room", "store");
  await expect(player).toHaveAttribute("cx", "6.55");
  await expect(player).toHaveAttribute("cy", "1.66");
  await expect(panel.locator("#minimap-exits li[data-exit]")).toHaveCount(1);
  const storeExit = panel.getByText(/Cửa ra vỉa hè từ cửa hàng/);
  await storeExit.scrollIntoViewIfNeeded();
  await expect(storeExit).toBeInViewport({ ratio: 0.98 });
  await page.screenshot({ path: info.outputPath("store-minimap.png") });
});
