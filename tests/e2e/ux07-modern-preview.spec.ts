import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worlds } from "../../packages/core/content.ts";

test("modern HUD is the default and keeps the layered market controls accessible", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    profile,
  );
  const flags = "/?layered=market&marketLayout=polish&marketLight=aisle";
  await page.goto(flags + "&hud=legacy");
  await expect(page.locator("main.app")).not.toHaveAttribute(
    "data-hud",
    "modern",
  );
  await page.goto(flags);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-market-actor-feet",
    /^[12]$/,
  );
  await expect(
    page.getByRole("heading", { name: "Chợ khu phố", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Bản đồ hành trình", exact: true }),
  ).toBeVisible();
  const nearby = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  await expect(nearby).toContainText("Quanh đây");
  expect(
    await nearby.evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const dir = process.env.LINGOTRIP_HOTEL_EVIDENCE;
  if (dir)
    await page.screenshot({
      path: `${dir}/${isMobile ? "375" : "desktop"}-modern-market.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await nearby.click();
  await expect(
    page.getByRole("dialog", { name: "Tương tác quanh đây" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
});

for (const world of worlds) {
  test(`default HUD · ${world.id}`, async ({ page, isMobile }) => {
    const flat = fresh(world.id);
    flat.name = "An Nhiên";
    flat.settings.reducedMotion = true;
    const experience = world.id.startsWith("london-") ? "london" : "beijing";
    await page.addInitScript(
      ({ flat, experience }) => {
        localStorage.setItem("lingotrip:experience:v1", experience);
        const suffix = experience === "beijing" ? "" : ":london";
        localStorage.setItem(
          "lingotrip:profile:v1" + suffix,
          JSON.stringify(flat),
        );
      },
      { flat, experience },
    );
    await page.goto("/?mode=travel");
    const app = page.locator("main.app");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    const profile = page.getByRole("button", { name: "Hồ sơ lữ khách" });
    const map = page.getByRole("button", { name: "Bản đồ hành trình" });
    const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
    await expect(app).toHaveAttribute("data-hud", "modern");
    await expect(stage).toHaveAttribute("data-world", world.id);
    await expect(stage.locator("canvas")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: world.title, exact: true }),
    ).toBeVisible();
    await expect(profile).toContainText("An Nhiên");
    await expect(map).toBeVisible();
    await expect(nearby).toBeEnabled();
    await expect(nearby).toHaveText("Quanh đây");
    expect(
      await nearby.evaluate((node) => node.getBoundingClientRect().height),
    ).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    const dir = process.env.LINGOTRIP_HOTEL_EVIDENCE;
    if (
      dir &&
      ["pek-arrivals", "london-cafe", "london-tube"].includes(world.id)
    )
      await page.screenshot({
        path: `${dir}/${isMobile ? "375" : "desktop"}-${world.id}-hud.jpg`,
        type: "jpeg",
        quality: 76,
      });
    await nearby.click();
    await expect(
      page.getByRole("dialog", { name: "Tương tác quanh đây" }),
    ).toBeVisible();
  });
}
