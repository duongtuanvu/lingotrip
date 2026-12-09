import { expect, test } from "@playwright/test";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the opt-in layered market moves the camera on both axes and preserves a dynamic event and the legacy portal", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market&hutong=legacy");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const beforeX = await canvas.getAttribute("data-camera-x");
  const beforeY = await canvas.getAttribute("data-camera-y");
  const out = process.env.LINGOTRIP_LAYER_EVIDENCE;
  const who = isMobile ? "375" : "desktop";
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-start.jpg",
      type: "jpeg",
      quality: 65,
    });
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  async function visit(name: string) {
    await nearby.click();
    await page.getByRole("button", { name, exact: true }).click();
    return expect(
      page.getByRole("dialog", { name, exact: true }),
    ).toBeVisible();
  }
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  await visit("Bàn thử vị trái cây");
  await close();
  await expect(canvas).not.toHaveAttribute("data-camera-x", beforeX!);
  await expect(canvas).not.toHaveAttribute("data-camera-y", beforeY!);
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-other-aisle.jpg",
      type: "jpeg",
      quality: 65,
    });
  await visit("Thẻ thử trái cây");
  await expect(page.getByRole("dialog")).toContainText("một miếng trái cây");
  await close();
  await nearby.click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await nearby.click();
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await page.goto("/?market=legacy");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
});

test("layered player walks around a foreground stall and changes draw order", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const world = worldById.get("market")!;
  const profile = fresh("market");
  profile.position = { x: 3.05, y: 3.55 };
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (value) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value)),
    profile,
  );
  await page.goto("/?layered=market");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
  const depth = Number(await canvas.getAttribute("data-front-stall-depth"));
  expect(Number(await canvas.getAttribute("data-player-depth"))).toBeLessThan(
    depth,
  );
  const out = process.env.LINGOTRIP_DEPTH_EVIDENCE;
  const who = isMobile ? "375" : "desktop";
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-behind.jpg",
      type: "jpeg",
      quality: 70,
    });
  const box = (await canvas.boundingBox())!;
  const zoom = layerCamera(world, box, layerProject(profile.position)).zoom;
  const centerX = Number(await canvas.getAttribute("data-camera-x"));
  const centerY = Number(await canvas.getAttribute("data-camera-y"));
  const where = layerProject({ x: 4.7, y: 6.11 });
  const x = box.x + box.width / 2 + (where.x - centerX) * zoom;
  const y = box.y + box.height / 2 + (where.y - centerY) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-player-depth")))
    .toBeGreaterThan(depth + 20);
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-front.jpg",
      type: "jpeg",
      quality: 70,
    });
  await expect(stage).toHaveAttribute("data-world", "market");
});

test("layered market restores an old floor position and approaches the scale from its safe anchor", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const profile = fresh("market");
  profile.position = { x: 0.3, y: 3 };
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await expect(stage).not.toHaveAttribute("data-position", "0.30,3.00");
  await expect(
    page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
  ).toContainText("300 CNY");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Cân ở quầy tính tiền", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Cân ở quầy tính tiền",
    exact: true,
  });
  // Recovery starts far from the scale; wait for the real route to finish
  // instead of using the generic modal timeout as a travel-time requirement.
  await expect
    .poll(
      async () => {
        const location = (await stage.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(location[0] - 9.9, location[1] - 11.2);
      },
      { timeout: 12_000 },
    )
    .toBeLessThanOrEqual(0.18);
  await expect(dialog).toBeVisible();
});

