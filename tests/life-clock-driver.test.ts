import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClockDriver } from "../apps/web/src/life-clock-driver.ts";

function fixture(
  commit: Parameters<typeof createLifeClockDriver>[0]["commit"],
) {
  let now = 0;
  let eligible = true;
  const driver = createLifeClockDriver({
    nowMs: () => now,
    isEligible: () => eligible,
    commit,
  });
  const step = (asOf: number) => {
    now = asOf;
    return driver.pulse("fast");
  };
  return {
    driver,
    step,
    setEligible: (value: boolean) => {
      eligible = value;
    },
  };
}

test("writes one canonical minute and samples a normal foreground session", async () => {
  const writes: number[] = [];
  const f = fixture(async (delta, allowed) => {
    assert(allowed());
    writes.push(delta);
    return true;
  });
  assert.equal(await f.step(0.9), "idle");
  assert.equal(await f.step(1500.9), "idle");
  assert.equal(await f.step(3000.9), "committed");
  assert.deepEqual(writes, [1]);
});

for (const mode of ["hidden", "external epoch"] as const) {
  test(`revalidates under the write lock after ${mode}, with no replay`, async () => {
    let unlock!: () => void;
    const held = new Promise<void>((resolve) => {
      unlock = resolve;
    });
    const mutations: number[] = [];
    const f = fixture(async (delta, allowed) => {
      await held;
      if (!allowed()) return false;
      mutations.push(delta);
      return true;
    });
    await f.step(0);
    await f.step(1500);
    const pending = f.step(3000);
    assert.equal(await f.step(3200), "pending");
    if (mode === "hidden") {
      f.setEligible(false);
      assert.equal(await f.step(3400), "idle");
      f.setEligible(true);
    } else f.driver.invalidate();
    unlock();
    assert.equal(await pending, "discarded");
    assert.deepEqual(mutations, []);
    assert.equal(await f.step(3500), "idle");
    assert.equal(await f.step(5000), "idle");
    assert.equal(await f.step(6500), "committed");
    assert.deepEqual(mutations, [1]);
  });
}

test("checks foreground even if the browser has not delivered another heartbeat", async () => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const f = fixture(async (_delta, allowed) => {
    await held;
    return allowed();
  });
  await f.step(0);
  await f.step(1500);
  const pending = f.step(3000);
  f.setEligible(false);
  release();
  assert.equal(await pending, "discarded");
});

test("overlapping heartbeats do not duplicate or catch up after a slow successful write", async () => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const writes: number[] = [];
  const f = fixture(async (delta, allowed) => {
    await held;
    assert(allowed());
    writes.push(delta);
    return true;
  });
  await f.step(0);
  await f.step(1500);
  const first = f.step(3000);
  assert.equal(await f.step(4500), "pending");
  assert.equal(await f.step(6000), "pending");
  release();
  assert.equal(await first, "committed");
  assert.equal(await f.step(6100), "idle");
  assert.deepEqual(writes, [1]);
});

for (const behavior of ["changed", "throw"] as const) {
  test(`a ${behavior} save requires a fresh interval before another write`, async () => {
    let calls = 0;
    const f = fixture(async () => {
      calls += 1;
      if (calls > 1) return true;
      if (behavior === "throw") throw new Error("Storage blocked");
      return false;
    });
    await f.step(0);
    await f.step(1500);
    assert.equal(await f.step(3000), "discarded");
    assert.equal(await f.step(3100), "idle");
    assert.equal(await f.step(4600), "idle");
    assert.equal(calls, 1);
    assert.equal(await f.step(6100), "committed");
    assert.equal(calls, 2);
  });
}
