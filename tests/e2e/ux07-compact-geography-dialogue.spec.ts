import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const nearby = (page: Page) =>
  stage(page).getByRole("button", { name: "Tương tác quanh đây", exact: true });

test.use({ serviceWorkers: "block" });

async function loadWorld(
  page: Page,
  world: string,
  position: Point | undefined,
  query = "",
  renderer = "layered",
) {
  const profile = fresh(world);
  const london = world.startsWith("london-");
  profile.settings.reducedMotion = true;
  if (position) profile.position = position;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ profile, london }) => {
      localStorage.setItem(
        "lingotrip:experience:v1",
        london ? "london" : "beijing",
      );
      localStorage.setItem(
        "lingotrip:profile:v1" + (london ? ":london" : ""),
        JSON.stringify(profile),
      );
    },
    { profile, london },
  );
  await page.goto("/" + (query || "?mode=travel"));
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  await expect(canvas(page)).toHaveAttribute("data-renderer", renderer);
}

async function openPoint(page: Page, label: string, touch: boolean) {
  const launcher = nearby(page);
  if (touch) await launcher.tap();
  else await launcher.press("Enter");
  const list = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  // Small maps show every target without a search field.
  const item = list.getByRole("button", { name: label, exact: true });
  if (touch) await item.tap();
  else await item.press("Enter");
  return page.getByRole("dialog", { name: label, exact: true });
}

const shortPoints = [
  ["dongcheng", "Biển phố", { x: 7.25, y: 4.75 }],
  ["london-tube", "Biển chỉ lối", { x: 9.25, y: 8.32 }],
] as const;

for (const [world, label, position] of shortPoints) {
  test(
    world + " uses a compact panel for an ordinary offline object",
    async ({ page, context, isMobile }, info) => {
      await loadWorld(page, world, position);
      // These authored objects can publish multiple cards when online. Here we
      // prove the genuine disconnected, ordinary interaction, not a mock lesson.
      await context.setOffline(true);
      await expect
        .poll(() => page.evaluate(() => navigator.onLine))
        .toBe(false);
      const popup = await openPoint(page, label, isMobile);
      await expect(popup).toHaveClass("dialog-scene-compact");
      await expect(popup.getByRole("heading", { name: label })).toBeVisible();
      await expect(popup).toContainText(
        "Bạn đang ngoại tuyến. Hãy kết nối mạng để kiểm tra học liệu tại điểm này.",
      );
      const close = popup.getByRole("button", { name: "Đóng", exact: true });
      await expect(close).toBeFocused();
      const viewport = page.viewportSize()!;
      const bounds = (await popup.boundingBox())!;
      expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(
        viewport.height - 20,
      );
      expect(bounds.height).toBeLessThanOrEqual(viewport.height * 0.52 + 1);
      await expect(popup).toHaveCSS("animation-name", "none");
      const evidence = process.env.LINGOTRIP_COMPACT_GEOGRAPHY_EVIDENCE;
      if (evidence)
        await page.screenshot({
          path: evidence + "/" + info.project.name + "-" + world + ".jpg",
          quality: 80,
          type: "jpeg",
        });
      if (isMobile) await close.tap();
      else await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(nearby(page)).toBeFocused();
    },
  );
}

test("Dongcheng's bundled directions conversation retains its full panel", async ({
  page,
  isMobile,
}) => {
  await loadWorld(page, "dongcheng", { x: 7.25, y: 4.75 });
  const popup = await openPoint(page, "Lý Văn", isMobile);
  await expect(popup).toHaveClass("dialog-wide");
  await expect(
    popup.getByRole("button", { name: "Bắt đầu hội thoại" }),
  ).toBeVisible();
});

test("legacy Tube still opens its original ordinary-interaction layout", async ({
  page,
  context,
  isMobile,
}) => {
  await loadWorld(
    page,
    "london-tube",
    undefined,
    "?londonTube=legacy",
    "perspective",
  );
  await context.setOffline(true);
  const popup = await openPoint(page, "Biển chỉ lối", isMobile);
  await expect(popup).toHaveClass("dialog-wide");
  await expect(
    popup.getByRole("heading", { name: "Biển chỉ lối" }),
  ).toBeVisible();
});
