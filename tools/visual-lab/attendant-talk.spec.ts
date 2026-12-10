import { test, expect, type Page, type Locator } from "@playwright/test";
import { project } from "../../packages/core/world.ts";
import { selectHUDOption } from "./hud-test-controls.ts";
import { attendant } from "./workplace-attendant.ts";
async function enter(page: Page, flags: string) {
  await page.goto("/" + flags);
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "workplace");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-room", "workplace");
  await expect(world).toHaveAttribute("data-ready", "true");
  return world;
}
async function tapNPC(page: Page, world: Locator, isMobile: boolean) {
  const canvas = world.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const cam = (await world.getAttribute("data-camera"))!.split(",").map(Number);
  const zoom = Number(await world.getAttribute("data-camera-zoom"));
  const projected = project(attendant.visualAnchor);
  const x = bounds.x + bounds.width / 2 + (projected.x - cam[0]) * zoom;
  const y = bounds.y + bounds.height / 2 + (projected.y - 31 - cam[1]) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const dock = (page: Page) =>
  page.getByRole("region", { name: "Học từ qua vật thể" });
test("opening the original attendant dialogue cues one stationary talk, then restores idle", async ({
  page,
  isMobile,
}, info) => {
  const world = await enter(page, "?talk-study=1");
  const root = await world.getAttribute("data-attendant-talk-anchor");
  expect(root).toBeTruthy();
  await expect(world).not.toHaveAttribute("data-attendant-talk-frame", /.+/);
  let capture: Promise<Buffer> | undefined;
  await page.exposeFunction("captureTalkProof", () => {
    capture = page.screenshot({ path: info.outputPath("talk-during.png") });
    return capture.then(() => undefined);
  });
  await page.evaluate(() => {
    const node = document.querySelector<HTMLElement>("#world")!;
    const trace: string[] = [];
    (window as Window & { talkFrames?: string[] }).talkFrames = trace;
    const observer = new MutationObserver(() => {
      if (node.dataset.attendantTalkFrame) {
        trace.push(node.dataset.attendantTalkFrame);
        if (node.dataset.attendantTalkFrame === "3")
          void (
            window as Window & { captureTalkProof?: () => Promise<void> }
          ).captureTalkProof?.();
        if (node.dataset.attendantTalkFrame === "4") observer.disconnect();
      }
    });
    observer.observe(node, {
      attributes: true,
      attributeFilter: ["data-attendant-talk-frame"],
    });
  });
  await tapNPC(page, world, isMobile);
  await expect(dock(page)).toBeVisible({ timeout: 15000 });
  await expect(dock(page).getByRole("heading")).toBeFocused();
  if (isMobile)
    await expect(world).toHaveAttribute("data-dialogue-camera", "framed");
  const player = await world.getAttribute("data-position");
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as Window & { talkFrames?: string[] }).talkFrames,
      ),
    )
    .toEqual(["0", "1", "2", "3", "4"]);
  await expect(world).not.toHaveAttribute("data-attendant-talk-frame", /.+/);
  await expect.poll(() => Boolean(capture)).toBe(true);
  await capture;
  await expect(world).toHaveAttribute("data-attendant-talk-anchor", root!);
  await expect(world).toHaveAttribute("data-position", player!);
  await expect(dock(page)).toContainText("Mời bạn vào!");
  await page.screenshot({ path: info.outputPath("talk-settled.png") });
  if (isMobile)
    await dock(page).getByRole("button", { name: "Đóng", exact: true }).tap();
  else await page.keyboard.press("Escape");
  await expect(dock(page)).not.toBeVisible();
  await expect(world).toBeFocused();
  await expect(world).not.toHaveAttribute("data-dialogue-camera", /.+/);
  await tapNPC(page, world, isMobile);
  await expect(dock(page)).toBeVisible();
  await selectHUDOption(page, "#room", "street");
  await expect(world).toHaveAttribute("data-room", "street");
  await expect(world).not.toHaveAttribute("data-attendant-talk-frame", /.+/);
  await expect(world).not.toHaveAttribute("data-attendant-talk-anchor", /.+/);
  await expect(dock(page)).not.toBeVisible();
});
test("default does not request talk art; reduced preference preserves static dialogue", async ({
  page,
  isMobile,
}) => {
  const req: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("attendant-talk-")) req.push(r.url());
  });
  const world = await enter(page, "");
  await expect(world).not.toHaveAttribute("data-attendant-talk-anchor", /.+/);
  expect(req).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page, "?talk-study=1");
  await page.evaluate(() => {
    const node = document.querySelector<HTMLElement>("#world")!;
    const trace: string[] = [];
    (window as Window & { talkFrames?: string[] }).talkFrames = trace;
    new MutationObserver(() => {
      if (node.dataset.attendantTalkFrame)
        trace.push(node.dataset.attendantTalkFrame);
    }).observe(node, {
      attributes: true,
      attributeFilter: ["data-attendant-talk-frame"],
    });
  });
  await tapNPC(page, world, isMobile);
  await expect(dock(page)).toBeVisible({ timeout: 15000 });
  await expect(world).not.toHaveAttribute("data-attendant-talk-frame", /.+/);
  await dock(page).getByRole("button", { name: "谢谢", exact: true }).click();
  await expect(dock(page)).toContainText("Đúng rồi!");
  expect(
    await page.evaluate(
      () => (window as Window & { talkFrames?: string[] }).talkFrames,
    ),
  ).toEqual([]);
  expect(req.length).toBe(1);
});
