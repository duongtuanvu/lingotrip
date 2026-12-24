import { expect, test, type Page } from "@playwright/test";

const footer = (page: Page) => page.locator(".footnote");
const brand = "LingoTrip";
const controlled = "LingoTrip · Hỗ trợ ngoại tuyến đang bật";
const oldClaim = "Ngoại tuyến sẵn sàng";

async function ready(page: Page) {
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "pek-arrivals",
  );
  await expect(
    stage.getByRole("button", { name: "Tương tác quanh đây", exact: true }),
  ).toBeEnabled();
}
async function showUncontrolled(page: Page) {
  await expect(footer(page).getByText(brand, { exact: true })).toBeVisible();
  await expect(footer(page)).toContainText("Tiến độ lưu trên thiết bị");
  await expect(footer(page)).not.toContainText(oldClaim);
  await expect(footer(page)).not.toContainText(controlled);
}

test("an activated worker on the first page does not imply the page is controlled", async ({
  page,
  context,
}) => {
  test.setTimeout(55_000);
  await page.goto("/?mode=travel");
  await ready(page);
  await expect
    .poll(
      () =>
        page.evaluate(async () => ({
          state: (await navigator.serviceWorker.getRegistration())?.active
            ?.state,
          controlled: Boolean(navigator.serviceWorker.controller),
        })),
      { timeout: 15_000 },
    )
    .toEqual({ state: "activated", controlled: false });
  await showUncontrolled(page);

  const online = await page.reload();
  expect(online?.ok()).toBe(true);
  await ready(page);
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.state),
  ).toBe("activated");
  const status = footer(page).getByRole("status");
  await expect(status).toHaveText(controlled);
  await context.setOffline(true);
  const offline = await page.reload();
  expect(offline?.ok()).toBe(true);
  expect(offline?.fromServiceWorker()).toBe(true);
  await ready(page);
  await expect(status).toHaveText(controlled);
  await expect(footer(page)).toContainText("Tiến độ lưu trên thiết bị");
  await expect(footer(page)).not.toContainText(oldClaim);
});

test.describe("with service-worker registration blocked", () => {
  test.use({ serviceWorkers: "block" });

  test("the online page remains usable without an offline-support label", async ({
    page,
  }) => {
    await page.goto("/?mode=travel");
    await ready(page);
    expect(
      await page.evaluate(async () => ({
        active: Boolean(
          (await navigator.serviceWorker.getRegistration())?.active,
        ),
        controlled: Boolean(navigator.serviceWorker.controller),
      })),
    ).toEqual({ active: false, controlled: false });
    await showUncontrolled(page);
  });
});

test("an environment with no service-worker API shows only the ordinary footer", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "serviceWorker");
  });
  await page.goto("/?mode=travel");
  await ready(page);
  expect(await page.evaluate(() => "serviceWorker" in navigator)).toBe(false);
  await showUncontrolled(page);
});
