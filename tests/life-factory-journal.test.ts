import assert from "node:assert/strict";
import test from "node:test";
import { readFactoryCareerJournal } from "../apps/web/src/life-factory-journal.ts";
import { factoryQuarantineBox } from "../packages/core/life-factory-quarantine.ts";
import { factoryQuarantineKey } from "../apps/web/src/life-factory-quarantine-storage.ts";
import { factoryQualityKey } from "../apps/web/src/life-factory-quality-storage.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";

const scope = { destination: "china", role: "factory" } as const;
const title = "Kiểm tra nhãn thùng giấy";
const at = (day: number, hour: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60);
const snapshot = (attempt: unknown, completion: unknown = null) =>
  JSON.stringify({ version: 1, attempt, completion });
const attempt = (day: number, inspectedMask: number) => ({
  version: 1,
  day,
  inspectedMask,
});
const completed = (day: number) => ({ version: 1, day, stage: "reported" });
function read(
  raw: string | null,
  day = 1,
  hour = 8,
  hold: string | null = null,
) {
  let reads = 0;
  const storage = {
    getItem(key: string) {
      if (key === factoryQuarantineKey) return hold;
      assert.equal(key, factoryQualityKey);
      reads++;
      return raw;
    },
    setItem() {
      assert.fail("read-only journal must not attempt writes");
    },
  };
  const result = readFactoryCareerJournal(scope, storage, at(day, hour));
  assert.equal(reads, 1, "one scoped journal read");
  return result;
}

test("journal hidden for unsupported role or destination without touching storage", () => {
  const storage = {
    getItem() {
      assert.fail("hidden scope must not read customer data");
    },
  };
  assert.deepEqual(
    readFactoryCareerJournal({ ...scope, role: "student" }, storage, at(1, 8)),
    { state: "hidden" },
  );
  assert.deepEqual(
    readFactoryCareerJournal(
      { ...scope, destination: "uk" },
      storage,
      at(1, 8),
    ),
    { state: "hidden" },
  );
});
test("unstarted factory activity is available only during the logical shift", () => {
  assert.equal(read(null).state, "available");
  assert.equal(read(null, 1, 7).state, "not-started");
  assert.equal(read(null, 1, 12).state, "not-started");
  assert.equal(read(null, 6, 9).state, "not-started");
});
test("persisted mask selects the real next step during and outside the shift", () => {
  assert.deepEqual(read(snapshot(attempt(1, 5))), {
    title,
    state: "in-progress",
    detail: "Bạn đã đọc nhãn trên 2 trong 4 thùng giấy.",
    next: "Đến bàn kiểm tra để đọc nhãn trên các thùng giấy còn lại.",
    day: 1,
  });
  const inspected = snapshot(attempt(1, 15));
  assert.deepEqual(read(inspected), {
    title,
    state: "in-progress",
    detail: "Bạn đã đọc nhãn trên 4 trong 4 thùng giấy.",
    next: "Quay lại gặp quản ca Lâm để báo cáo số thùng, vị trí và lý do nhãn sai.",
    day: 1,
  });
  assert.deepEqual(read(inspected, 1, 13), {
    title,
    state: "in-progress",
    detail: "Bạn đã đọc nhãn trên 4 trong 4 thùng giấy.",
    next: "Hãy xem lịch làm rồi gặp quản ca Lâm trong ca tiếp theo.",
    day: 1,
  });
  assert.deepEqual(read(inspected, 2, 9), {
    title,
    state: "in-progress",
    detail: "Bạn đã đọc nhãn trên 4 trong 4 thùng giấy.",
    next: "Gặp quản ca Lâm để nhận yêu cầu cho ca hiện tại.",
    day: 1,
  });
});
test("persisted completion remains visible unless a later attempt replaces it", () => {
  assert.deepEqual(read(snapshot(null, completed(1)), 2, 13), {
    title,
    state: "completed",
    detail: "Bạn đã báo cáo đúng kết quả kiểm tra nhãn thùng giấy.",
    day: 1,
  });
  assert.equal(
    read(snapshot(attempt(2, 1), completed(1)), 2, 13).state,
    "in-progress",
  );
});
test("future, corrupt, inconsistent and inaccessible snapshots fail closed", () => {
  for (const stored of [
    "{",
    "[]",
    '{"version":2}',
    '{"version":1}',
    snapshot(attempt(1, 16)),
    snapshot(attempt(2, 1)),
    snapshot(null, completed(2)),
    snapshot(attempt(1, 3), completed(1)),
  ])
    assert.deepEqual(read(stored, 1, 13), { state: "unavailable", title });
  assert.deepEqual(
    readFactoryCareerJournal(
      scope,
      {
        getItem() {
          throw new Error("denied");
        },
      },
      at(1, 8),
    ),
    { state: "unavailable", title },
  );
});

test("factory journal follows the stored carton, after shift and without modifying H15", () => {
  const initial = snapshot(null, completed(1));
  const box = factoryQuarantineBox(1);
  const save = (stage: string) =>
    JSON.stringify({ version: 1, day: 1, box, stage });
  assert.match(
    JSON.stringify(read(initial, 1, 8, save("carrying"))),
    /Đặt thùng vào khu vực chờ xử lý/,
  );
  assert.match(
    JSON.stringify(read(initial, 1, 13, save("carrying"))),
    /ca tiếp theo/,
  );
  assert.equal(read(initial, 2, 13, save("reported")).state, "completed");
  assert.equal(read(initial, 1, 8, save("fake")).state, "unavailable");
});
