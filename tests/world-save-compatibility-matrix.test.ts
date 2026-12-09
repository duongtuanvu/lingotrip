import assert from "node:assert/strict";
import { test } from "node:test";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { beihaiPark } from "../apps/web/src/beihai-park.ts";
import { convenienceInterior } from "../apps/web/src/convenience-interior.ts";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import { hotelGuestRoom } from "../apps/web/src/hotel-guest-room.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import { hutongLane } from "../apps/web/src/hutong-lane.ts";
import { londonCafeInterior } from "../apps/web/src/london-cafe-interior.ts";
import { londonTubePlatform } from "../apps/web/src/london-tube-platform.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { marketFloorPosition } from "../apps/web/src/market-floor-position.ts";
import { palaceCourtyard } from "../apps/web/src/palace-courtyard.ts";
import { restaurantInterior } from "../apps/web/src/restaurant-interior.ts";
import { browserSavePosition, restore } from "../apps/web/src/save.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";
import { stationPlatform } from "../apps/web/src/station-platform.ts";
import { stationTrainVestibule } from "../apps/web/src/station-train-vestibule.ts";
import { tutorialCourtyard } from "../apps/web/src/tutorial-courtyard.ts";
import { tutorialStation } from "../apps/web/src/tutorial-station.ts";
import { worldById, worlds } from "../packages/core/content.ts";
import {
  experienceOwnsWorld,
  experienceStorageKey,
  experiences,
  type ExperienceId,
} from "../packages/core/experiences.ts";
import { fresh, readProfile, type Profile } from "../packages/core/profile.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

const transitions = [
  ["courtyard", "tutorial", tutorialCourtyard],
  ["station", "tutorialStation", tutorialStation],
  ["pek-arrivals", "airport", airportArrivals],
  ["dongzhimen", "station", stationPlatform],
  ["dongcheng", "dongcheng", dongchengStreet],
  ["hutong", "hutong", hutongLane],
  ["hotel", "hotel", hotelInterior],
  ["restaurant", "restaurant", restaurantInterior],
  ["convenience", "convenience", convenienceInterior],
  ["beihai", "beihai", beihaiPark],
  ["palace", "palace", palaceCourtyard],
  ["london-tube", "londonTube", londonTubePlatform],
  ["london-cafe", "londonCafe", londonCafeInterior],
] as const;

function sample(base: World, predicate: (p: Point) => boolean) {
  for (let y = 0.25; y < base.height; y += 0.5)
    for (let x = 0.25; x < base.width; x += 0.5) {
      const point = { x, y };
      if (predicate(point)) return point;
    }
  return undefined;
}

function boundaryPoints(w: World): Point[] {
  return [
    { x: -0.001, y: w.height / 2 },
    { x: w.width, y: w.height / 2 },
    { x: w.width / 2, y: -0.001 },
    { x: w.width / 2, y: w.height },
    { x: Number.NaN, y: w.height / 2 },
    { x: w.width / 2, y: Number.POSITIVE_INFINITY },
    { x: Number.NEGATIVE_INFINITY, y: w.height / 2 },
  ];
}

function owner(id: string): ExperienceId {
  const owners = (Object.keys(experiences) as ExperienceId[]).filter((e) =>
    experienceOwnsWorld(e, id),
  );
  assert.equal(owners.length, 1, id);
  return owners[0];
}

function scenarioProfile(base: World, position: Point): Profile {
  const experience = owner(base.id);
  const profile = fresh(base.id);
  return {
    ...profile,
    position: { ...position },
    name: experience === "beijing" ? "An Nhiên" : "Jamie",
    avatar: "traveler-male",
    visited: [...new Set([experiences[experience].start, base.id])],
    interactions: [base.id + "-fixture", "previous-encounter"],
    settings: { reducedMotion: true, largeText: true },
    ...(profile.journey
      ? { journey: { ...profile.journey, wallet: 241 } }
      : {}),
  };
}

