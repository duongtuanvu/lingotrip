import { expect, test, type Locator, type Page } from "@playwright/test";
import type { InventoryState } from "../../packages/core/inventory.ts";
import { createLifeClock } from "../../packages/core/life-clock.ts";
import { postLifeWalletEntry } from "../../packages/core/life-wallet.ts";
import { lifePhoneStudyNoteKey } from "../../apps/web/src/life-phone-study-note.ts";
import {
  lifePhoneWangReply,
  lifePhoneWangReplyKey,
} from "../../apps/web/src/life-phone-wang-reply.ts";

const preview =
  "/?life=walk&destination=china&life-clock=preview&life-phone=preview";
const china = "lingotrip:life:";
const walletKey = china + "wallet:v1:china";
const clockKey = china + "clock:v1:china";
const worldKey = china + "walk:v1:china";
const profileKey = china + "character:v1:china";
const noteKey = china + "event:v1:china:wang-help-note";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const protectedKeys = [
  walletKey,
  clockKey,
  worldKey,
  profileKey,
  travelKey,
  londonKey,
];
const phone = (page: Page) =>
  page.getByRole("dialog", { name: "Điện thoại Life", exact: true });
const button = (panel: Page | Locator, name: string) =>
  panel.getByRole("button", { name, exact: true });
const message = (page: Page) =>
  phone(page).getByRole("article", { name: "Tin nhắn từ Vương Lệ" });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const read = (page: Page, keys: string[]) =>
  page.evaluate((names) => names.map((key) => localStorage.getItem(key)), keys);

async function seed(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 0,
    wallet: [],
    applied: [],
    lines: [],
  };
  // Construct a prior real training receipt via the domain wallet writer.
  // The reply, note and reminder must be earned through actual UI actions.
  const paid = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: "hotel-wang-training-d3-s840",
    amountFen: 800,
  });
  if (!paid.ok)
    throw Error("Could not construct prior canonical hotel training wallet");
  const records = {
    [profileKey]: {
      version: 1,
      revision: 1,
      character: {
        destination: "china",
        look: "traveler-male",
        role: "hospitality",
        beginning: "settling",
        goal: "career",
        name: "An",
      },
    },
    [worldKey]: {
      version: 1,
      walk: { world: "hotel", position: { x: 3.7, y: 4 } },
    },
    [clockKey]: {
      version: 1,
      destination: "china",
      clock: createLifeClock(3 * 1440 + 17 * 60 + 45),
    },
    [walletKey]: { version: 1, destination: "china", inventory: paid.state },
    [travelKey]: "unchanged Travel",
    [londonKey]: "unchanged London",
  };
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, records);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await expect(clock(page)).toContainText(/Ngày 4.*17:45/u);
}

async function click(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}
async function open(page: Page, mobile: boolean) {
  await click(button(page, "Điện thoại"), mobile);
  await expect(phone(page)).toBeVisible();
}
async function close(page: Page, mobile: boolean) {
  await click(button(phone(page), "Đóng"), mobile);
  await expect(phone(page)).not.toBeVisible();
}
const openNotes = (page: Page, mobile: boolean) =>
  click(button(phone(page), "Ghi chú"), mobile);
const noteInput = (page: Page) =>
  phone(page).getByRole("textbox", { name: "Ghi chú ôn tập", exact: true });
const noteReminder = (page: Page) =>
  phone(page).getByRole("checkbox", {
    name: "Nhắc ôn vào ngày mai",
    exact: true,
  });

test("Wang's authored local reply happens explicitly once and is preserved on reopen", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page);
  const unchanged = await read(page, protectedKeys);
  const outbound: string[] = [];
  page.on("request", (request) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method()))
      outbound.push(request.url());
  });
  await open(page, isMobile);
  await expect(message(page)).toContainText("我房间的浴室没有热水。");
  await expect(
    message(page).getByText("Đã trả lời", { exact: true }),
  ).toHaveCount(0);
  expect(await read(page, [noteKey, lifePhoneWangReplyKey])).toEqual([
    null,
    null,
  ]);
  await click(button(message(page), "Đánh dấu đã đọc"), isMobile);
  await expect(button(message(page), "Đánh dấu đã đọc")).toHaveCount(0);
  const [readMarker] = await read(page, [noteKey]);
  expect(JSON.parse(readMarker!)).toEqual({ version: 1, read: true });
  const reply = button(message(page), "Trả lời Vương Lệ");
  await expect(reply).toBeEnabled();
  expect(await read(page, [lifePhoneWangReplyKey])).toEqual([null]);
  await expect(message(page)).toContainText(lifePhoneWangReply.zh);
  await click(reply, isMobile);
  await expect(
    message(page).getByText("Đã trả lời", { exact: false }),
  ).toBeVisible();
  await expect(reply).toHaveCount(0);
  await expect(button(message(page), "Đánh dấu đã đọc")).toHaveCount(0);
  expect(await read(page, protectedKeys)).toEqual(unchanged);
  expect(await read(page, [noteKey])).toEqual([readMarker]);
  const [savedReply] = await read(page, [lifePhoneWangReplyKey]);
  expect(savedReply).not.toBeNull();
  await close(page, isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await open(page, isMobile);
  await expect(
    message(page).getByText("Đã trả lời", { exact: false }),
  ).toBeVisible();
  await expect(reply).toHaveCount(0);
  expect(await read(page, protectedKeys)).toEqual(unchanged);
  expect(await read(page, [lifePhoneWangReplyKey])).toEqual([savedReply]);
  expect(outbound).toEqual([]);
});

