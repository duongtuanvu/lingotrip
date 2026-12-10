import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceLogisticsCareer,
  inspectLogisticsCareer,
  logisticsCareerKey,
} from "../apps/web/src/life-logistics-career.ts";
import {
  applyLogistics,
  claimLogisticsWage,
  legacyLogisticsKey,
} from "../apps/web/src/life-logistics-storage.ts";
import { writeLifeWallet } from "../apps/web/src/life-wallet-storage.ts";
const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
const wallet = "lingotrip:life:wallet:v1:china";
function fixture() {
  const writes = new Map<string, string>();
  const io = {
    getItem: (key: string) => writes.get(key) ?? null,
    setItem: (key: string, data: string) => void writes.set(key, data),
  };
  const locks = {
    request: async (_: string, body: () => unknown) => body(),
  } as Pick<LockManager, "request">;
  return { writes, io, locks };
}

test("only a paid logistics completion unlocks the optional career task", async () => {
  const { io, locks, writes } = fixture();
  assert.equal(inspectLogisticsCareer(scope, io), undefined);
  await writeLifeWallet(scope, { kind: "initialize" }, io, locks);
  await writeLifeWallet(
    scope,
    {
      kind: "transact",
      expectedRevision: 0,
      entry: { kind: "wage", shiftId: "hotel-practice", amountFen: 800 },
    },
    io,
    locks,
  );
  await writeLifeWallet(
    scope,
    {
      kind: "transact",
      expectedRevision: 1,
      entry: { kind: "wage", shiftId: "logistics-day-2", amountFen: 600 },
    },
    io,
    locks,
  );
  writes.set(
    legacyLogisticsKey,
    JSON.stringify({ version: 1, day: 1, phase: "handed-off" }),
  );
  assert.equal(
    inspectLogisticsCareer(scope, io),
    undefined,
    "unpaid/foreign/future jobs do not unlock",
  );
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
    "unavailable",
  );
  assert.equal(writes.has(logisticsCareerKey), false);
});

test("career progress requires the right world objects and answer, and never mutates money", async () => {
  const { io, locks, writes } = fixture();
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  assert.equal(inspectLogisticsCareer(scope, io), undefined, "not paid yet");
  assert.equal(await claimLogisticsWage(scope, 1, io, locks), "paid");
  assert.equal(
    inspectLogisticsCareer({ ...scope, role: "hospitality" }, io),
    undefined,
  );
  assert.equal(
    inspectLogisticsCareer({ ...scope, destination: "uk" }, io),
    undefined,
  );
  assert.equal(inspectLogisticsCareer(scope, io), "invited");
  const paid = io.getItem(wallet);
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
    "saved",
  );
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "confirm", "order", io, locks),
    "unavailable",
  );
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
    "unavailable",
  );
  assert.equal(
    await advanceLogisticsCareer(
      scope,
      "market-scale",
      "confirm",
      "quantity",
      io,
      locks,
    ),
    "wrong",
  );
  assert.equal(inspectLogisticsCareer(scope, io), "accepted");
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
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
    "unavailable",
  );
  assert.equal(inspectLogisticsCareer(scope, io), "appointed");
  assert.equal(io.getItem(wallet), paid);
  writes.set(logisticsCareerKey, "corrupted");
  assert.equal(inspectLogisticsCareer(scope, io), undefined);
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
    "unavailable",
  );
  assert.equal(io.getItem(logisticsCareerKey), "corrupted");
});
