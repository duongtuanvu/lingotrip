import { expect, type Locator, type Page } from "@playwright/test";

// Read the visible frame's projected labels in CSS pixels, not the legacy
// isometric projection or backing-store pixels. Never click through HUD chrome.
async function projectedLabel(canvas: Locator, id: string) {
  return canvas.evaluate((el: HTMLCanvasElement, target) => {
    const p: [number, number] | undefined = JSON.parse(
      el.dataset.worldHits ?? "{}",
    )[target];
    if (!p) return null;
    const bounds = el.getBoundingClientRect();
    const x = bounds.left + p[0],
      y = bounds.top + p[1];
    return document.elementFromPoint(x, y) === el ? { x, y } : null;
  }, id);
}

export async function orbitWorld3d(
  page: Page,
  canvas: Locator,
  dx: number,
  mobile: boolean,
) {
  const start = await canvas.evaluate((el, delta) => {
    const b = el.getBoundingClientRect();
    for (const fraction of [0.62, 0.53, 0.4, 0.7]) {
      const x = b.left + b.width / 2 - delta / 2,
        y = b.top + b.height * fraction;
      if (
        document.elementFromPoint(x, y) === el &&
        document.elementFromPoint(x + delta, y) === el
      )
        return { x, y };
    }
    throw Error("No unobstructed camera drag on the visible canvas");
  }, dx);
  const { x, y } = start;
  const before = await canvas.getAttribute("data-world-yaw");
  if (mobile && page.context().browser()?.browserType().name() === "chromium") {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let step = 1; step <= 4; step++)
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + (dx * step) / 4, y }],
        });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 4 });
    await page.mouse.up();
  }
  await expect
    .poll(() => canvas.getAttribute("data-world-yaw"))
    .not.toBe(before);
}

export async function pickWorld3d(
  page: Page,
  canvas: Locator,
  id: string,
  mobile: boolean,
) {
  await expect(canvas).toHaveAttribute("data-world3d", /.+/, {
    timeout: 30000,
  });
  await canvas.scrollIntoViewIfNeeded();
  // Look around once, just as a player would. Never trigger application hooks or
  // teleport when a target cannot be seen from the current position.
  for (let turn = 0; turn <= 12; turn++) {
    const point = await projectedLabel(canvas, id);
    if (point) {
      if (mobile) await page.touchscreen.tap(point.x, point.y);
      else await page.mouse.click(point.x, point.y);
      return;
    }
    if (turn < 12) await orbitWorld3d(page, canvas, 77, mobile);
  }
  throw Error(
    `No visible, unobstructed 3D label for ${id} after one full orbit`,
  );
}
