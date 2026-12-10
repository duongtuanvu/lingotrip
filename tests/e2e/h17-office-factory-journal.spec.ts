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

const officeKey = "lingotrip:life:career:v1:china:office-meeting";
const factoryKey = "lingotrip:life:career:v1:china:factory-quality";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";

const fixtures = {
  office: {
    world: lifeOfficeWorld,
    colleague: lifeOffice.coworker,
    ownKey: officeKey,
    own: { version: 1, stage: "booked" },
    otherKey: factoryKey,
    other: {
      version: 1,
      attempt: null,
      completion: { version: 1, day: 1, stage: "reported" },
    },
    title: "Dời lịch họp và đặt phòng",
    next: "Quay lại gặp Lý Mai để báo giờ họp mới và số phòng.",
    complete:
      "Bạn đã báo cho Lý Mai rằng cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
  },
  factory: {
    world: lifeFactoryWorld,
    colleague: lifeFactory.supervisor,
    ownKey: factoryKey,
    own: {
      version: 1,
      attempt: { version: 1, day: 1, inspectedMask: 15 },
      completion: null,
    },
    otherKey: officeKey,
    other: { version: 1, stage: "completed" },
    title: "Kiểm tra nhãn thùng giấy",
    next: "Quay lại gặp quản ca Lâm để báo cáo số thùng, vị trí và lý do nhãn sai.",
    complete: "Bạn đã báo cáo đúng kết quả kiểm tra nhãn thùng giấy.",
  },
} as const;

async function tapColleague(
  page: Page,
  mobile: boolean,
  world: string,
  at: Point,
) {
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const projected = layerProject(at);
  const camera = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (projected.x - (await camera("x"))) * zoom;
  const y =
    box.y + box.height / 2 + (projected.y - 12 - (await camera("y"))) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

for (const role of ["office", "factory"] as const) {
  test(`the ${role} journal reflects only the current role before and after actual completion and reload`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(60_000);
    const fixture = fixtures[role];
    const npc = fixture.world.entities.find(
      (entry) => entry.id === fixture.colleague,
    )!;
    const preservedKeys = [
      fixture.otherKey,
      travelKey,
      walletKey,
      profileKey,
      clockKey,
    ];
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
            name: "Lữ khách An",
            role,
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        },
        [walkKey]: {
          version: 1,
          walk: { world: fixture.world.id, position: fixture.world.spawn },
        },
        [clockKey]: {
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: 540 },
        },
        [fixture.ownKey]: fixture.own,
        [fixture.otherKey]: fixture.other,
        [travelKey]: "unchanged-travel",
      },
    );
    const stored = (keys: string[]) =>
      page.evaluate(
        (keys) => keys.map((key) => localStorage.getItem(key)),
        keys,
      );
    await page.goto("/?life=walk&destination=china");
    const baseline = await stored(preservedKeys);
    const journal = page.getByRole("region", { name: "Nhật ký nghề Life" });
    const showJournal = () =>
      journal.getByText("Nhật ký nghề", { exact: true }).click();
    const assertPartial = async () => {
      await expect(
        journal.getByText("Đang thực hiện", { exact: true }),
      ).toBeVisible();
      await expect(
        journal.getByText("Đã hoàn thành", { exact: true }),
      ).toHaveCount(0);
      await expect(
        journal.getByText(fixture.title, { exact: true }).first(),
      ).toBeVisible();
      await expect(journal.getByText(fixture.next)).toBeVisible();
    };
    const assertCompleted = async () => {
      await expect(
        journal.getByText(fixture.title, { exact: true }),
      ).toBeVisible();
      await expect(
        journal.getByText("Đã hoàn thành", { exact: true }),
      ).toBeVisible();
      await expect(
        journal.getByText("Đang thực hiện", { exact: true }),
      ).toHaveCount(0);
      await expect(journal.getByText(fixture.complete).first()).toBeVisible();
    };
    await showJournal();
    await assertPartial();
    expect(await stored([fixture.ownKey])).toEqual([
      JSON.stringify(fixture.own),
    ]);
    await page.reload();
    await showJournal();
    await assertPartial();

    await tapColleague(page, isMobile, fixture.world.id, npc);
    if (role === "office") {
      const panel = page.getByRole("region", { name: "Lý Mai", exact: true });
      await panel.getByRole("button", { name: /并预订了302号会议室/ }).click();
      await expect(panel).toContainText(
        "Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
      );
      await panel.getByRole("button", { name: "Quay lại văn phòng" }).click();
    } else {
      const panel = page.getByRole("region", {
        name: "Thực hành với quản ca Lâm",
      });
      await panel.getByLabel("Bạn đã kiểm tra bao nhiêu thùng giấy?").fill("4");
      await panel
        .getByLabel("Có bao nhiêu thùng giấy ghi sai màu trên nhãn?")
        .fill("1");
      await panel.getByLabel("Thùng giấy nào có nhãn sai?").selectOption("1");
      await panel
        .getByLabel("Bạn phát hiện vấn đề gì ở thùng giấy này?")
        .selectOption("wrong-label-color");
      await panel
        .getByRole("button", { name: "Gửi báo cáo cho quản ca" })
        .click();
      await expect(panel).toContainText(
        "Bạn đã hoàn thành báo cáo kiểm tra nhãn của ca này.",
      );
      await panel.getByRole("button", { name: "Đóng", exact: true }).click();
    }
    // The existing open journal updates in this tab without a reload or toggle.
    await assertCompleted();
    const completed = await stored([fixture.ownKey]);
    expect(completed).not.toEqual([JSON.stringify(fixture.own)]);
    await page.reload();
    await showJournal();
    await assertCompleted();
    expect(await stored([fixture.ownKey])).toEqual(completed);
    expect(await stored(preservedKeys)).toEqual(baseline);
  });
}
