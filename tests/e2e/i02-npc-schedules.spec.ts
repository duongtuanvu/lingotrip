import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const stableKeys = [profileKey, travelKey, "lingotrip:life:wallet:v1:china"];
const main = "/?life=walk&destination=china";
const preview = main + "&life-clock=preview";
const fixtures = {
  office: {
    world: lifeOfficeWorld,
    anchor: lifeOffice.coworker,
    name: "Lý Mai",
  },
  factory: {
    world: lifeFactoryWorld,
    anchor: lifeFactory.supervisor,
    name: "Lâm",
  },
} as const;

const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const schedule = (page: Page, role: keyof typeof fixtures) =>
  page.getByRole("region", {
    name: `Lịch của ${fixtures[role].name}`,
    exact: true,
  });

async function seed(page: Page, role: keyof typeof fixtures, corrupt = false) {
  const { world } = fixtures[role];
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role,
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: world.id, position: world.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: corrupt ? 99 : 1, elapsedMinutes: 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
}
async function tapNpc(
  page: Page,
  mobile: boolean,
  target: Point,
  world: string,
) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-scene", world);
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const center = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const at = layerProject(target);
  const x = box.x + box.width / 2 + (at.x - center.x) * center.zoom;
  const y = box.y + box.height / 2 + (at.y - 12 - center.y) * center.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const stored = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

for (const role of ["office", "factory"] as const) {
  test(`${role} NPC schedule reflects the noon boundary and survives a reload`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, role);
    await page.goto(preview);
    const fixture = fixtures[role];
    await expect(canvas(page)).toHaveAttribute("data-scene", fixture.world.id);
    const initial = await stored(page, stableKeys);
    const hud = schedule(page, role);
    await expect(output(page)).toContainText("11:45");
    await expect(hud).toContainText(/Đang làm|Trong ca/);
    await expect(hud).not.toContainText("Nghỉ trưa");

    const npc = fixture.world.entities.find(({ id }) => id === fixture.anchor)!;
    await tapNpc(page, isMobile, npc, fixture.world.id);
    if (role === "office") {
      const panel = page.getByRole("region", { name: "Lý Mai", exact: true });
      await expect(
        panel.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }),
      ).toBeVisible();
      await panel.getByRole("button", { name: "Quay lại văn phòng" }).click();
    } else {
      const panel = page.getByRole("region", {
        name: "Thực hành với quản ca Lâm",
      });
      await expect(
        panel.getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" }),
      ).toBeVisible();
      await panel.getByRole("button", { name: "Đóng", exact: true }).click();
    }

    await page
      .getByRole("button", { name: "Chờ 15 phút", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Xác nhận chờ", exact: true })
      .click();
    await expect(output(page)).toContainText("12:00");
    await expect(hud).toContainText("Nghỉ trưa");
    await expect(hud).toContainText(/tiếp theo/i);
    await expect(hud).toContainText("08:00");
    const after = await stored(page, [clockKey, ...stableKeys]);
    expect(after.slice(1)).toEqual(initial);
    await page.reload();
    await expect(output(page)).toContainText("12:00");
    await expect(hud).toContainText("Nghỉ trưa");
    expect(await stored(page, [clockKey, ...stableKeys])).toEqual(after);
  });
}

test("the ordinary office and a corrupt preview clock do not lock the original career", async ({
  page,
  isMobile,
}) => {
  await seed(page, "office", true);
  for (const url of [main, preview]) {
    await page.goto(url);
    await expect(output(page)).toContainText("Chưa đọc được giờ trong game.");
    await expect(schedule(page, "office").getByText("Nghỉ trưa")).toHaveCount(
      0,
    );
    if (url === main) await expect(schedule(page, "office")).toHaveCount(0);
    const raw = await stored(page, [clockKey, ...stableKeys]);
    const coworker = lifeOfficeWorld.entities.find(
      ({ id }) => id === lifeOffice.coworker,
    )!;
    await tapNpc(page, isMobile, coworker, lifeOffice.world);
    await expect(
      page.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }),
    ).toBeVisible();
    expect(await stored(page, [clockKey, ...stableKeys])).toEqual(raw);
  }
});