test("a local study note is only due on the next game day, persists after reload, and can be deleted", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(80_000);
  await seed(page);
  const unchanged = await read(page, protectedKeys);
  const note = "Ôn từ 热水 (nước nóng) và cách báo với lễ tân.";
  await open(page, isMobile);
  await openNotes(page, isMobile);
  await expect(phone(page)).toContainText(
    "Đọc lời nhắn của Vương Lệ trước khi lưu ghi chú",
  );
  await expect(noteInput(page)).toHaveCount(0);
  expect(await read(page, [noteKey, lifePhoneStudyNoteKey])).toEqual([
    null,
    null,
  ]);
  await click(button(phone(page), "Hộp thư"), isMobile);
  await click(button(message(page), "Đánh dấu đã đọc"), isMobile);
  await expect(button(message(page), "Đánh dấu đã đọc")).toHaveCount(0);
  const [readMarker] = await read(page, [noteKey]);
  expect(JSON.parse(readMarker!)).toEqual({ version: 1, read: true });
  await openNotes(page, isMobile);
  const input = noteInput(page);
  const reminder = noteReminder(page);
  await expect(input).toBeEmpty();
  await expect(reminder).not.toBeChecked();
  await input.fill(note);
  await reminder.check();
  await click(button(phone(page), "Lưu ghi chú"), isMobile);
  await expect(phone(page)).toContainText("Đã lưu ghi chú.");
  await expect(phone(page)).toContainText(
    "Bạn đã đặt nhắc ôn vào ngày 5 trong game.",
  );
  await expect(phone(page)).not.toContainText("Đến ngày ôn lại");
  expect(await read(page, protectedKeys)).toEqual(unchanged);
  expect(await read(page, [noteKey])).toEqual([readMarker]);
  await close(page, isMobile);

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await open(page, isMobile);
  await openNotes(page, isMobile);
  await expect(input).toHaveValue(note);
  await expect(phone(page)).not.toContainText("Đến ngày ôn lại");
  await close(page, isMobile);

  await click(button(page, "Chờ 15 phút"), isMobile);
  await click(button(page, "Xác nhận chờ"), isMobile);
  await expect(clock(page)).toContainText("18:00");
  await click(button(page, "Chờ đến ca làm tiếp theo"), isMobile);
  await expect(clock(page)).toContainText(/Ngày 5.*14:00/u);
  const later = await read(page, protectedKeys);
  expect(later[1]).not.toBe(unchanged[1]);
  expect(later.filter((_, index) => index !== 1)).toEqual(
    unchanged.filter((_, index) => index !== 1),
  );

  await open(page, isMobile);
  await openNotes(page, isMobile);
  await expect(input).toHaveValue(note);
  await expect(phone(page)).toContainText("Đến ngày ôn lại");
  if (browserName === "chromium")
    await phone(page).screenshot({
      path: info.outputPath("life-phone-reminder.png"),
      scale: "css",
    });
  await click(button(phone(page), "Xóa ghi chú"), isMobile);
  await expect(phone(page)).toContainText("Đã xóa ghi chú.");
  await expect(input).toBeEmpty();
  await expect(phone(page)).not.toContainText("Đến ngày ôn lại");
  await close(page, isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await open(page, isMobile);
  await openNotes(page, isMobile);
  await expect(input).toBeEmpty();
  await expect(phone(page)).not.toContainText("Đến ngày ôn lại");
  expect(await read(page, protectedKeys)).toEqual(later);
  expect(await read(page, [noteKey])).toEqual([readMarker]);
});