test("save compatibility matrix accounts for every authored map exactly once", () => {
  const explicit = [
    ...transitions.map(([id]) => id),
    "market",
    "hotel-guest-room",
    "dongzhimen-train-vestibule",
  ];
  assert.deepEqual(explicit.sort(), worlds.map((w) => w.id).sort());
});

for (const [id, flag, layout] of transitions) {
  test(
    id +
      ": current, historical URL and fallback maintain safe coordinates and identity",
    () => {
      const base = worldById.get(id)!,
        active = layout(base);
      const preview =
          id === "restaurant"
            ? "?interior=restaurant"
            : "?" + flag + "=layered",
        fallback = "?" + flag + "=legacy";
      assert.equal(sceneLayout(id, "").layered, true);
      assert.equal(sceneLayout(id, preview).layered, true);
      assert.equal(sceneLayout(id, fallback).layered, false);
      for (const query of ["", preview, fallback])
        for (const invalid of boundaryPoints(base))
          assert.equal(
            browserSavePosition(base, invalid, query),
            null,
            JSON.stringify(invalid),
          );

      const insideButBlocked = { x: 0, y: base.height / 2 };
      assert.equal(canStand(base, insideButBlocked), false);
      assert.equal(canStand(active, insideButBlocked), false);
      assert.deepEqual(
        browserSavePosition(base, insideButBlocked, fallback),
        base.spawn,
      );
      const fromEdge = browserSavePosition(base, insideButBlocked, "");
      assert.ok(
        fromEdge && canStand(active, fromEdge),
        "recover inside a blocked border",
      );
      assert.deepEqual(
        browserSavePosition(base, insideButBlocked, preview),
        fromEdge,
      );

      const shared = sample(
        base,
        (p) => canStand(base, p) && canStand(active, p),
      );
      const old = sample(
        base,
        (p) => canStand(base, p) && !canStand(active, p),
      );
      const current = sample(
        base,
        (p) => canStand(active, p) && !canStand(base, p),
      );
      assert.ok(shared, "common position");
      assert.ok(old, "legacy-only position");
      assert.ok(current, "layered-only position");

      for (const query of ["", preview, fallback])
        assert.deepEqual(browserSavePosition(base, shared, query), shared);
      assert.deepEqual(browserSavePosition(base, old, fallback), old);
      assert.deepEqual(
        browserSavePosition(base, current, fallback),
        base.spawn,
      );
      assert.ok(
        canStand(base, base.spawn),
        "legacy fallback must be standable",
      );
      for (const query of ["", preview])
        assert.deepEqual(browserSavePosition(base, current, query), current);

      const migrated = browserSavePosition(base, old, "");
      assert.ok(
        migrated && canStand(active, migrated),
        "old position safely recovered",
      );
      assert.ok(
        distance(
          route(active, active.spawn, migrated, 0.1).at(-1) ?? active.spawn,
          migrated,
        ) <= 0.12,
        "recovered point connected to entry",
      );
      assert.deepEqual(browserSavePosition(base, old, preview), migrated);
      assert.deepEqual(
        browserSavePosition(base, migrated, ""),
        migrated,
        "recovery is stable",
      );

      for (const [position, query, result] of [
        [old, "", migrated],
        [current, fallback, base.spawn],
      ] as const) {
        const input = scenarioProfile(base, position);
        const before = structuredClone(input);
        const restored = readProfile(input, (w, p) =>
          browserSavePosition(w, p, query),
        );
        assert.deepEqual(restored, { ...before, position: result });
        assert.deepEqual(input, before, "input profile not rewritten");
      }
    },
  );
}

test("market keeps shared profile and extended presentation coordinates distinct", () => {
  const base = worldById.get("market")!,
    plan = designMarketFloor(base);
  const position = { x: 18.75, y: 9.75 };
  assert.ok(position.x >= base.width && canStand(plan, position));
  const input = scenarioProfile(base, base.spawn);
  const before = structuredClone(input);
  for (const query of [
    "",
    "?market=legacy",
    "?layered=market",
    "?layered=market&marketLayout=polish",
  ]) {
    for (const invalid of [
      ...boundaryPoints(base),
      { x: 0, y: base.height / 2 },
      position,
    ])
      assert.equal(browserSavePosition(base, invalid, query), null);
    assert.deepEqual(
      readProfile(input, (w, p) => browserSavePosition(w, p, query)),
      before,
    );
  }
  const state = marketFloorPosition(plan);
  assert.ok(state.move(position));
  assert.deepEqual(state.load(), position);
  assert.deepEqual(input, before);
});

