import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const message =
  "Bạn đang ngoại tuyến. Hãy kết nối mạng để kiểm tra học liệu tại điểm này.";
const empty = "Điểm này hiện chỉ để khám phá.";
const samEnglish = "Of course. Would you like your coffee to take away?";
const samAPI = "/api/v1/language/en-GB/london-cafe?point=sam";
const signAPI = "/api/v1/language/zh-Hans-CN/courtyard?point=sign";
const stage = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (p: Page) =>
  stage(p).getByRole("button", { name: "Tương tác quanh đây", exact: true });

async function openPoint(page: Page, label: string) {
  await nearby(page).click();
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name: label, exact: true })
    .click();
  const point = page.getByRole("dialog", { name: label, exact: true });
  await expect(point).toBeVisible();
  return point;
}
async function seed(page: Page, world: "london-cafe" | "courtyard") {
  const profile = fresh(world);
  const london = world === "london-cafe";
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    ({ profile, london }) => {
      const key = "lingotrip:profile:v1" + (london ? ":london" : "");
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(profile));
      if (london && !localStorage.getItem("lingotrip:experience:v1"))
        localStorage.setItem("lingotrip:experience:v1", "london");
    },
    { profile, london },
  );
  await page.goto("/?mode=travel");
  const scene = stage(page);
  await expect(scene).toHaveAttribute("data-world", world);
  await expect(scene.locator("canvas")).toHaveAttribute("data-scene", world);
  await expect(nearby(page)).toBeEnabled();
}

test("Sam clears released dialogue offline and loads it again after network returns without closing the dialog", async ({
  page,
  context,
}) => {
  test.setTimeout(55_000);
  await seed(page, "london-cafe");
  const first = page.waitForResponse((r) => r.url().endsWith(samAPI) && r.ok());
  const sam = await openPoint(page, "Sam");
  expect((await first).headers()["cache-control"]).toBe("no-store");
  await expect(sam.getByText(samEnglish, { exact: true })).toBeVisible();
  await expect(sam.getByText(message, { exact: true })).toHaveCount(0);
  await context.setOffline(true);
  try {
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(sam.getByText(message, { exact: true })).toHaveCount(1);
    await expect(sam.getByText(samEnglish, { exact: true })).toHaveCount(0);
    await expect(sam.getByText(empty, { exact: true })).toHaveCount(0);

    await sam.getByRole("button", { name: "Đóng", exact: true }).click();
    const offline = await openPoint(page, "Sam");
    await expect(offline.getByText(message, { exact: true })).toHaveCount(1);
    await expect(offline.getByText(samEnglish, { exact: true })).toHaveCount(0);
    const revalidated = page.waitForResponse(
      (r) => r.url().endsWith(samAPI) && r.ok(),
    );
    await context.setOffline(false);
    expect((await revalidated).headers()["cache-control"]).toBe("no-store");
    await expect(offline.getByText(samEnglish, { exact: true })).toBeVisible();
    await expect(offline.getByText(message, { exact: true })).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
});

test("an online point with a verified empty release keeps its exploration hint", async ({
  page,
}) => {
  await seed(page, "courtyard");
  const release = page.waitForResponse(
    (r) => r.url().endsWith(signAPI) && r.ok(),
  );
  const sign = await openPoint(page, "Bảng chỉ dẫn");
  expect(await page.evaluate(() => navigator.onLine)).toBe(true);
  expect((await (await release).json()).data.records).toEqual([]);
  await expect(sign.getByText(empty, { exact: true })).toHaveCount(1);
  await expect(sign.getByText(message, { exact: true })).toHaveCount(0);
});
