import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

const preview = "/?layered=market&marketLayout=polish";
const coordinateKey = "lingotrip:preview:beijing:market-floor-position:v1";

test("default expanded floor moves to the east service counter and restores without replacing the old profile", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  const profile = fresh("market");
  profile.name = "Lữ khách Hà An";
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?mode=travel&view=classic");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  const initialCamera = Number(await canvas.getAttribute("data-camera-x"));
  const location = () =>
    page.evaluate((key) => {
      const record = localStorage.getItem(key);
      return record ? JSON.parse(record).position : null;
    }, coordinateKey);
  const box = (await canvas.boundingBox())!;
  const ground = layerProject({ x: 5.25, y: 9.75 });
  const cameraY = Number(await canvas.getAttribute("data-camera-y"));
  const zoom = Number(await canvas.getAttribute("data-camera-zoom"));
  const groundX = box.x + box.width / 2 + (ground.x - initialCamera) * zoom;
  const groundY = box.y + box.height / 2 + (ground.y - cameraY) * zoom;
  if (isMobile) await page.touchscreen.tap(groundX, groundY);
  else await page.mouse.click(groundX, groundY);
  await expect.poll(async () => (await location())?.x).toBeGreaterThan(4.6);
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  await nearby.click();
  await page.getByRole("button", { name: "Bàn đóng gói", exact: true }).click();
  const counter = page.getByRole("dialog", {
    name: "Bàn đóng gói",
    exact: true,
  });
  await expect(counter).toBeVisible();
  await expect.poll(async () => (await location())?.x).toBeGreaterThan(15);
  const far = await location();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect
    .poll(async () =>
      Math.abs(
        Number(await canvas.getAttribute("data-camera-x")) - initialCamera,
      ),
    )
    .toBeGreaterThan(70);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect.poll(location).toEqual(far);
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText(profile.name);
  const out = process.env.LINGOTRIP_FLOOR_EVIDENCE;
  if (out)
    await page.screenshot({
      path:
        out +
        (isMobile ? "/375-service-floor.jpg" : "/desktop-service-floor.jpg"),
      type: "jpeg",
      quality: 74,
    });
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("lingotrip:profile:v1") ?? "{}"),
  );
  expect((saved.profile ?? saved).position).toEqual(profile.position);
  await page.goto("/?mode=travel&view=classic&layered=market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-market-layout", "polish");
  await expect.poll(location).toEqual(far);
  // Roll back all the way to the legacy perspective, then resume the same
  // local expanded checkpoint. The 22 × 17 coordinate never enters the old profile.
  await page.goto("/?mode=travel&view=classic&market=legacy");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute("data-market-layout", "polish");
  await expect.poll(location).toEqual(far);
  await page.goto("/?mode=travel&view=classic");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect.poll(location).toEqual(far);
});

test("polished floor keeps the bag quest playable and exits to Hutong", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto(preview);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-market-layout",
    "polish",
  );
  const open = async (name: string) => {
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    return page.getByRole("dialog", { name, exact: true });
  };
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(await open("Tiểu Hà")).toContainText("tìm chiếc túi giấy");
  await close();
  await expect(await open("Túi giấy của quầy")).toContainText(
    "Bạn đã nhặt được",
  );
  await close();
  await page.reload();
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-market-layout",
    "polish",
  );
  await expect(await open("Tiểu Hà")).toContainText("Cảm ơn bạn");
  await close();
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await expect(stage.locator("canvas")).not.toHaveAttribute(
    "data-market-layout",
    "polish",
  );
});

test("polished floor remaps a dropped slip across reload and grants one receipt", async ({
  page,
}) => {
  test.setTimeout(55_000);
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto(preview);
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  const open = async (name: string) => {
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  };
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  await open("Cân ở quầy tính tiền");
  // The explicit painted-floor bookmark must not silently swap to Three
  // after the initial classic backing canvas has painted.
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  expect(await canvas.getAttribute("data-world3d")).toBeNull();
  await close();
  await page.reload();
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await open("Phiếu giao hàng bị rơi");
  await expect(page.getByRole("dialog")).toContainText("请交到打包处。");
  await close();
  await open("Bàn đóng gói");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("đã bàn giao phiếu");
  await close();
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Biên nhận giao phiếu", { exact: true }),
  ).toHaveCount(1);
});
