import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const travelKey = "lingotrip:profile:v1";
const inactiveTravel = {
  "lingotrip:profile:v1:london": JSON.stringify({
    ...fresh("london-cafe"),
    name: "Khách London",
  }),
  "lingotrip:preview:beijing:market-floor-position:v1": JSON.stringify({
    x: 400,
    y: 320,
  }),
};
const lifeKey = (destination: "china" | "uk") =>
  `lingotrip:life:character:v1:${destination}`;
const oldJourney = {
  ...fresh("market"),
  name: "Khách cũ",
  interactions: ["fruit-crate"],
};

async function seedTravel(page: Page) {
  // Seed once, so reloads cannot accidentally restore an overwritten value.
  await page.route("**/profile-test-seed", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await page.goto("/profile-test-seed");
  await page.evaluate(
    ({ key, profile, inactive }) => {
      localStorage.setItem(key, JSON.stringify(profile));
      for (const [name, value] of Object.entries(inactive)) {
        localStorage.setItem(name, value);
      }
    },
    { key: travelKey, profile: oldJourney, inactive: inactiveTravel },
  );
  await page.goto("/?mode=travel");
}

async function creator(page: Page) {
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
  await page
    .getByRole("button", { name: "Tạo nhân vật cho hành trình mới" })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Tạo nhân vật",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

const readRaw = (page: Page, key: string) =>
  page.evaluate((value) => localStorage.getItem(value), key);

async function expectTravel(page: Page) {
  await page.getByRole("button", { name: "Quay lại hồ sơ chuyến đi" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Lữ khách của bạn" })
      .getByLabel("Tên hiển thị"),
  ).toHaveValue(oldJourney.name);
  for (const [key, raw] of Object.entries(inactiveTravel)) {
    expect(await readRaw(page, key)).toBe(raw);
  }
  const raw = await readRaw(page, travelKey);
  expect(raw).not.toBeNull();
  const row = JSON.parse(raw!);
  expect(row.profile ?? row).toMatchObject({
    name: oldJourney.name,
    avatar: oldJourney.avatar,
    world: oldJourney.world,
    interactions: oldJourney.interactions,
  });
}

test("a stale tab cannot overwrite a newer Life character", async ({
  page,
  context,
}) => {
  await seedTravel(page);
  const one = await creator(page);
  await one.getByLabel("Tên hiển thị").fill("Minh An");
  await one.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(one.getByRole("status")).toContainText("Đã lưu");

  const other = await context.newPage();
  await other.goto("/?mode=travel");
  const two = await creator(other);
  await expect(two.getByLabel("Tên hiển thị")).toHaveValue("Minh An");

  await one.getByLabel("Tên hiển thị").fill("Minh Anh");
  await one.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(one.getByRole("status")).toContainText("Đã lưu");
  const newRaw = await readRaw(page, lifeKey("china"));
  expect(JSON.parse(newRaw!)).toMatchObject({
    revision: 2,
    character: { name: "Minh Anh" },
  });

  await two.getByLabel("Tên hiển thị").fill("Minh Tú");
  await two.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(two.getByRole("alert")).toContainText("Hồ sơ vừa thay đổi");
  expect(await readRaw(other, lifeKey("china"))).toBe(newRaw);

  await expectTravel(other);
  await other.reload();
  await expect((await creator(other)).getByLabel("Tên hiển thị")).toHaveValue(
    "Minh Anh",
  );
});

const unreadable = [
  ["malformed JSON", '{"version":1,broken'],
  [
    "unknown version",
    JSON.stringify({
      version: 2,
      revision: 7,
      character: {
        name: "Bản tương lai",
        look: "traveler-male",
        destination: "china",
        role: "student",
        beginning: "arrival",
        goal: "friends",
      },
    }),
  ],
] as const;

for (const [label, raw] of unreadable) {
  test(`${label} Life record cannot be replaced by the current UI`, async ({
    page,
  }) => {
    await seedTravel(page);
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: lifeKey("china"),
      value: raw,
    });
    const dialog = await creator(page);
    await dialog.getByLabel("Tên hiển thị").fill("Không thay thế");
    await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expect(dialog.getByRole("status")).toHaveCount(0);
    expect(await readRaw(page, lifeKey("china"))).toBe(raw);

    await dialog.getByLabel("Nơi sinh sống").selectOption("uk");
    await dialog.getByLabel("Tên hiển thị").fill("Mai Anh");
    await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
    await expect(dialog.getByRole("status")).toContainText("Đã lưu");
    expect(await readRaw(page, lifeKey("china"))).toBe(raw);
    await expectTravel(page);
  });
}

test("an actual offline reload restores separate China and UK drafts, not the old trip", async ({
  page,
  context,
}) => {
  test.setTimeout(55_000);
  await seedTravel(page);
  const dialog = await creator(page);
  const choices = [
    {
      destination: "china",
      name: "Minh An",
      look: "Chibi nam",
      role: "logistics",
      beginning: "arrival",
      goal: "career",
    },
    {
      destination: "uk",
      name: "Mai Anh",
      look: "Chibi nữ",
      role: "hospitality",
      beginning: "settling",
      goal: "friends",
    },
  ] as const;
  for (const choice of choices) {
    await dialog.getByLabel("Nơi sinh sống").selectOption(choice.destination);
    await dialog.getByLabel("Tên hiển thị").fill(choice.name);
    await dialog.getByRole("radio", { name: choice.look }).check();
    await dialog.getByLabel("Nghề nghiệp").selectOption(choice.role);
    await dialog
      .getByLabel("Hoàn cảnh khởi đầu")
      .selectOption(choice.beginning);
    await dialog.getByLabel("Mục tiêu").selectOption(choice.goal);
    await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
    await expect(dialog.getByRole("status")).toContainText("Đã lưu");
  }
  await expectTravel(page);

  await expect
    .poll(
      () =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())?.active?.state,
        ),
      { timeout: 20_000 },
    )
    .toBe("activated");
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state))
    .toBe("activated");
  await context.setOffline(true);
  const offline = await page.reload();
  expect(offline?.ok()).toBe(true);
  expect(offline?.fromServiceWorker()).toBe(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);

  const restored = await creator(page);
  for (const choice of choices) {
    await restored.getByLabel("Nơi sinh sống").selectOption(choice.destination);
    await expect(restored.getByLabel("Tên hiển thị")).toHaveValue(choice.name);
    await expect(
      restored.getByRole("radio", { name: choice.look }),
    ).toBeChecked();
    await expect(restored.getByLabel("Nghề nghiệp")).toHaveValue(choice.role);
    await expect(restored.getByLabel("Hoàn cảnh khởi đầu")).toHaveValue(
      choice.beginning,
    );
    await expect(restored.getByLabel("Mục tiêu")).toHaveValue(choice.goal);
  }
  await expectTravel(page);
});

