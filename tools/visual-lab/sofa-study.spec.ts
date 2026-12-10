import { test, expect, type Locator } from "@playwright/test";

function interact(button: Locator, isMobile: boolean) {
  return isMobile ? button.tap() : button.click();
}
import { selectHUDOption } from "./hud-test-controls.ts";

async function apartment(page: import("@playwright/test").Page, query: string) {
  await page.goto(query);
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "apartment");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-room", "apartment");
  await expect(world).toHaveAttribute("data-ready", "true");
  return world;
}

test("Premium opt-in sofa uses a stable legal world position and can resume walking", async ({
  page,
  isMobile,
}, info) => {
  const world = await apartment(page, "/?sofa-study=1");
  await expect(world).toHaveAttribute(
    "data-rendered-assets",
    /apartment-sofa-calibrated/,
  );
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("initial-standing.png") });
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>("#world")!;
    const out: string[] = [];
    (window as Window & { sofaFrames?: string[] }).sofaFrames = out;
    new MutationObserver(() => {
      if (host.dataset.sofaFrame) out.push(host.dataset.sofaFrame);
    }).observe(host, {
      attributes: true,
      attributeFilter: ["data-sofa-frame"],
    });
  });
  await interact(
    page.getByRole("button", { name: "Quanh đây", exact: true }),
    isMobile,
  );
  await interact(
    page.getByRole("button", { name: "Thử ngồi trên ghế sofa" }),
    isMobile,
  );
  await expect(world).toHaveAttribute("data-sofa-action", "sitting");
  const legal = await world.getAttribute("data-position");
  const [x, y] = legal!.split(",").map(Number);
  expect(Math.hypot(x - 2.725, y - 1.3)).toBeLessThan(0.026);
  await expect(world).toHaveAttribute("data-sofa-action", "seated");
  await expect(world).toHaveAttribute("data-sofa-frame", "sit:4");
  await expect(world).toHaveAttribute("data-position", legal!);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("seated.png") });
  const frames = await page.evaluate(
    () => (window as Window & { sofaFrames?: string[] }).sofaFrames ?? [],
  );
  expect([...new Set(frames)]).toEqual([
    ...Array.from({ length: 13 }, (_, i) => `dock:${i}`),
    ...Array.from({ length: 5 }, (_, i) => `sit:${i}`),
  ]);
  await interact(
    page.getByRole("button", { name: "Quanh đây", exact: true }),
    isMobile,
  );
  await interact(
    page.getByRole("button", { name: "Đứng dậy khỏi ghế sofa" }),
    isMobile,
  );
  await expect(world).toHaveAttribute("data-sofa-action", "standing");
  await expect(world).not.toHaveAttribute("data-sofa-action", "standing");
  await expect(world).toHaveAttribute("data-sofa-frame", "dock:0");
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("stand-dock.png") });
  await expect(world).toHaveAttribute("data-position", legal!);
  await page.getByRole("button", { name: "Quanh đây", exact: true }).click();
  await page
    .getByRole("button", { name: "Đến gần: Ghế sofa", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Học từ qua vật thể" }),
  ).toBeVisible();
  await expect(world).not.toHaveAttribute("data-position", legal!);
});
test("Default Premium, Cozy and Urban keep ordinary sofa", async ({
  page,
}, info) => {
  const world = await apartment(page, "/");
  await expect(world).toHaveAttribute(
    "data-rendered-assets",
    /trial-apartment-sofa/,
  );
  await expect(
    page.getByRole("button", { name: "Thử ngồi trên ghế sofa" }),
  ).toHaveCount(0);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("baseline-standing.png") });
  await page.goto("/?sofa-study=1");
  await selectHUDOption(page, "#room", "apartment");
  for (const style of ["cozy", "urban"]) {
    await selectHUDOption(page, "#style", style);
    await expect(world).toHaveAttribute("data-style", style);
    await expect(world).toHaveAttribute(
      "data-rendered-assets",
      /trial-apartment-sofa/,
    );
    await expect(
      page.getByRole("button", { name: "Thử ngồi trên ghế sofa" }),
    ).toHaveCount(0);
  }
});
test("Reduced motion keeps sofa learning without animating or moving on Sit", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const world = await apartment(page, "/?sofa-study=1");
  const starting = await world.getAttribute("data-position");
  await page.getByRole("button", { name: "Quanh đây", exact: true }).click();
  await page.getByRole("button", { name: "Thử ngồi trên ghế sofa" }).click();
  await expect(page.locator("#interaction")).toContainText(
    "Chế độ giảm chuyển động",
  );
  await expect(world).toHaveAttribute("data-position", starting!);
  await expect(world).not.toHaveAttribute("data-sofa-action", /.+/);
  await page.getByRole("button", { name: "Quanh đây", exact: true }).click();
  await page
    .getByRole("button", { name: "Đến gần: Ghế sofa", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Học từ qua vật thể" }),
  ).toBeVisible();
});
