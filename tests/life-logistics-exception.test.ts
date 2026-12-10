import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceLogisticsCareer } from "../apps/web/src/life-logistics-career.ts";
import {
  advanceLogisticsException,
  exceptionKey,
  inspectLogisticsException,
} from "../apps/web/src/life-logistics-exception.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../apps/web/src/life-logistics-storage.ts";

export const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
function fixture() {
  const data = new Map<string, string>();
  const io = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  return { io, data, locks };
}
async function appoint({ io, locks }: ReturnType<typeof fixture>) {
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  assert.equal(await claimLogisticsWage(scope, 1, io, locks), "paid");
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
    "saved",
  );
  assert.equal(
    await advanceLogisticsCareer(
      scope,
      "market-scale",
      "confirm",
      "order",
      io,
      locks,
    ),
    "saved",
  );
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
    "saved",
  );
}

test("H08 gates on appointment, holds mismatch at the right object, and only approves after verification", async () => {
  const f = fixture();
  const { io, locks, data } = f;
  const act = (
    at: Parameters<typeof advanceLogisticsException>[1],
    action: Parameters<typeof advanceLogisticsException>[2],
    choice?: string,
  ) => advanceLogisticsException(scope, at, action, choice, io, locks);
  assert.equal(inspectLogisticsException(scope, io), undefined);
  assert.equal(await act("sun", "accept"), "blocked");
  await appoint(f);
  const before = new Map(data);
  assert.equal(await act("packing-station", "accept"), "blocked");
  assert.equal(await act("sun", "accept"), "saved");
  assert.equal(await act("sun", "approve"), "blocked");
  assert.equal(await act("packing-station", "hold", "ship"), "ship");
  assert.equal(await act("packing-station", "hold", "item"), "item");
  assert.equal(inspectLogisticsException(scope, io), "accepted");
  assert.equal(await act("packing-station", "hold", "weight"), "saved");
  assert.equal(await act("packing-station", "check", "500"), "blocked");
  assert.equal(await act("market-scale", "check", "250"), "weight");
  assert.equal(await act("sun", "approve"), "blocked");
  assert.equal(await act("market-scale", "check", "500"), "saved");
  assert.equal(await act("sun", "approve"), "saved");
  assert.equal(await act("sun", "approve"), "blocked");
  assert.equal(inspectLogisticsException(scope, io), "approved");
  assert.equal(
    inspectLogisticsException({ ...scope, role: "hospitality" }, io),
    undefined,
  );
  data.delete(exceptionKey);
  assert.deepEqual(data, before);
});
test("H08 preserves unreadable saves and does not advance without a lock", async () => {
  const f = fixture();
  await appoint(f);
  assert.equal(
    await advanceLogisticsException(
      scope,
      "sun",
      "accept",
      undefined,
      f.io,
      undefined,
    ),
    "unavailable",
  );
  f.data.set(exceptionKey, '{"version":2,"stage":"accepted"}');
  assert.equal(inspectLogisticsException(scope, f.io), undefined);
  assert.equal(
    await advanceLogisticsException(
      scope,
      "sun",
      "accept",
      undefined,
      f.io,
      f.locks,
    ),
    "blocked",
  );
  assert.equal(f.data.get(exceptionKey), '{"version":2,"stage":"accepted"}');
});
