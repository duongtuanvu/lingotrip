import { selectHUDOption } from "./hud-test-controls.ts";
import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { annexEntry, apartmentAnnex } from "./apartment-annex.ts";
import { roomGeometry } from "./rooms.ts";

test("walk through the physical apartment doorway and approach bedroom, kitchen and bath fixtures", async ({
  page,
  isMobile,
}, info) => {
  await page.goto("/");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "apartment");
  const host = page.locator("#world");
  const canvas = host.locator("canvas");
  const status = page.getByRole("status");
  await expect(host).toHaveAttribute("data-room", "apartment");
  await expect(host).toHaveAttribute("data-ready", "true");
  const parse = (value: string) => {
    const [x, y] = value.split(",").map(Number);
    return { x, y };
  };
  async function tap(point: Point, z: number) {
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const camera = parse((await host.getAttribute("data-camera"))!);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const p = project(point);
    const x = box.x + box.width / 2 + (p.x - camera.x) * zoom;
    const y = box.y + box.height / 2 + (p.y - z - camera.y) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  const center = (p: typeof annexEntry) => ({
    x: (p.footprint.left + p.footprint.right) / 2,
    y: (p.footprint.top + p.footprint.bottom) / 2,
  });
  await tap(center(annexEntry), 46);
  await expect(host).toHaveAttribute("data-room", "annex");
  await expect(host).toHaveAttribute("data-floorplan", "apartment-annex-v1");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute("data-position", "4.620,6.820");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /annex-bed.*annex-induction-kitchen.*annex-vanity.*annex-toilet/u,
  );
  await page.screenshot({ path: info.outputPath("apartment-annex.png") });

  const geometry = roomGeometry(apartmentAnnex);
  for (const p of apartmentAnnex.props.filter(({ exit }) => !exit)) {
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
    await tap(center(p), p.height * 0.55);
    await expect(status).toContainText(
      `đứng cạnh ${p.label.toLocaleLowerCase("vi")}`,
      { timeout: 11_000 },
    );
    const observed = await trace.evaluate(({ path, observer }) => {
      observer.disconnect();
      return path;
    });
    await trace.dispose();
    expect(observed.length).toBeGreaterThan(2);
    expect(observed.every((point) => canStand(geometry, parse(point)))).toBe(
      true,
    );
  }
  const exit = apartmentAnnex.props.find(({ exit }) => exit)!;
  await tap(center(exit), 46);
  await expect(host).toHaveAttribute("data-room", "apartment");
  await expect(host).toHaveAttribute("data-position", "6.750,5.860");
});
