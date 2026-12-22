import { objectHint } from "../packages/core/object-hints.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chinaWorlds,
  isBeijingWorld,
  journeyStart,
  londonWorlds,
  worldById,
  worlds,
} from "../packages/core/content.ts";
import {
  experienceOwnsWorld,
  experienceStorageKey,
  experiences,
} from "../packages/core/experiences.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";
import rawHotel from "../content/worlds/beijing/hotel-guest-room.json" with { type: "json" };
import { canStand, loadWorld } from "../packages/core/world.ts";
import {
  buildRelease,
  locatePointRelease,
  releaseInput,
} from "../packages/language/release.ts";

const roomId = "hotel-guest-room";
const previous = [
  "courtyard",
  "station",
  "pek-arrivals",
  "dongzhimen",
  "dongcheng",
  "hutong",
  "hotel",
  "restaurant",
  "market",
  "convenience",
  "beihai",
  "palace",
  "london-tube",
  "london-cafe",
];

const bathroomClues = [
  [
    "guest-room-shower",
    0.48,
    5.87,
    "Vòi sen",
    "Bạn có thể dùng vòi sen để tắm trong khoang này.",
  ],
  [
    "guest-room-toilet",
    2.35,
    5.77,
    "Bồn cầu",
    "Bạn có thể xả nước bằng nút trên két nước của bồn cầu.",
  ],
] as const;

const roomFixtures = [
  ["guest-room-bed", 1.7, 1.55, "final-travel-bed", "床"],
  ["guest-room-wardrobe", 8.35, 1.05, "hotel-room-wardrobe", "衣柜"],
  ["guest-room-window", 5.15, 0.55, "journey-window", "窗户"],
  ["guest-room-desk", 8.3, 4, "hotel-room-desk", "书桌"],
  ["guest-room-chair", 7.6, 5.03, "facilities-chair", "椅子"],
  ["guest-room-lamp", 0.98, 3.25, "hotel-room-desk-lamp", "台灯"],
  ["guest-room-curtains", 6, 0.6, "final-travel-curtain", "窗帘"],
  ["guest-room-air-conditioner", 7.3, 0.6, "service-aircon", "空调"],
  ["guest-room-vanity", 1.05, 6.9, "hotel-room-vanity", "洗手台"],
] as const;

test("the guest room is Beijing-owned without changing 14 prior IDs, route lists or starts", () => {
  assert.deepEqual(
    worlds.map((w) => w.id),
    [...previous, roomId, "dongzhimen-train-vestibule"],
  );
  assert.deepEqual(
    chinaWorlds.map((w) => w.id),
    previous.slice(2, 12),
  );
  assert.deepEqual(
    londonWorlds.map((w) => w.id),
    previous.slice(12),
  );
  assert.equal(journeyStart.id, "pek-arrivals");
  assert.equal(experiences.beijing.start, "pek-arrivals");
  assert.equal(experiences.london.start, "london-tube");
  assert.deepEqual(experiences.beijing.worlds, chinaWorlds);
  assert.ok(isBeijingWorld(roomId));
  assert.ok(experienceOwnsWorld("beijing", roomId));
  assert.ok(!experienceOwnsWorld("london", roomId));
  assert.ok(experienceOwnsWorld("beijing", "courtyard"));
  assert.ok(!isBeijingWorld("courtyard"));
  assert.ok(!experienceOwnsWorld("london", "station"));
});

