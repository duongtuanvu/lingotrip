import { expect, test, type Page } from "@playwright/test";
import { beihaiPark } from "../../apps/web/src/beihai-park.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  physicalSeatApproach,
  physicalSeatTarget,
} from "../../apps/web/src/physical-seat.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { canStand, type Point } from "../../packages/core/world.ts";

const physicalQuery = "/?mode=travel";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const stand = (page: Page) =>
  stage(page)
    .getByRole("group", { name: "Chỗ ngồi trong map" })
    .getByRole("button", { name: "Đứng dậy", exact: true });

async function seed(
  page: Page,
  id: string,
  options: {
    position?: Point;
    avatar?: "traveler-female" | "traveler-male" | "player";
    reduced?: boolean;
  } = {},
) {
  const profile = fresh(id);
  if (options.position) profile.position = options.position;
  profile.avatar = options.avatar ?? "traveler-female";
  profile.settings.reducedMotion = options.reduced ?? true;
  await page.emulateMedia({
    reducedMotion: profile.settings.reducedMotion ? "reduce" : "no-preference",
  });
  await page.addInitScript((seedProfile) => {
    const london = seedProfile.world.startsWith("london-");
    const key = london ? "lingotrip:profile:v1:london" : "lingotrip:profile:v1";
    if (london) localStorage.setItem("lingotrip:experience:v1", "london");
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify(seedProfile));
  }, profile);
  await page.goto(physicalQuery);
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
}

async function directTap(page: Page, mobile: boolean, at: Point, lift = 0) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  const bounds = (await view.boundingBox())!;
  const p = layerProject(at);
  const numbers = await Promise.all(
    ["x", "y", "zoom"].map(async (attr) =>
      Number(await view.getAttribute("data-camera-" + attr)),
    ),
  );
  const [cx, cy, z] = numbers;
  const x = bounds.x + bounds.width / 2 + (p.x - cx) * z;
  const y = bounds.y + bounds.height / 2 + (p.y - lift - cy) * z;
  expect(x).toBeGreaterThan(bounds.x);
  expect(x).toBeLessThan(bounds.x + bounds.width);
  expect(y).toBeGreaterThan(bounds.y);
  expect(y).toBeLessThan(bounds.y + bounds.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("Beihai physical bench uses the actual rendered target, does not move while seated, then returns to the safe approach", async ({
  page,
  isMobile,
}, info) => {
  const map = beihaiPark(worldById.get("beihai")!);
  const bench = map.entities.find(({ id }) => id === "leisure-bench")!;
  const approach = physicalSeatApproach(map, bench, map.spawn);
  expect(approach).toBeTruthy();
  await seed(page, "beihai", { position: approach!.point, reduced: isMobile });
  await directTap(page, isMobile, bench, 20);
  const dialog = page.getByRole("dialog", { name: bench.label, exact: true });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Ngồi xuống", exact: true }),
  ).toBeVisible();
  const simulation = dialog.locator('details[data-map-action="leisure-bench"]');
  await expect(simulation).toBeVisible();
  await simulation.locator("summary").click();
  await expect(
    simulation.getByText("Thao tác mô phỏng", { exact: false }),
  ).toBeVisible();
  await simulation
    .getByRole("button", { name: "Chọn chỗ trống trên ghế", exact: true })
    .click();
  await expect(canvas(page)).not.toHaveAttribute("data-physical-seat", /.+/);
  const sitting = dialog.getByRole("button", {
    name: "Ngồi xuống",
    exact: true,
  });
  if (isMobile) await sitting.tap();
  else await sitting.click();
  await expect(canvas(page)).toHaveAttribute("data-physical-seat", bench.id);
  await expect(canvas(page)).toHaveAttribute(
    "data-physical-seat-texture",
    "pilot-seat-female-pose",
  );
  const parked = (await stage(page).getAttribute("data-position"))!;
  const [x, y] = parked.split(",").map(Number);
  expect(canStand(map, { x, y })).toBe(true);
  expect(canStand(map, bench)).toBe(false);
  await page.screenshot({
    path: info.outputPath("beihai-seated.jpg"),
    type: "jpeg",
  });
  await directTap(page, isMobile, { x, y }, 0);
  await expect(canvas(page)).toHaveAttribute("data-physical-seat", bench.id);
  await expect(stage(page)).toHaveAttribute("data-position", parked);
  if (isMobile) await stand(page).tap();
  else await stand(page).click();
  await expect(canvas(page)).not.toHaveAttribute("data-physical-seat", /.+/);
  await expect(canvas(page)).not.toHaveAttribute(
    "data-physical-seat-texture",
    /.+/,
  );
  await expect(stage(page)).toHaveAttribute("data-position", parked);
  await expect(stand(page)).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("beihai-standing.jpg"),
    type: "jpeg",
  });
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(canvas(page)).not.toHaveAttribute("data-physical-seat", /.+/);
  await expect(stage(page)).toHaveAttribute("data-position", parked);
});

const otherSeats = [
  ["hotel", "lobby-seats"],
  ["hotel-guest-room", "guest-room-chair"],
  ["dongzhimen", "priority-seats"],
  ["dongzhimen-train-vestibule", "station-train-bench"],
  ["pek-arrivals", "waiting-area"],
  ["london-cafe", "cafe-banquette"],
  ["london-tube", "tube-bench"],
  ["courtyard", "greeting-bench"],
  ["station", "station-seating-a"],
] as const;

for (const [world, id] of otherSeats) {
  test(`seat ${world}/${id} activates real pose and stands at the same world point`, async ({
    page,
    isMobile,
  }, info) => {
    const authored = physicalSeatTarget(world, id, physicalQuery.slice(1));
    expect(authored, world + "/" + id).toBeTruthy();
    const target = worldById
      .get(world)
      ?.entities.find(({ id: entity }) => entity === id);
    // The airport's old waiting-area sign is drawn as a bench, so the app names it as one.
    const label = (id !== "waiting-area" && target?.label) || authored!.label;
    await seed(page, world, { avatar: "traveler-male" });
    await page
      .getByRole("button", { name: "Tương tác quanh đây", exact: true })
      .click();
    await page.getByRole("button", { name: label, exact: true }).click();
    const dialog = page.getByRole("dialog", {
      name: label,
      exact: true,
    });
    await expect(dialog).toBeVisible({ timeout: 18000 });
    const stop = dialog.getByRole("button", {
      name: "Ngồi xuống",
      exact: true,
    });
    if (isMobile) await stop.tap();
    else await stop.click();
    await expect(canvas(page)).toHaveAttribute("data-physical-seat", id, {
      timeout: 12000,
    });
    await expect(canvas(page)).toHaveAttribute(
      "data-physical-seat-texture",
      "pilot-seat-male-pose",
    );
    const anchor = (await stage(page).getAttribute("data-position"))!;
    if (process.env.MAP_PHYSICAL_EVIDENCE)
      await page.screenshot({
        path: info.outputPath(world + "-seated.jpg"),
        type: "jpeg",
      });
    if (isMobile) await stand(page).tap();
    else await stand(page).click();
    await expect(canvas(page)).not.toHaveAttribute("data-physical-seat", /.+/);
    await expect(stage(page)).toHaveAttribute("data-position", anchor);
  });
}
