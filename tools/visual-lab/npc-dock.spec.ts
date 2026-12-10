import { selectHUDOption } from "./hud-test-controls.ts";
import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";
import { attendant } from "./workplace-attendant.ts";

test("click or touch the standing attendant, then learn a courteous reply", async ({
  page,
  baseURL,
  isMobile,
}, info) => {
  const outside: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().startsWith("http") &&
      new URL(r.url()).origin !== new URL(baseURL!).origin
    )
      outside.push(r.url());
  });
  await page.goto("/");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "workplace");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute(
    "data-floorplan",
    "workplace-logistics-v1",
  );
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /workplace-coordination-attendant/,
  );
  const dock = page.getByRole("region", { name: "Học từ qua vật thể" });
  await expect(dock).not.toBeVisible();
  const canvas = host.locator("canvas");
  const parse = (text: string): Point => {
    const [x, y] = text.split(",").map(Number);
    return { x, y };
  };
  const tap = async (world: Point, altitude = 0) => {
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const camera = parse((await host.getAttribute("data-camera"))!);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const point = project(world);
    const x = box.x + box.width / 2 + (point.x - camera.x) * zoom;
    const y = box.y + box.height / 2 + (point.y - altitude - camera.y) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const geometry = roomGeometry({
    ...rooms.workplace,
    props: [...rooms.workplace.props, attendant],
  });
  expect(
    geometry.entities.find((entity) => entity.id === attendant.id)?.kind,
  ).toBe("npc");
  expect(canStand(geometry, attendant.visualAnchor)).toBe(false);
  const trace = await host.evaluateHandle((el) => {
    const path: string[] = [];
    const observer = new MutationObserver(() => {
      const value = el.getAttribute("data-position");
      if (value && value !== path.at(-1)) path.push(value);
    });
    observer.observe(el, {
      attributes: true,
      attributeFilter: ["data-position"],
    });
    return { path, observer };
  });
  await tap(attendant.visualAnchor, 43);
  await expect(dock).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole("status")).toContainText(
    "trò chuyện với nhân viên điều phối",
  );
  const observed = await trace.evaluate(({ path, observer }) => {
    observer.disconnect();
    return path;
  });
  await trace.dispose();
  expect(observed.length).toBeGreaterThan(3);
  expect(observed.every((point) => canStand(geometry, parse(point)))).toBe(
    true,
  );
  await expect(host).not.toHaveAttribute("data-desk-action");
  await expect(dock).toContainText("请进！");
  await expect(dock).toContainText("Qǐng jìn! · Mời bạn vào!");
  await expect
    .poll(() =>
      dock
        .locator("img")
        .evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  const beforeChoices = await host.getAttribute("data-position");
  const originalZoom = await host.getAttribute("data-camera-zoom");
  const assertMobileComposition = async () => {
    if (!isMobile) return;
    await expect(host).toHaveAttribute("data-dialogue-camera", "framed");
    await expect
      .poll(async () => {
        const box = (await canvas.boundingBox())!;
        const panel = (await dock.boundingBox())!;
        const origin = parse((await host.getAttribute("data-camera"))!);
        const zoomValue = Number(await host.getAttribute("data-camera-zoom"));
        return [parse(beforeChoices!), attendant.visualAnchor].every((feet) => {
          const projected = project(feet);
          const x =
            box.x + box.width / 2 + (projected.x - origin.x) * zoomValue;
          const y =
            box.y + box.height / 2 + (projected.y - origin.y) * zoomValue;
          return (
            x > box.x + 20 &&
            x < box.x + box.width - 20 &&
            y + 10 < panel.y &&
            y - 85 * zoomValue > box.y + 8
          );
        });
      })
      .toBe(true);
    await expect(host).toHaveAttribute("data-camera-zoom", originalZoom!);
    await expect(host).toHaveAttribute("data-position", beforeChoices!);
  };
  await assertMobileComposition();
  if (isMobile) {
    for (const name of ["不客气", "谢谢"])
      await expect(dock.getByRole("button", { name })).toBeInViewport({
        ratio: 0.99,
      });
  }
  await page.screenshot({
    path: info.outputPath("workplace-npc-dialogue-initial.png"),
  });
  await dock.getByRole("button", { name: "不客气" }).click();
  await expect(dock).toContainText("Chưa đúng.");
  await dock.getByRole("button", { name: "谢谢" }).click();
  await expect(dock).toContainText("Đúng rồi!");
  await assertMobileComposition();
  await dock.getByText(/^Đúng rồi!/).scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("workplace-npc-dialogue-feedback.png"),
  });
  await dock.getByRole("button", { name: "Nghe phát âm" }).click();
  await expect(dock).toContainText("Đang phát từ 谢谢 (xièxie).");
  await expect(host).toHaveAttribute("data-position", beforeChoices!);
  await assertMobileComposition();
  const closeBounds = await dock
    .getByRole("button", { name: "Đóng" })
    .boundingBox();
  const dockBounds = await dock.boundingBox();
  expect(closeBounds).not.toBeNull();
  expect(dockBounds).not.toBeNull();
  expect(closeBounds!.y).toBeGreaterThanOrEqual(dockBounds!.y);
  expect(closeBounds!.y + closeBounds!.height).toBeLessThanOrEqual(
    dockBounds!.y + dockBounds!.height,
  );
  await page.screenshot({
    path: info.outputPath("workplace-npc-dialogue.png"),
  });
  if (isMobile) await dock.getByRole("button", { name: "Đóng" }).tap();
  else await page.keyboard.press("Escape");
  await expect(dock).not.toBeVisible();
  await expect(host).not.toHaveAttribute("data-dialogue-camera");
  await expect(host).toBeFocused();
  const departure = await host.getAttribute("data-position");
  await tap({ x: 7.05, y: 3.4 });
  await expect(host).not.toHaveAttribute("data-position", departure!);
  await expect(dock).not.toBeVisible();
  expect(outside).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