test("restore validates journey ownership and preserves the correct profile via in-memory storage fallback", async () => {
  const key = "lingotrip:profile:v1";
  const beijing = scenarioProfile(worldById.get("palace")!, { x: 7.9, y: 6 });
  const london = scenarioProfile(worldById.get("london-cafe")!, {
    x: 5.55,
    y: 5.2,
  });
  const borrowed = { ...beijing, visited: [...beijing.visited, "london-tube"] };
  const store = new Map([
    [experienceStorageKey(key, "beijing"), JSON.stringify(borrowed)],
    [
      experienceStorageKey(key, "london"),
      JSON.stringify({ profile: london, at: 42 }),
    ],
  ]);
  assert.equal(store.size, 2);
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
    },
  });
  try {
    const before = [...store];
    assert.deepEqual(await restore("beijing", ""), beijing);
    assert.deepEqual(await restore("london", ""), london);
    assert.deepEqual(
      [...store],
      before,
      "restore must not rewrite either profile",
    );
    store.set(experienceStorageKey(key, "london"), JSON.stringify(beijing));
    assert.deepEqual(
      await restore("london", ""),
      fresh(experiences.london.start),
    );
    assert.deepEqual(await restore("beijing", ""), beijing);
    store.set(experienceStorageKey(key, "london"), JSON.stringify(london));
    store.set(experienceStorageKey(key, "beijing"), JSON.stringify(london));
    assert.deepEqual(
      await restore("beijing", ""),
      fresh(experiences.beijing.start),
    );
    assert.deepEqual(await restore("london", ""), london);
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("hotel room save is safe in both hotel renderer modes without creating a new journey", () => {
  const raw = worldById.get("hotel-guest-room")!;
  const room = hotelGuestRoom(raw);
  const bed = room.entities.find((item) => item.id === "guest-room-bed")!;
  const guest = scenarioProfile(raw, bed);
  assert.equal(owner(room.id), "beijing");
  assert.ok(!canStand(room, bed));
  const corrected = browserSavePosition(raw, bed, "");
  assert.ok(corrected && canStand(room, corrected));
  assert.deepEqual(browserSavePosition(raw, corrected, ""), corrected);
  assert.deepEqual(browserSavePosition(raw, bed, "?hotel=legacy"), corrected);
  for (const invalid of boundaryPoints(raw))
    assert.equal(browserSavePosition(raw, invalid, ""), null);
  const restored = readProfile(guest, (w, p) => browserSavePosition(w, p, ""));
  assert.equal(restored?.world, room.id);
  assert.equal(restored?.journey?.wallet, 241);
  assert.deepEqual(restored?.interactions, guest.interactions);
  assert.deepEqual(restored?.position, corrected);
});

test("train room save keeps Beijing ownership and a reachable local position", () => {
  const base = worldById.get("dongzhimen-train-vestibule")!;
  const room = stationTrainVestibule(base);
  const blocked = { x: 0.8, y: 2.9 };
  assert.ok(!canStand(room, blocked));
  const corrected = browserSavePosition(base, blocked, "");
  assert.ok(corrected && canStand(room, corrected));
  assert.deepEqual(
    browserSavePosition(base, blocked, "?station=legacy"),
    corrected,
  );
  assert.equal(owner(base.id), "beijing");
  for (const invalid of boundaryPoints(base))
    assert.equal(browserSavePosition(base, invalid, ""), null);
  const profile = scenarioProfile(base, room.spawn);
  assert.deepEqual(
    readProfile(profile, (w, p) => browserSavePosition(w, p, "")),
    profile,
  );
});
