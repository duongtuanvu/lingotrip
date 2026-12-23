import { expect, test } from "@playwright/test";
import {
  close,
  fixture,
  seed,
  stage,
  tap,
  walk,
} from "../fixtures/ux08-london-cafe.ts";

test("London café by default preserves Sam, the menu and takeaway cups", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(50_000);
  await seed(page, "london-cafe", { x: 5.55, y: 5.2 });
  await page.goto("/?londonCafe=legacy");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await page.goto("/?londonCafe=layered");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await page.goto("/?mode=travel");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  const out = process.env.LINGOTRIP_CAFE_EVIDENCE;
  if (out)
    await page.screenshot({
      path: out + "/" + (isMobile ? "375" : "desktop") + "-london-cafe.jpg",
      type: "jpeg",
      quality: 80,
    });
  await tap(page, isMobile, fixture("sam"), 43);
  const sam = page.getByRole("dialog", { name: "Sam", exact: true });
  await expect(sam).toBeVisible();
  await expect(sam).toContainText("Nhân viên quán cà phê");
  await expect(sam).toContainText("Would you like your coffee to take away?");
  await close(page);
  await walk(page, isMobile, { x: 4.2, y: 2.9 });
  await tap(page, isMobile, fixture("chalk-menu"), 46);
  await expect(
    page.getByRole("dialog", { name: "Bảng thực đơn", exact: true }),
  ).toBeVisible();
  await close(page);
  for (const p of [
    { x: 5.1, y: 4.4 },
    { x: 7.3, y: 5.15 },
    { x: 9.8, y: 4.7 },
  ])
    await walk(page, isMobile, p);
  await tap(page, isMobile, fixture("takeaway-cups"), 22);
  await expect(
    page.getByRole("dialog", { name: "Quầy cốc mang đi", exact: true }),
  ).toBeVisible();
});
