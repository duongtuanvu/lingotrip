import { expect, test } from "@playwright/test";

const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";
const originalTravel = '{"independent":"Travel sentinel"}';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ travelKey, originalTravel }) => {
      for (const destination of ["china", "uk"]) {
        const key = "lingotrip:life:character:v1:" + destination;
        if (localStorage.getItem(key) === null) {
          localStorage.setItem(
            key,
            JSON.stringify({
              version: 1,
              revision: 1,
              character: {
                destination,
                look: "traveler-male",
                role: "hospitality",
                beginning: "settling",
                goal: "friends",
                name: "Lữ khách An",
              },
            }),
          );
        }
      }
      if (localStorage.getItem(travelKey) === null)
        localStorage.setItem(travelKey, originalTravel);
    },
    { travelKey, originalTravel },
  );
});

test("opening the Life wallet is explicit, starts at zero and never reads a London wallet", async ({
  page,
  isMobile,
}) => {
  await page.goto("/?life=walk&destination=china");
  const wallet = page.getByRole("region", { name: "Ví Life" });
  const open = wallet.getByRole("button", { name: "Mở ví Life" });
  await expect(open).toBeEnabled();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), walletKey),
  ).toBeNull();
  if (isMobile) await open.tap();
  else await open.click();
  const balance = wallet.getByRole("status", { name: "Số dư ví Life" });
  await expect(balance).toHaveText("0,00 CNY");
  await wallet.getByText("Lịch sử thu chi").click();
  await expect(wallet).toContainText("Ví Life chưa có giao dịch.");
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    walletKey,
  );
  expect(JSON.parse(saved ?? "{}").inventory.fen).toBe(0);
  await page.reload();
  await expect(balance).toHaveText("0,00 CNY");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await page.goto("/?life=walk&destination=uk");
  await expect(wallet).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), travelKey),
  ).toBe(originalTravel);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), walletKey),
  ).toBe(saved);
});

test("show a future wallet as read only, without replacing it", async ({
  page,
}) => {
  const future = '{"version":2,"destination":"china"}';
  await page.addInitScript(
    ({ key, future }) => localStorage.setItem(key, future),
    { key: walletKey, future },
  );
  await page.goto("/?life=walk&destination=china");
  const wallet = page.getByRole("region", { name: "Ví Life" });
  await expect(wallet).toContainText("Dữ liệu cũ được giữ nguyên.");
  await expect(wallet.getByRole("button", { name: "Mở ví Life" })).toHaveCount(
    0,
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), walletKey),
  ).toBe(future);
});
