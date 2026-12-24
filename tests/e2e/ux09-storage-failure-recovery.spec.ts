import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("a queued IndexedDB open does not strand the game before local backup recovery", async ({
  context,
  page,
}) => {
  const key = "lingotrip:profile:v1";
  const snapshot = JSON.stringify({
    profile: {
      ...fresh("pek-arrivals"),
      name: "Minh An",
      position: { x: 8.04, y: 5.6 },
      journey: { wallet: 321, passport: true, bag: true },
    },
    at: 44,
  });
  const blocker = await context.newPage();
  try {
    // Use the real browser store, but do not let a second app initialize it.
    await blocker.goto("/icon.svg");
    await blocker.evaluate(
      async ({ key, snapshot }) => {
        localStorage.setItem(key, snapshot);
        const request = indexedDB.open("lingotrip", 1);
        const connection = await new Promise<IDBDatabase>((resolve, reject) => {
          request.onupgradeneeded = () =>
            request.result.createObjectStore("progress");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        // A version 2 open waits behind the kept-alive version 1 connection.
        // The app's version 1 open then queues behind that pending request.
        Object.defineProperty(globalThis, "ltStorageTestConnection", {
          value: connection,
        });
        const upgrade = indexedDB.open("lingotrip", 2);
        await new Promise<void>((resolve, reject) => {
          upgrade.onblocked = () => resolve();
          upgrade.onerror = () => reject(upgrade.error);
          upgrade.onsuccess = () =>
            reject(new Error("Expected blocked upgrade"));
        });
      },
      { key, snapshot },
    );
    await page.addInitScript(() => {
      const requests: IDBOpenDBRequest[] = [];
      const open = indexedDB.open.bind(indexedDB);
      Object.defineProperty(globalThis, "ltStorageTestOpens", {
        value: requests,
      });
      indexedDB.open = (name, version) => {
        const request = open(name, version);
        if (name === "lingotrip") requests.push(request);
        return request;
      };
    });
    // The blocker tab opened last. A phone page behind it does not draw frames.
    await page.bringToFront();
    await page.goto("/?mode=travel");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    await expect(stage.locator("canvas")).toHaveAttribute(
      "data-scene",
      "pek-arrivals",
      {
        timeout: 10_000,
      },
    );
    await expect(stage).toHaveAttribute("data-position", "8.04,5.60");
    await expect(
      page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
    ).toContainText("321 CNY");
    await expect(
      page.getByRole("button", { name: "Hồ sơ lữ khách" }),
    ).toContainText("Minh An");
    const observations = await page.evaluate((key) => {
      const requests = Reflect.get(
        globalThis,
        "ltStorageTestOpens",
      ) as IDBOpenDBRequest[];
      return {
        states: requests.map((request) => request.readyState),
        stored: localStorage.getItem(key),
      };
    }, key);
    expect(observations.states).toEqual(["pending"]);
    expect(observations.stored).toBe(snapshot);
  } finally {
    await blocker.close();
  }
});
