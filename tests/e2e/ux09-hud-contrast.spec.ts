import { expect, test, type Locator, type TestInfo } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

type Rgb = [number, number, number];
function opaqueRgb(color: string): Rgb {
  const match = color.match(/^rgba?\(([^)]+)\)$/);
  if (!match) throw new Error(`Not a measurable sRGB color: ${color}`);
  const [red, green, blue, alpha = 1] = match[1]!.split(",").map(Number);
  if (
    alpha !== 1 ||
    [red, green, blue].some(
      (value) => !Number.isFinite(value) || value! < 0 || value! > 255,
    )
  )
    throw new Error(`Not an opaque sRGB color: ${color}`);
  return [red!, green!, blue!];
}
function luminance(rgb: Rgb) {
  return rgb.reduce((total, byte, channel) => {
    const value = byte / 255;
    const linear =
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return total + [0.2126, 0.7152, 0.0722][channel]! * linear;
  }, 0);
}
function contrast(a: string, b: string) {
  const [lower, higher] = [a, b]
    .map((color) => luminance(opaqueRgb(color)))
    .sort((x, y) => x - y);
  return (higher! + 0.05) / (lower! + 0.05);
}
async function measured(
  info: TestInfo,
  target: string,
  foreground: string,
  background: string,
  minimum: number,
) {
  const ratio = contrast(foreground, background);
  await info.attach(target, {
    body: JSON.stringify({ foreground, background, ratio, minimum }),
    contentType: "application/json",
  });
  expect.soft(ratio, target).toBeGreaterThanOrEqual(minimum);
}
async function solidSurface(
  target: Locator,
  label: string,
  info: TestInfo,
  paint: "color" | "stroke" = "color",
) {
  await expect(target).toBeVisible();
  const colors = await target.evaluate((node, paint) => {
    const fg = getComputedStyle(node)[paint];
    for (
      let element: Element | null = node;
      element;
      element = element.parentElement
    ) {
      const style = getComputedStyle(element);
      if (style.backgroundImage !== "none" || style.opacity !== "1")
        throw new Error("Composite or textured background, outside this audit");
      if (style.backgroundColor !== "rgba(0, 0, 0, 0)")
        return { fg, bg: style.backgroundColor };
    }
    throw new Error("No effective solid background");
  }, paint);
  await measured(
    info,
    label,
    colors.fg,
    colors.bg,
    paint === "stroke" ? 3 : 4.5,
  );
}
test.beforeEach(async ({ page, isMobile }) => {
  const profile = fresh("market");
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, profile);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?mode=travel");
  await expect(page.getByRole("main")).toHaveAttribute("data-hud", "modern");
  expect(page.viewportSize()).toEqual(
    isMobile ? { width: 375, height: 812 } : { width: 1280, height: 720 },
  );
  await expect(
    page.getByRole("region", { name: "Thế giới trò chơi" }).locator("canvas"),
  ).toHaveAttribute("data-renderer", "layered");
});

test("measures solid text contrast on priority modern HUD and dialogue controls", async ({
  page,
  isMobile,
}, info) => {
  const nearby = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  await expect(nearby).toBeEnabled();
  await solidSurface(nearby.getByText("Quanh đây"), "nearby-action", info);
  if (isMobile) {
    const quick = page.locator("button.proximity-chip-inline");
    await solidSurface(
      quick.locator(".quick-action-copy > span"),
      "mobile-context-action",
      info,
    );
  }
  const ambient = page.getByRole("button", { name: "Âm nền", exact: true });
  await ambient.click();
  await expect(ambient).toHaveAttribute("aria-pressed", "true");
  if (isMobile) {
    await solidSurface(
      ambient.locator("svg"),
      "active-ambient-icon",
      info,
      "stroke",
    );
  } else {
    await solidSurface(
      ambient.getByText("Âm nền"),
      "active-ambient-text",
      info,
    );
  }
  await ambient.click();
  await expect(ambient).toHaveAttribute("aria-pressed", "false");
  await nearby.click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Tôn Mỹ" });
  await solidSurface(
    dialog.getByRole("button", { name: "Bắt đầu hội thoại" }),
    "vendor-primary-action",
    info,
  );
});

test("reduced-motion settings switch has a perceptible track and thumb in both states", async ({
  page,
}, info) => {
  await page.getByRole("button", { name: "Cài đặt", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Cài đặt chuyến đi" });
  const setting = dialog.getByRole("checkbox", { name: "Giảm chuyển động" });
  const before = async (state: string) => {
    const colors = await setting.evaluate((input) => {
      const style = getComputedStyle(input);
      const thumb = getComputedStyle(input, "::after");
      const panel = getComputedStyle(input.closest("dialog")!);
      if (
        [style, thumb, panel].some(
          (layer) => layer.backgroundImage !== "none" || layer.opacity !== "1",
        )
      )
        throw new Error("Switch background is not a measurable solid color");
      return {
        track: style.backgroundColor,
        thumb: thumb.backgroundColor,
        panel: panel.backgroundColor,
      };
    });
    await measured(info, state + "-thumb-track", colors.thumb, colors.track, 3);
    await measured(info, state + "-track-panel", colors.track, colors.panel, 3);
  };
  await expect(setting).not.toBeChecked();
  await before("off");
  await page.screenshot({ path: info.outputPath("settings-switch-off.png") });
  await setting.check();
  await expect(setting).toBeChecked();
  await expect(
    page.getByRole("region", { name: "Thế giới trò chơi" }),
  ).toHaveAttribute("data-still", "true");
  await before("on");
  await page.screenshot({ path: info.outputPath("settings-switch-on.png") });
});
