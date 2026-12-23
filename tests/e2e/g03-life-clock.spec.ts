import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const chinaClock = "lingotrip:life:clock:v1:china";
const regularTrip = "lingotrip:profile:v1";
const weekEnd = JSON.stringify({
  version: 1,
  destination: "china",
  clock: { version: 1, elapsedMinutes: 7 * 24 * 60 - 5 },
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      for (const destination of ["china", "uk"]) {
        const key = "lingotrip:life:character:v1:" + destination;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination,
              look: "traveler-male",
              role: "student",
              beginning: "settling",
              goal: "friends",
              name: "Lữ khách An",
            },
          }),
        );
      }
    },
    {
      key: regularTrip,
      value: JSON.stringify({ ...fresh("market"), name: "Chuyến đi cũ" }),
    },
  );
});

test("an explicit wait rolls the week and survives reload without changing Travel", async ({
  page,
  isMobile,
}) => {
  await page.goto("/?life=walk&destination=china");
  const time = page.getByLabel("Thời gian trong game");
  const wait = page.getByRole("button", { name: "Chờ 15 phút" });
  await expect(time).toHaveText("Tuần 1 · Ngày 1 · Thứ hai · 08:00");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), chinaClock),
  ).toBeNull();
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: chinaClock,
    value: weekEnd,
  });
  await page.reload();
  await expect(time).toHaveText("Tuần 1 · Ngày 7 · Chủ nhật · 23:55");
  await expect(wait).toBeEnabled();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    regularTrip,
  );
  if (isMobile) await wait.tap();
  else await wait.click();
  await expect(time).toHaveText("Tuần 2 · Ngày 8 · Thứ hai · 00:10");
  await page.reload();
  await expect(time).toHaveText("Tuần 2 · Ngày 8 · Thứ hai · 00:10");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), regularTrip),
  ).toBe(before);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await page.goto("/?life=walk&destination=uk");
  await expect(time).toHaveText("Tuần 1 · Ngày 1 · Thứ hai · 08:00");
  const travel = page.getByRole("link", {
    name: "Chơi chế độ Du lịch",
    exact: true,
  });
  await expect(travel).toHaveAttribute("href", "/?mode=travel");
  await travel.click();
  await expect(page).toHaveURL(
    (url) => url.pathname === "/" && url.search === "?mode=travel",
  );
  await expect(time).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("Chuyến đi cũ");
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
  await expect(page.getByRole("dialog").getByLabel("Tên hiển thị")).toHaveValue(
    "Chuyến đi cũ",
  );
});

test("a future clock record remains unmodified and read only", async ({
  page,
}) => {
  const future = '{"version":2,"destination":"china","unrecognised":true}';
  await page.addInitScript(
    ({ key, value }) => localStorage.setItem(key, value),
    { key: chinaClock, value: future },
  );
  await page.goto("/?life=walk&destination=china");
  const clock = page.getByRole("region", { name: "Đồng hồ trong game" });
  await expect(clock.getByRole("button")).toBeDisabled();
  await expect(
    clock.getByRole("status", { name: "", exact: true }),
  ).toContainText("Dữ liệu cũ được giữ nguyên");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), chinaClock),
  ).toBe(future);
});

test("without Web Locks the saved time remains visible but waiting is disabled", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key, value }) => {
      Object.defineProperty(navigator, "locks", { value: undefined });
      localStorage.setItem(key, value);
    },
    { key: chinaClock, value: weekEnd },
  );
  await page.goto("/?life=walk&destination=china");
  const clock = page.getByRole("region", { name: "Đồng hồ trong game" });
  await expect(clock.getByLabel("Thời gian trong game")).toHaveText(
    "Tuần 1 · Ngày 7 · Chủ nhật · 23:55",
  );
  await expect(clock.getByRole("button")).toBeDisabled();
  await expect(
    clock.getByRole("status", { name: "", exact: true }),
  ).toContainText("không thể lưu đồng hồ");
});
