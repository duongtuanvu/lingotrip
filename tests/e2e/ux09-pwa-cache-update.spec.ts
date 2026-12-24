import { expect, test, type Page } from "@playwright/test";
import { fresh, type Profile } from "../../packages/core/profile.ts";
import { createPwaUpdateServer } from "../support/pwa-update-server.ts";

const key = "lingotrip:profile:v1:london";
const samAPI = "/api/v1/language/en-GB/london-cafe?point=sam";
const phrase = "Of course. Would you like your coffee to take away?";
const offlineHint =
  "Bạn đang ngoại tuyến. Hãy kết nối mạng để kiểm tra học liệu tại điểm này.";
const name = "Khách thử bản mới";
const stage = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (p: Page) =>
  stage(p).getByRole("button", { name: "Tương tác quanh đây", exact: true });
const marker = (p: Page) => p.locator("html");

async function ready(page: Page) {
  await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await expect(nearby(page)).toBeEnabled();
}
async function openSam(page: Page) {
  await nearby(page).click();
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name: "Sam", exact: true })
    .click();
  const sam = page.getByRole("dialog", { name: "Sam", exact: true });
  await expect(sam).toBeVisible();
  return sam;
}
async function readSave(page: Page): Promise<Profile | undefined> {
  return page.evaluate(
    (key) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("lingotrip", 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const req = db
            .transaction("progress", "readonly")
            .objectStore("progress")
            .get(key);
          req.onerror = () => {
            db.close();
            reject(req.error);
          };
          req.onsuccess = () => {
            db.close();
            resolve(req.result?.profile);
          };
        };
      }),
    key,
  );
}
async function controlled(page: Page) {
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
}
async function stampState(page: Page, path: string) {
  const response = page.waitForResponse((r) => r.url().endsWith(path));
  const bytes = await page.evaluate(
    async (url) => (await fetch(url, { cache: "no-store" })).text(),
    path,
  );
  return { bytes, fromWorker: (await response).fromServiceWorker() };
}
async function sameAssetVersion(page: Page, path: string, tag: string) {
  expect(await stampState(page, path)).toEqual({
    bytes: tag,
    fromWorker: true,
  });
}
async function checkVersion(page: Page, path: string, tag: string) {
  await expect(marker(page)).toHaveAttribute("data-pwa-test-build", tag);
  await sameAssetVersion(page, path, tag);
}