test("the finite room seeds exact anchors, local clue messages and the lobby return", () => {
  const room = worldById.get(roomId)!;
  assert.deepEqual(
    [room.width, room.height, room.theme],
    [10, 9, "hotel-room"],
  );
  assert.deepEqual(room.spawn, { x: 4.8, y: 7.45 });
  assert.ok(canStand(room, room.spawn));
  const { id, kind, target, x, y } = room.entities.find(
    (entity) => entity.id === "leave-guest-room",
  )!;
  assert.deepEqual(
    { id, kind, target, x, y },
    {
      id: "leave-guest-room",
      kind: "portal",
      target: "hotel",
      x: 4.8,
      y: 8.05,
    },
  );
  assert.equal(
    room.entities.length,
    roomFixtures.length + bathroomClues.length + 1,
  );
  for (const [id, x, y] of [...roomFixtures, ...bathroomClues]) {
    const target = room.entities.find((entity) => entity.id === id)!;
    assert.deepEqual(
      { kind: target.kind, x: target.x, y: target.y },
      { kind: "object", x, y },
    );
    assert.ok(target.label);
    assert.match(objectHint(room.id, target.id) ?? "", /^.+[.!?]$/u);
    assert.doesNotMatch(
      objectHint(room.id, target.id) ?? "",
      /\p{Script=Han}/u,
    );
  }
  for (const [id, , , label, message] of bathroomClues) {
    const fixture = room.entities.find((e) => e.id === id)!;
    assert.equal(fixture.label, label);
    assert.equal(objectHint(room.id, fixture.id), message);
  }
  assert.equal(
    objectHint(room.id, "guest-room-bed"),
    "Đây là chiếc giường để khách nghỉ ngơi sau một ngày đi tham quan.",
  );
});

test("saved lobby, tutorial and London positions still deserialize and room starts keep a Beijing kit", () => {
  for (const id of ["hotel", "courtyard", "station", "london-cafe", roomId]) {
    const old = { ...fresh(id), name: "Minh An" };
    assert.deepEqual(readProfile(JSON.parse(JSON.stringify(old))), old);
  }
  const stay = fresh(roomId);
  assert.deepEqual(stay.position, { x: 4.8, y: 7.45 });
  assert.deepEqual(stay.journey, { wallet: 300, passport: true, bag: true });
  assert.equal(fresh("london-cafe").journey, undefined);
  assert.equal(experienceStorageKey("fixture", "beijing"), "fixture");
  assert.equal(experienceStorageKey("fixture", "london"), "fixture:london");
});

test("all nine room fixtures resolve one reviewed-scope Mandarin word and linked example by stable ID", async () => {
  const release = await buildRelease(releaseInput, "2026-12-09T00:00:00Z");
  for (const [id, , , wordId, lemma] of roomFixtures) {
    const items = locatePointRelease(release, "zh-Hans-CN", roomId, id);
    const lesson = items.find((item) => item.kind === "lesson");
    const words = items.filter((item) => item.kind === "vocabulary");
    assert.equal(lesson?.id, "hotel-guest-room-vocabulary");
    assert.deepEqual(
      lesson.payload.interactions.map((point) => point.entityId),
      [id],
    );
    assert.equal(words.length, 1, id);
    assert.equal(words[0].id, wordId);
    assert.equal(words[0].payload.lemma, lemma);
    assert.ok(words[0].payload.senses[0]?.meaningVi);
    assert.equal(words[0].status, "PUBLISHED");
    assert.ok(
      items.some(
        (item) =>
          item.kind === "example" &&
          item.payload.vocabulary.some((ref) => ref.id === wordId),
      ),
    );
    assert.deepEqual(locatePointRelease(release, "en-GB", roomId, id), []);
  }
  assert.deepEqual(
    locatePointRelease(release, "zh-Hans-CN", roomId, "leave-guest-room"),
    [],
  );
  for (const [id] of bathroomClues)
    assert.deepEqual(locatePointRelease(release, "zh-Hans-CN", roomId, id), []);
});

test("static maps reject arbitrary dialogue instead of publishing it as a clue", () => {
  const map = structuredClone(rawHotel);
  const bed = map.layers
    .flatMap((layer) => layer.objects ?? [])
    .find((o) => o.name === "guest-room-bed")!;
  bed.properties!.push({
    name: "message",
    type: "string",
    value: "Never ship legacy dialogue",
  });
  assert.throws(() => loadWorld(map), /Unreviewed messages/);
  assert.equal(objectHint("hotel", "guest-room-bed"), undefined);
});
