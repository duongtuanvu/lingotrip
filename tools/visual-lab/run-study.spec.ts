import { test, expect, type Locator, type Page } from "@playwright/test";
const flags = "/?park-study=1&run-study=1";
const touch = (l: Locator, isMobile: boolean) =>
  isMobile ? l.tap() : l.click();
async function action(page: Page, isMobile: boolean, name: string) {
  await touch(
    page.getByRole("button", { name: "Quanh đây", exact: true }),
    isMobile,
  );
  await touch(page.getByRole("button", { name, exact: true }), isMobile);
}
test("actual park walk and SW run use one fixed reachable lane, then stop", async ({
  page,
  isMobile,
}, info) => {
  await page.goto(flags);
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-room", "park");
  await expect(world).toHaveAttribute("data-ready", "true");
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("lane-ready.png") });
  await action(page, isMobile, "Đi bộ trên đoạn thử");
  await expect(world).toHaveAttribute("data-lane-mode", "walk");
  await expect(world).toHaveAttribute("data-lane-result", "finished", {
    timeout: 20000,
  });
  const end = await world.getAttribute("data-position");
  expect(end).toBe("7.550,4.860");
  await action(page, isMobile, "Chạy trên đoạn thử");
  await expect(world).toHaveAttribute("data-lane-phase", "move", {
    timeout: 15000,
  });
  await expect(world).toHaveAttribute("data-lane-frame", /[0-9]/);
  const mid = await world.getAttribute("data-position");
  expect(Number(mid?.split(",")[1])).toBeLessThan(4.86);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("lane-running.png") });
  await expect(world).toHaveAttribute("data-lane-result", "finished", {
    timeout: 15000,
  });
  await expect(world).toHaveAttribute("data-position", end!);
  await expect(world).not.toHaveAttribute("data-lane-phase", /.+/);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("lane-stopped.png") });
});
test("cancel leaves the real actor at current lane point", async ({
  page,
  isMobile,
}) => {
  await page.goto(flags);
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-ready", "true");
  await action(page, isMobile, "Chạy trên đoạn thử");
  await expect(world).toHaveAttribute("data-lane-phase", "move", {
    timeout: 15000,
  });
  await action(page, isMobile, "Dừng ở vị trí hiện tại");
  await expect(world).toHaveAttribute("data-lane-result", "cancelled");
  const stopped = await world.getAttribute("data-position");
  expect(stopped).not.toBe("7.550,4.860");
  expect(stopped).not.toBe("1.370,6.530");
  await expect(world).toHaveAttribute("data-position", stopped!);
  await expect(world).not.toHaveAttribute("data-lane-frame", /.+/);
});
test("default never fetches run artwork; reduced-motion does not run", async ({
  page,
  isMobile,
}) => {
  const runRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("adult-run-sw-")) runRequests.push(r.url());
  });
  await page.goto("/?park-study=1");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-ready", "true");
  expect(runRequests).toEqual([]);
  await expect(
    page.locator("#object-actions").getByText("Chạy trên đoạn thử"),
  ).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(flags);
  await expect(world).toHaveAttribute("data-ready", "true");
  const start = await world.getAttribute("data-position");
  await action(page, isMobile, "Chạy trên đoạn thử");
  await expect(page.locator("#interaction")).toContainText(
    "Chế độ giảm chuyển động",
  );
  await expect(world).toHaveAttribute("data-position", start!);
  await expect(world).not.toHaveAttribute("data-lane-mode", /.+/);
});