test("actual layered produce art is used as a direct learning interaction", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const world = worldById.get("market")!;
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (value) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value)),
    profile,
  );
  const requests = new Set<string>();
  page.on("request", (req) => requests.add(new URL(req.url()).pathname));
  await page.goto("/?layered=market");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  for (const sprite of [
    "market-seasonal-crate",
    "market-aromatics-stand",
    "market-packing-table",
    "market-entrance",
  ])
    expect(requests.has("/art/" + sprite + ".svg")).toBeTruthy();
  expect(requests.has("/art/chibi/world/market.webp")).toBeFalsy();
  const box = (await canvas.boundingBox())!;
  const centerX = Number(await canvas.getAttribute("data-camera-x"));
  const centerY = Number(await canvas.getAttribute("data-camera-y"));
  const zoom = layerCamera(world, box, layerProject(profile.position)).zoom;
  const focus = layerProject(
    world.entities.find((item) => item.id === "seasonal-fruit")!,
  );
  const x = box.x + box.width / 2 + (focus.x - centerX) * zoom;
  const y = box.y + box.height / 2 + (focus.y - 20 - centerY) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(
    page.getByRole("dialog", { name: "Giỏ trái cây theo mùa", exact: true }),
  ).toBeVisible();
});

test("layered camera fits after resize and keeps the same scene and location", async ({
  page,
  isMobile,
}) => {
  const portrait = { width: 375, height: 812 };
  const landscape = { width: 1280, height: 800 };
  await page.setViewportSize(isMobile ? portrait : landscape);
  const profile = fresh("market");
  profile.settings.reducedMotion = false;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const firstZoom = await canvas.getAttribute("data-camera-zoom");
  await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
  const depthBefore = await canvas.getAttribute("data-player-depth");
  await page.setViewportSize(isMobile ? landscape : portrait);
  await expect(canvas).not.toHaveAttribute("data-camera-zoom", firstZoom!);
  await expect
    .poll(() =>
      canvas.evaluate((node: HTMLCanvasElement) =>
        Math.abs(node.width - (node.parentElement?.clientWidth ?? 0)),
      ),
    )
    .toBeLessThanOrEqual(1);
  await expect(canvas).toHaveAttribute("data-player-depth", depthBefore!);
  await expect(stage).toHaveAttribute("data-world", "market");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(isMobile ? landscape.width : portrait.width);
  await page.setViewportSize(isMobile ? portrait : landscape);
  await expect(canvas).toHaveAttribute("data-camera-zoom", firstZoom!);
  const out = process.env.LINGOTRIP_CAMERA_EVIDENCE;
  if (out)
    await page.screenshot({
      path: out + (isMobile ? "/375-refit.jpg" : "/desktop-refit.jpg"),
      type: "jpeg",
      quality: 65,
    });
});

for (const reducedMotion of [false, true]) {
  test(`chibi moves with ${reducedMotion ? "still reduced-motion pose" : "multiple real sprite frames"}`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    const world = worldById.get("market")!;
    const profile = fresh("market");
    profile.avatar = isMobile ? "traveler-female" : "traveler-male";
    profile.position = { x: 3.05, y: 3.55 };
    profile.settings.reducedMotion = reducedMotion;
    await page.addInitScript((value) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
    }, profile);
    await page.goto("/?layered=market");
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    const phases = await canvas.evaluateHandle((node) => {
      const seen = new Set<string>();
      const observer = new MutationObserver(() =>
        seen.add(node.getAttribute("data-player-pose") ?? ""),
      );
      observer.observe(node, {
        attributes: true,
        attributeFilter: ["data-player-pose"],
      });
      return seen;
    });
    const box = (await canvas.boundingBox())!;
    const zoom = layerCamera(world, box, layerProject(profile.position)).zoom;
    const cx = Number(await canvas.getAttribute("data-camera-x"));
    const cy = Number(await canvas.getAttribute("data-camera-y"));
    const depth = Number(await canvas.getAttribute("data-player-depth"));
    const to = layerProject({ x: 4.7, y: 6.11 });
    const x = box.x + box.width / 2 + (to.x - cx) * zoom;
    const y = box.y + box.height / 2 + (to.y - cy) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    const out = process.env.LINGOTRIP_WALK_EVIDENCE;
    if (!reducedMotion) {
      if (out) {
        await expect(canvas).toHaveAttribute("data-player-pose", /:\d/);
        await page.screenshot({
          path: out + (isMobile ? "/375-walk.jpg" : "/desktop-walk.jpg"),
          type: "jpeg",
          quality: 70,
        });
      }
      await expect
        .poll(() =>
          phases.evaluate(
            (set) => [...set].filter((p) => /^\d:\d$/.test(p)).length,
          ),
        )
        .toBeGreaterThanOrEqual(2);
    }
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-player-depth")))
      .toBeGreaterThan(depth + 30);
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    if (reducedMotion)
      expect(
        await phases.evaluate((set) => [...set].some((p) => /^\d:\d$/.test(p))),
      ).toBe(false);
  });
}

