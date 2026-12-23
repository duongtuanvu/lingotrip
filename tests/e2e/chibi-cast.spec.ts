import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { clickPerspectivePoint } from "./helpers/perspective-input.ts";
import { pickWorld3d } from "./helpers/world3d-input.ts";
import { fresh } from "../../packages/core/profile.ts";

const region = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });

test("the playable courtyard uses the Nam/Nữ cast and real world interactions", async ({
  page,
  isMobile,
}, info) => {
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, fresh("palace"));
  await page.goto("/?mode=travel&palace=legacy&beihai=legacy&view=classic");
  const stage = region(page);
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const profile = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  async function select(name: string, sprite: string) {
    await profile.click();
    await page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
    await expect(profile.locator("img")).toHaveAttribute("src", sprite);
  }
  await select("Nam", "/art/career/student-male.webp");
  await expect(canvas).toHaveAttribute("data-facing", "back");
  await stage.screenshot({ path: info.outputPath("palace-nam.png") });
  await select("Nữ", "/art/career/student-female.webp");
  await page.reload();
  await expect(profile.locator("img")).toHaveAttribute(
    "src",
    "/art/career/student-female.webp",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await stage.screenshot({ path: info.outputPath("palace-nu.png") });
  const before = await stage.getAttribute("data-position");
  if (isMobile) {
    // The old fractional tap landed on the gallery board at 375px.
    // The clear front tile sits in front of the props on the painted court.
    const tile = { x: 8, y: 13.55 };
    await clickPerspectivePoint(
      page,
      stage,
      worldById.get("palace")!,
      true,
      tile,
    );
    await expect
      .poll(async () => {
        const [x, y] = (await stage.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - tile.x, y - tile.y);
      })
      .toBeLessThan(0.25);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  } else {
    await page.keyboard.down("ArrowDown");
    try {
      await expect(canvas).toHaveAttribute("data-facing", "front");
      await expect(stage).not.toHaveAttribute("data-position", before!);
    } finally {
      await page.keyboard.up("ArrowDown");
    }
  }
  await expect(stage).not.toHaveAttribute("data-position", before!);

  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Hướng dẫn viên");
  await page.screenshot({ path: info.outputPath("palace-npc.png") });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();

  const map = page.getByRole("button", { name: "Bản đồ hành trình" });
  await map.click();
  await page
    .getByRole("button", { name: "Về công viên Bắc Hải", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "beihai");
  await expect(canvas).toHaveAttribute("data-scene", "beihai");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await map.click();
  await page
    .getByRole("button", { name: "Đến khu Cố Cung", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "palace");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Cố Cung still plays if its courtyard image is unavailable", async ({
  page,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.route("**/art/chibi/palace.webp", (route) => route.abort());
  // Force the actual classic art path whose failed image must fall back.
  await page.goto("/?mode=travel&view=classic&palace=legacy");
  await expect(region(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "isometric",
  );
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Hướng dẫn viên");
});

test("selecting the guide on the visible paving opens the existing interaction", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.goto("/?mode=travel");
  const canvas = region(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-world3d", "palace");
  await pickWorld3d(page, canvas, "xu", isMobile);
  await expect(
    page.getByRole("dialog", { name: "Hứa Lan", exact: true }),
  ).toContainText("Hướng dẫn viên", { timeout: 15_000 });
});

test("a second nearby-menu selection replaces an in-flight interaction", async ({
  page,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.goto("/?mode=travel");
  await expect(region(page).locator("canvas")).toHaveAttribute(
    "data-world3d",
    "palace",
  );
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Bàn mẫu gỗ, đá và kim loại", exact: true })
    .evaluate((button) => {
      if (!(button instanceof HTMLButtonElement))
        throw new Error("Expected a nearby-menu button");
      button.click();
      // The first frame starts the walk; the next opens the menu before arrival.
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLButtonElement>(
              'button[aria-label="Tương tác quanh đây"]',
            )
            ?.click(),
        ),
      );
    });
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Hứa Lan", exact: true }),
  ).toContainText("Hướng dẫn viên", { timeout: 15_000 });
});