test("a waiting PWA update keeps existing sessions coherent, then replaces only the obsolete cache", async ({
  page,
  context,
}, info) => {
  test.setTimeout(100_000);
  const fixture = await createPwaUpdateServer();
  try {
    const { origin, versionPath, foreignCache, deployments } = fixture;
    expect(deployments.one.cache).not.toBe(deployments.two.cache);
    expect(deployments.one.filename).not.toBe(deployments.two.filename);
    const p = fresh("london-cafe");
    p.position = { x: 5.55, y: 5.2 };
    p.name = name;
    p.settings.reducedMotion = true;
    await page.addInitScript(
      ({ p, key }) => {
        if (!localStorage.getItem(key)) {
          localStorage.setItem("lingotrip:experience:v1", "london");
          localStorage.setItem(key, JSON.stringify(p));
        }
      },
      { p, key },
    );
    await page.goto(origin + "/?mode=travel");
    await ready(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await ready(page);
    await controlled(page);
    await checkVersion(page, versionPath, "one");
    await page.evaluate(
      async ({ key, path }) => {
        const other = await caches.open(key);
        await other.put(path, new Response("not-lingotrip"));
      },
      { key: foreignCache, path: versionPath },
    );
    const samLive = page.waitForResponse(
      (r) => r.url().endsWith(samAPI) && r.ok(),
    );
    const sam = await openSam(page);
    const live = await samLive;
    expect(live.fromServiceWorker()).toBe(false);
    expect(live.headers()["cache-control"]).toBe("no-store");
    await expect(sam.getByText(phrase, { exact: true })).toBeVisible();
    await sam.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect
      .poll(async () => (await readSave(page))?.interactions)
      .toContain("london-cafe-sam");
    const location = (await readSave(page))!.position;

    // Keep a second old client to guarantee that a normal reload of the first
    // client does not itself release the old version.
    const held = await context.newPage();
    await held.goto(origin + "/?mode=travel");
    await ready(held);
    await controlled(held);
    await checkVersion(held, versionPath, "one");
    fixture.publishTwo();
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update();
    });
    await expect
      .poll(
        () =>
          page.evaluate(
            async () =>
              (await navigator.serviceWorker.getRegistration())?.waiting?.state,
          ),
        { timeout: 18000 },
      )
      .toBe("installed");
    const keysWhileWaiting = await page.evaluate(() => caches.keys());
    expect(keysWhileWaiting).toEqual(
      expect.arrayContaining([
        deployments.one.cache,
        deployments.two.cache,
        foreignCache,
      ]),
    );
    await checkVersion(held, versionPath, "one");

    await context.setOffline(true);
    const oldOffline = await page.reload();
    expect(oldOffline?.fromServiceWorker()).toBe(true);
    await ready(page);
    await checkVersion(page, versionPath, "one");
    const offline = await openSam(page);
    await expect(offline.getByText(offlineHint, { exact: true })).toBeVisible();
    await expect(offline.getByText(phrase, { exact: true })).toHaveCount(0);
    await offline.getByRole("button", { name: "Đóng", exact: true }).click();
    await context.setOffline(false);

    // The supported old client must not mix new HTML/chunks with old assets
    // served at stable URLs while the update is waiting.
    await page.reload();
    await ready(page);
    await expect(marker(page)).toHaveAttribute(
      "data-pwa-test-build",
      /^(one|two)$/,
    );
    const continuity = {
      shell: await marker(page).getAttribute("data-pwa-test-build"),
      asset: await stampState(page, versionPath),
    };
    await info.attach("waiting-update-continuity", {
      body: JSON.stringify(continuity),
      contentType: "application/json",
    });
    expect(continuity).toEqual({
      shell: "one",
      asset: { bytes: "one", fromWorker: true },
    });
    await page.close();
    await held.close();
    await expect
      .poll(
        async () => {
          for (const w of context.serviceWorkers()) {
            try {
              const keys = await w.evaluate(() => caches.keys());
              if (
                keys.includes(deployments.two.cache) &&
                !keys.includes(deployments.one.cache)
              )
                return keys.sort();
            } catch {
              /* a worker can be terminated during activation */
            }
          }
          return [];
        },
        { timeout: 20000 },
      )
      .toEqual([foreignCache, deployments.two.cache].sort());

    const next = await context.newPage();
    await next.goto(origin + "/?mode=travel");
    await ready(next);
    await controlled(next);
    await checkVersion(next, versionPath, "two");
    expect(await readSave(next)).toMatchObject({
      name,
      world: "london-cafe",
      position: location,
      interactions: ["london-cafe-sam"],
    });
    const cached = await next.evaluate(async (url) => {
      const names = await caches.keys();
      return Promise.all(
        names.map(
          async (key) =>
            (await (await caches.open(key)).match(url)) !== undefined,
        ),
      );
    }, samAPI);
    expect(cached).not.toContain(true);
    await context.setOffline(true);
    const migrated = await next.reload();
    expect(migrated?.fromServiceWorker()).toBe(true);
    await ready(next);
    await checkVersion(next, versionPath, "two");
    expect(await readSave(next)).toMatchObject({
      name,
      world: "london-cafe",
      position: location,
      interactions: ["london-cafe-sam"],
    });
    const noAPI = await next.evaluate(
      async (url) =>
        fetch(url, { cache: "no-store" }).then(
          () => false,
          () => true,
        ),
      samAPI,
    );
    expect(noAPI).toBe(true);
    await info.attach("generated-worker-cache-versions", {
      body: JSON.stringify({
        old: deployments.one.cache,
        active: deployments.two.cache,
        keysWhileWaiting,
      }),
      contentType: "application/json",
    });
    await next.close();
  } finally {
    await context.setOffline(false);
    await fixture.close();
  }
});
