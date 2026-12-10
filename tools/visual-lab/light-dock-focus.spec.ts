import { writeFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

function semantic(page: Page) {
  return {
    settings: page.getByRole("button", { name: "Cài đặt", exact: true }),
    props: page.getByRole("button", { name: "Quanh đây", exact: true }),
    minimap: page.getByRole("button", { name: "Sơ đồ", exact: true }),
    studio: page.getByRole("link", { name: "Mở Studio nhân vật" }),
    settingsPanel: page.getByRole("region", { name: "Cài đặt cảnh" }),
    propsPanel: page.getByRole("region", { name: "Đồ vật trong cảnh" }),
    dock: page.getByRole("region", { name: "Học từ qua vật thể" }),
    host: page.locator("#world"),
  };
}

async function walkToControl(page: Page, control: Locator, limit = 16) {
  for (let n = 0; n <= limit; n++) {
    if (await control.evaluate((e) => e === document.activeElement)) return n;
    await page.keyboard.press("Tab");
  }
  await expect(control).toBeFocused();
}

test("keyboard-only Vietnamese settings and nearby lesson, Escape and next Tab", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?sofa-study=1");
  const a = semantic(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(a.host).toHaveAttribute(
    "aria-label",
    "Khung cảnh thử nghiệm 2.5D",
  );
  await expect(a.host).toHaveAttribute("data-ready", "true");
  await page.keyboard.press("Tab");
  await expect(a.settings).toBeFocused();
  await page.keyboard.press("Enter");
  const closeSettings = a.settingsPanel.getByRole("button", {
    name: "Đóng cài đặt",
  });
  await expect(closeSettings).toBeFocused();
  const darkFocus = await closeSettings.evaluate((e) => ({
    color: getComputedStyle(e).outlineColor,
    adjacent: getComputedStyle(e.closest(".hud-panel")!).backgroundColor,
  }));
  const darkRatio = contrast(darkFocus.color, darkFocus.adjacent);
  await writeFile(
    info.outputPath("dark-focus-ring-measurement.json"),
    JSON.stringify({ ...darkFocus, ratio: darkRatio }, null, 2),
  );
  expect(darkFocus.color).toBe("rgb(163, 242, 214)");
  expect(darkRatio).toBeGreaterThanOrEqual(3);
  await expect(a.settings).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(
    a.settingsPanel.getByRole("combobox", { name: "Không gian" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(a.host).toHaveAttribute("data-room", "apartment");
  await page.keyboard.press("Tab");
  await expect(
    a.settingsPanel.getByRole("combobox", { name: "Màu mẫu" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(a.host).toHaveAttribute("data-style", "premium");
  await expect(a.host).toHaveAttribute(
    "data-rendered-assets",
    /apartment-sofa-calibrated/,
  );
  await page.screenshot({
    path: info.outputPath("keyboard-settings-focus.png"),
  });
  await page.keyboard.press("Escape");
  await expect(a.settingsPanel).toBeHidden();
  await expect(a.settings).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(a.props).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    a.propsPanel.getByRole("button", { name: "Đóng danh sách" }),
  ).toBeFocused();
  const target = a.propsPanel.getByRole("button", {
    name: "Đến gần: Ghế sofa",
    exact: true,
  });
  expect(await walkToControl(page, target)).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await expect(a.propsPanel).toBeHidden();
  await expect(a.dock).toBeVisible({ timeout: 12_000 });
  await expect(a.dock.getByRole("heading")).toBeFocused();
  const close = a.dock.getByRole("button", { name: "Đóng", exact: true });
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  const focus = await close.evaluate((e) => ({
    outline: getComputedStyle(e).outlineColor,
    width: getComputedStyle(e).outlineWidth,
    parentBackground: getComputedStyle(e.closest(".context-dock")!)
      .backgroundColor,
    offset: getComputedStyle(e).outlineOffset,
    focusVisible: e.matches(":focus-visible"),
  }));
  await info.attach("computed-focus-ring.json", {
    body: JSON.stringify(focus, null, 2),
    contentType: "application/json",
  });
  await page.screenshot({ path: info.outputPath("keyboard-lesson-focus.png") });
  await page.keyboard.press("Escape");
  await expect(a.dock).toBeHidden();
  await expect(a.props).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(a.minimap).toBeFocused();
  expect(focus.focusVisible).toBe(true);
  const ratio = contrast(focus.outline, focus.parentBackground);
  await writeFile(
    info.outputPath("focus-ring-measurement.json"),
    JSON.stringify({ ...focus, ratio }, null, 2),
  );
  expect
    .soft(ratio, "lesson close focus ring vs adjacent dock surface")
    .toBeGreaterThanOrEqual(3);
});

function contrast(foreground: string, background: string) {
  const luminance = (css: string) => {
    const parts = css
      .match(/[\d.]+/g)!
      .map(Number)
      .slice(0, 3)
      .map((v) => v / 255);
    const linear = parts.map((x) =>
      x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const a = luminance(foreground),
    b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
])
  test(`${viewport.width} touch accessible names, 44px targets, text contrast and reduced-motion sofa lesson`, async ({
    browser,
    baseURL,
  }, info) => {
    const ctx = await browser.newContext({
      viewport,
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    try {
      const page = await ctx.newPage();
      await page.goto(new URL("/?sofa-study=1", baseURL).href);
      const a = semantic(page);
      await expect(a.host).toHaveAttribute("data-ready", "true");
      const metrics: Array<Record<string, unknown>> = [];
      const qc = async (loc: Locator, name: string, needsTarget = true) => {
        await loc.scrollIntoViewIfNeeded();
        const m = await loc.evaluate((e) => {
          const s = getComputedStyle(e);
          const rect = e.getBoundingClientRect();
          let b = s.backgroundColor,
            parent = e.parentElement;
          while ((b === "rgba(0, 0, 0, 0)" || b === "transparent") && parent) {
            b = getComputedStyle(parent).backgroundColor;
            parent = parent.parentElement;
          }
          return {
            width: rect.width,
            height: rect.height,
            x: rect.left,
            right: rect.right,
            fg: s.color,
            bg: b,
          };
        });
        let ratio = contrast(m.fg, m.bg);
        metrics.push({ name, ...m, ratio });
        expect.soft(ratio, name + " text contrast").toBeGreaterThanOrEqual(4.5);
        if (needsTarget) {
          expect.soft(m.width, name + " width").toBeGreaterThanOrEqual(44);
          expect.soft(m.height, name + " height").toBeGreaterThanOrEqual(44);
        }
        expect.soft(m.x, name + " left").toBeGreaterThanOrEqual(0);
        expect
          .soft(m.right, name + " right")
          .toBeLessThanOrEqual(viewport.width + 0.1);
      };
      for (const [key, loc] of Object.entries({
        settings: a.settings,
        nearby: a.props,
        map: a.minimap,
        studio: a.studio,
      }))
        await qc(loc, key);
      await qc(page.locator(".hud-preview"), "preview label", false);
      await a.settings.tap();
      for (const name of [
        "Không gian",
        "Màu mẫu",
        "Ánh sáng",
        "Mức thu phóng",
        "Theo nhân vật",
      ])
        await qc(a.settingsPanel.getByRole("combobox", { name }), name);
      await a.settingsPanel
        .getByRole("combobox", { name: "Màu mẫu" })
        .selectOption("premium");
      await a.settingsPanel
        .getByRole("combobox", { name: "Không gian" })
        .selectOption("apartment");
      await expect(a.host).toHaveAttribute("data-style", "premium");
      await expect(a.host).toHaveAttribute("data-room", "apartment");
      const close = a.settingsPanel.getByRole("button", {
        name: "Đóng cài đặt",
      });
      await qc(close, "settings close");
      await page.screenshot({ path: info.outputPath("settings.png") });
      await close.tap();
      await expect(a.settings).toBeFocused();
      const position = await a.host.getAttribute("data-position");
      await a.props.tap();
      const attempt = a.propsPanel.getByRole("button", {
        name: "Thử ngồi trên ghế sofa",
      });
      await qc(attempt, "nearby opt-in sofa");
      await attempt.tap();
      await expect(page.getByRole("status")).toContainText(
        "Chế độ giảm chuyển động",
      );
      await expect(a.host).not.toHaveAttribute("data-sofa-action", /.+/u);
      await expect(a.host).toHaveAttribute("data-position", position!);
      await a.props.tap();
      await a.propsPanel
        .getByRole("button", { name: "Đến gần: Ghế sofa", exact: true })
        .tap();
      await expect(a.dock).toBeVisible({ timeout: 12_000 });
      await qc(a.dock.getByRole("heading"), "lesson heading", false);
      await qc(
        a.dock.getByRole("button", { name: "Đóng", exact: true }),
        "lesson close",
      );
      for (const item of await a.dock
        .locator(".context-dock__choices button")
        .all())
        await qc(item, "lesson choice " + (await item.innerText()));
      await expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(viewport.width);
      await writeFile(
        info.outputPath("measured-controls.json"),
        JSON.stringify(metrics, null, 2),
      );
      await info.attach("measured-controls.json", {
        body: JSON.stringify(metrics, null, 2),
        contentType: "application/json",
      });
      await page.screenshot({ path: info.outputPath("reduced-lesson.png") });
    } finally {
      await ctx.close();
    }
  });
