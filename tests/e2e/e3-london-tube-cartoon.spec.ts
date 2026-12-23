import { expect, test, type Page } from "@playwright/test";
import { canStand } from "../../packages/core/world.ts";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { londonTubePlatform } from "../../apps/web/src/london-tube-platform.ts";

const layout = londonTubePlatform(worldById.get("london-tube")!);
const world = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const e = (id: string) => layout.entities.find((item) => item.id === id)!;
async function seed(page: Page, position: { x: number; y: number }) {
  const profile = { ...fresh("london-tube"), position, name: "An Nhiên" };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    localStorage.setItem("lingotrip:experience:v1", "london");
    if (!localStorage.getItem("lingotrip:profile:v1:london"))
      localStorage.setItem("lingotrip:profile:v1:london", JSON.stringify(p));
  }, profile);
}
async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  offset = { x: 0, y: 0 },
) {
  const canvas = world(page).locator("canvas"),
    b = (await canvas.boundingBox())!,
    p = layerProject(point);
  const [cx, cy, z] = await Promise.all(
    ["x", "y", "zoom"].map(async (a) =>
      Number(await canvas.getAttribute("data-camera-" + a)),
    ),
  );
  const x = b.x + b.width / 2 + (p.x + offset.x - cx) * z,
    y = b.y + b.height / 2 + (p.y + offset.y - cy) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("Cartoon Tube preserves both fallbacks, a physical ticket machine, and the café exit", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(52_000);
  await seed(page, { x: 2.25, y: 7.1 });
  const stage = world(page),
    canvas = stage.locator("canvas");
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&londonTube=legacy",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute("data-london-tube-art", "cartoon");
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&londonTubeArt=original",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-london-tube-art", "cartoon");
  const flags = "/?mode=travel&view=classic&visual-style=cartoon";
  await page.goto(flags);
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-london-tube-art", "cartoon");
  await tap(page, isMobile, e("ticket-kiosk"), { x: 0, y: -29 });
  await expect(
    page.getByRole("dialog", { name: "Máy bán vé", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const approach = { x: 2.65, y: 7.65 };
  await tap(page, isMobile, approach);
  await expect
    .poll(async () => {
      const [x, y] = (await stage.getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(x - approach.x, y - approach.y);
    })
    .toBeLessThan(0.2);
  await tap(page, isMobile, e("to-cafe"), { x: -22, y: -44 });
  await expect(stage).toHaveAttribute("data-world", "london-cafe");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-london-tube-art", "cartoon");
  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "london-cafe");
});

test("Cartoon Tube retains Ellie, the way-out sign and the London guest", async ({
  page,
  isMobile,
}) => {
  await seed(page, { x: 6.75, y: 4.55 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const stage = world(page),
    canvas = stage.locator("canvas");
  await expect(stage).toHaveAttribute("data-world", "london-tube");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const out = process.env.LINGOTRIP_TUBE_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-tube-cartoon.jpg`,
      type: "jpeg",
      quality: 78,
    });
  await page
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page.getByRole("button", { name: "Ellie", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Ellie", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await tap(page, isMobile, e("way-out"), { x: -1, y: -41 });
  await expect(
    page.getByRole("dialog", { name: "Biển chỉ lối", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "london-tube");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});

test("Cartoon Tube saves recover from the rail area and reopen offline", async ({
  page,
}) => {
  test.setTimeout(55000);
  await seed(page, { x: 3, y: 2.5 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const stage = world(page),
    canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const landing = (await stage.getAttribute("data-position"))!;
  const [x, y] = landing.split(",").map(Number);
  expect(canStand(layout, { x, y })).toBe(true);
  expect(y).toBeGreaterThan(3.4);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-london-tube-art", "cartoon");
  await expect(stage).toHaveAttribute("data-position", landing);
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});