for (const reducedMotion of [false, true]) {
  test(`layered attendant keeps ${reducedMotion ? "still art with reduced motion" : "walk frames synchronized with its schedule"}`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    const profile = fresh("market");
    profile.position = { x: 7.4, y: 9.35 };
    profile.settings.reducedMotion = reducedMotion;
    await page.addInitScript((value) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
    }, profile);
    await page.goto("/?layered=market");
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-market-attendant-pose", "idle");
    const at = await canvas.getAttribute("data-market-attendant-position");
    const out = process.env.LINGOTRIP_NPC_EVIDENCE;
    const seen = await canvas.evaluateHandle((node) => {
      const frames = new Set<string>();
      new MutationObserver(() =>
        frames.add(node.getAttribute("data-market-attendant-pose") || ""),
      ).observe(node, {
        attributes: true,
        attributeFilter: ["data-market-attendant-pose"],
      });
      return frames;
    });
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-activity",
      "walking",
    );
    await expect(canvas).not.toHaveAttribute(
      "data-market-attendant-position",
      at!,
    );
    if (!reducedMotion) {
      await expect(canvas).toHaveAttribute(
        "data-market-attendant-pose",
        /^\d:\d$/,
      );
      if (out)
        await page.screenshot({
          path:
            out + (isMobile ? "/375-attendant.jpg" : "/desktop-attendant.jpg"),
          type: "jpeg",
          quality: 72,
        });
      await expect
        .poll(() =>
          seen.evaluate(
            (frames) => [...frames].filter((p) => /^\d:\d$/.test(p)).length,
          ),
        )
        .toBeGreaterThanOrEqual(2);
    }
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-activity",
      "resting",
    );
    await expect(canvas).toHaveAttribute("data-market-attendant-pose", "idle");
    if (reducedMotion)
      expect(
        await seen.evaluate((frames) =>
          [...frames].some((p) => /^\d:\d$/.test(p)),
        ),
      ).toBe(false);
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: "Lâm An", exact: true }).click();
    const dialogue = page.getByRole("dialog", { name: "Lâm An" });
    await expect(dialogue).toBeVisible();
    await expect(dialogue).toHaveClass("dialog-scene");
    expect(
      await dialogue.evaluate(
        (el) => getComputedStyle(el, "::backdrop").backdropFilter,
      ),
    ).toBe("none");
    const box = (await dialogue.boundingBox())!;
    expect(box.y).toBeGreaterThan((page.viewportSize()?.height ?? 0) / 2);
    const dialogueAt = await canvas.getAttribute(
      "data-market-attendant-position",
    );
    if (!reducedMotion) {
      if (out) {
        await expect(canvas).toHaveAttribute(
          "data-market-attendant-pose",
          "greet:1",
        );
        await page.screenshot({
          path:
            out + (isMobile ? "/375-greeting.jpg" : "/desktop-greeting.jpg"),
          type: "jpeg",
          quality: 72,
        });
      }
      await expect
        .poll(() => seen.evaluate((frames) => frames.has("greet:1")))
        .toBe(true);
    }
    await expect(canvas).toHaveAttribute("data-market-attendant-pose", "idle");
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-position",
      dialogueAt!,
    );
    if (reducedMotion)
      expect(
        await seen.evaluate((frames) =>
          [...frames].some((p) => p.startsWith("greet:")),
        ),
      ).toBe(false);
  });
}