test("same-destination submits queued together produce only one newer revision", async ({
  page,
  context,
}) => {
  const key = lifeKey("china");
  await seedTravel(page);
  const first = await creator(page);
  await first.getByLabel("Tên hiển thị").fill("Hồ sơ ban đầu");
  await first.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(first.getByRole("status")).toContainText("Đã lưu");

  const other = await context.newPage();
  await other.goto("/?mode=travel");
  const second = await creator(other);
  const original = await readRaw(page, key);
  await expect(second.getByLabel("Tên hiển thị")).toHaveValue("Hồ sơ ban đầu");

  let unblock!: () => void;
  const waitForRelease = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  await page.exposeFunction("releaseLifeTestLock", () => waitForRelease);
  await page.evaluate((lockName) => {
    void navigator.locks.request(lockName, async () => {
      await (
        window as unknown as { releaseLifeTestLock: () => Promise<void> }
      ).releaseLifeTestLock();
    });
  }, key);
  await expect
    .poll(() =>
      page.evaluate(
        async (lockName) =>
          (await navigator.locks.query()).held?.filter(
            (lock) => lock.name === lockName,
          ).length,
        key,
      ),
    )
    .toBe(1);

  try {
    await first.getByLabel("Tên hiển thị").fill("Bản ghi thứ nhất");
    await second.getByLabel("Tên hiển thị").fill("Bản ghi thứ hai");
    await Promise.all([
      first.getByRole("button", { name: "Lưu nhân vật mới" }).click(),
      second.getByRole("button", { name: "Lưu nhân vật mới" }).click(),
    ]);
    await expect
      .poll(() =>
        page.evaluate(
          async (lockName) =>
            (await navigator.locks.query()).pending?.filter(
              (lock) => lock.name === lockName,
            ).length,
          key,
        ),
      )
      .toBe(2);
    expect(await readRaw(page, key)).toBe(original);
  } finally {
    unblock();
  }

  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([first.innerText(), second.innerText()]);
      return [a, b]
        .map((text) =>
          text.includes("Đã lưu nhân vật")
            ? "saved"
            : text.includes("Hồ sơ vừa thay đổi")
              ? "stale"
              : "pending",
        )
        .sort();
    })
    .toEqual(["saved", "stale"]);
  const winner = (await first.getByRole("status").count())
    ? "Bản ghi thứ nhất"
    : "Bản ghi thứ hai";
  expect(JSON.parse((await readRaw(page, key))!)).toMatchObject({
    revision: 2,
    character: { name: winner },
  });
  await expectTravel(other);
});

test("a browser without Web Locks does not write an unsafe profile", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "locks", { value: undefined });
  });
  await seedTravel(page);
  const form = await creator(page);
  await form.getByLabel("Tên hiển thị").fill("Không được ghi");
  await form.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(form.getByRole("alert")).toContainText(
    "Trình duyệt không cho lưu hồ sơ",
  );
  expect(await readRaw(page, lifeKey("china"))).toBeNull();
  await expectTravel(page);
});
