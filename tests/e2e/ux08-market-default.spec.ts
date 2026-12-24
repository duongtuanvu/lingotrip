import { expect, test } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("default expanded market keeps the real gate and old flags without experimental walking or lighting", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  const seed = fresh("market");
  seed.settings.reducedMotion = true;
  const world = designMarketFloor(worldById.get("market")!);
  const gate = world.entities.find((e) => e.id === "back-hutong")!;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, seed);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await page.goto("/?market=legacy&layered=market&marketLayout=polish");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await page.goto("/?layered=market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-market-layout", "polish");
  await page.goto("/?mode=travel");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect(canvas).not.toHaveAttribute("data-walk-lab", "side");
  await expect(canvas).not.toHaveAttribute("data-market-aisle-light", "baked");
  const out = process.env.LINGOTRIP_MARKET_DEFAULT_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-gate.jpg`,
      type: "jpeg",
      quality: 79,
    });
  const b = (await canvas.boundingBox())!;
  const p = layerProject(gate);
  const read = async (name: string) =>
    Number(await canvas.getAttribute("data-camera-" + name));
  const z = await read("zoom");
  const x = b.x + b.width / 2 + (p.x - (await read("x"))) * z;
  const y = b.y + b.height / 2 + (p.y - 74 - (await read("y"))) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "market");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
});

test("a carried legacy market bag migrates into the default floor and awards the postcard once", async ({
  page,
}) => {
  test.setTimeout(55_000);
  const seed = fresh("market");
  seed.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, seed);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  const approach = async (name: string) => {
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page
      .getByRole("dialog", { name: "Tương tác quanh đây" })
      .getByRole("button", { name, exact: true })
      .click();
    const point = page.getByRole("dialog", { name, exact: true });
    await expect(point).toBeVisible();
    return point;
  };
  await page.goto("/?market=legacy");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(await approach("Tiểu Hà")).toContainText(
    "tìm chiếc túi giấy gần lối đi",
  );
  await close();
  await page.getByRole("button", { name: "Nhiệm vụ", exact: true }).click();
  await page
    .getByRole("region", { name: "Nhiệm vụ quanh đây" })
    .getByRole("button", { name: "Nhận nhiệm vụ quanh đây" })
    .click();
  await close();
  await expect(await approach("Tiểu Hà")).toContainText("mang lại cho tôi");
  await close();
  await expect(await approach("Túi giấy của quầy")).toContainText(
    "Bạn đã nhặt được một chiếc túi giấy",
  );
  await close();
  await page.goto("/?mode=travel");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await page
    .getByRole("button", { name: "Túi đồ và hộ chiếu" })
    .first()
    .click();
  await expect(
    page.getByRole("dialog").getByText("Túi giấy của quầy", { exact: true }),
  ).toHaveCount(1);
  await close();
  await expect(await approach("Tiểu Hà")).toContainText(
    "Cảm ơn bạn đã mang chiếc túi giấy về quầy",
  );
  await close();
  await page.reload();
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await page
    .getByRole("button", { name: "Túi đồ và hộ chiếu" })
    .first()
    .click();
  const bag = page.getByRole("dialog");
  await expect(bag.getByText("Bưu thiếp khu phố", { exact: true })).toHaveCount(
    1,
  );
  await expect(bag.getByText("Túi giấy của quầy", { exact: true })).toHaveCount(
    0,
  );
  await close();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await page
    .getByRole("button", { name: "Túi đồ và hộ chiếu" })
    .first()
    .click();
  await expect(
    page.getByRole("dialog").getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});
