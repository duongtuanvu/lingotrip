import { expect, test } from "@playwright/test";
import {
  atScene,
  bytes,
  clock,
  freshHospitalityStay,
  guestRoom,
  keys,
  read,
  stage,
} from "./helpers/j11-hospitality.ts";

test("fresh hospitality earns a wage, books and sleeps once, and resumes in the same room", async ({
  page,
  context,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(120_000);
  const { profile } = await freshHospitalityStay(
    page,
    isMobile,
    browserName,
    info,
  );

  await expect(page.locator(".life-action-dock")).toHaveCount(0);
  const phone = page.getByRole("dialog", { name: "Điện thoại Life" });
  const message = phone.getByRole("article", { name: "Tin nhắn từ Vương Lệ" });
  const openPhone = () =>
    page.getByRole("button", { name: "Điện thoại", exact: true }).click();
  await openPhone();
  await expect(message).toContainText("我房间的浴室没有热水。");
  await message
    .getByRole("button", { name: "Đánh dấu đã đọc", exact: true })
    .click();
  await expect(message).toContainText("Đã đọc");
  await phone.getByRole("button", { name: "Đóng", exact: true }).click();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await atScene(page, guestRoom.id);
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const online = await bytes(page);
  expect(JSON.parse(online[3]!).walk.world).toBe(guestRoom.id);
  expect(online.slice(4)).toEqual([null, null]);
  expect(await read(page, keys.profile)).toEqual(profile);
  if (browserName !== "chromium") {
    await openPhone();
    await expect(message).toContainText("Đã đọc");
    expect(await bytes(page)).toEqual(online);
    return;
  }

  await context.setOffline(true);
  try {
    const navigation = await page.reload();
    expect(navigation?.fromServiceWorker()).toBe(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await atScene(page, guestRoom.id);
    await expect(clock(page)).toContainText(/Ngày 4.*08:00/u);
    expect(await bytes(page)).toEqual(online);
    await openPhone();
    await expect(message).toContainText("Đã đọc");
    await phone.getByRole("button", { name: "Đóng", exact: true }).click();
    await page
      .getByRole("button", { name: "Chờ 15 phút", exact: true })
      .click();
    await expect(clock(page)).toContainText(/Ngày 4.*08:15/u);
    const resumed = await bytes(page);
    expect(JSON.parse(resumed[1]!).clock.elapsedMinutes).toBe(4815);
    expect(resumed.filter((_, index) => index !== 1)).toEqual(
      online.filter((_, index) => index !== 1),
    );
    expect((await page.reload())?.fromServiceWorker()).toBe(true);
    await atScene(page, guestRoom.id);
    await expect(clock(page)).toContainText(/Ngày 4.*08:15/u);
    expect(await bytes(page)).toEqual(resumed);
    await stage(page).screenshot({
      path: info.outputPath("thu-room-offline.png"),
    });
  } finally {
    await context.setOffline(false);
  }
});
