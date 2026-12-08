import test from "node:test";
import assert from "node:assert/strict";
import { chinaWorlds, worldById } from "../packages/core/content.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";
import { canStand, distance, move, route } from "../packages/core/world.ts";
test("Beijing pack keeps ten distinct themes and all eleven NPC professions", () => {
  assert.equal(chinaWorlds.length, 10);
  assert.equal(new Set(chinaWorlds.map((w) => w.theme)).size, 10);
  const roles = new Set(
    chinaWorlds.flatMap((w) =>
      w.entities.filter((e) => e.kind === "npc").map((e) => e.role),
    ),
  );
  for (const role of [
    "Nhân viên sân bay",
    "Nhân viên nhập cảnh",
    "Tài xế taxi",
    "Nhân viên bán vé",
    "Lễ tân",
    "Chủ cửa hàng",
    "Nhân viên nhà hàng",
    "Người bán hàng rong",
    "Hướng dẫn viên",
    "Người dân",
    "Khách du lịch",
  ])
    assert.ok(roles.has(role), role);
});
test("every Beijing portal is reachable on foot and connects both directions", () => {
  const reached = new Set(["pek-arrivals"]),
    queue = ["pek-arrivals"];
  for (let i = 0; i < queue.length; i++) {
    const w = worldById.get(queue[i])!;
    for (const e of w.entities.filter((e) => e.target)) {
      const steps = route(w, w.spawn, e, 1.02);
      let current = w.spawn;
      for (const p of steps) {
        assert.ok(canStand(w, p), w.id + "/" + e.id);
        current = move(w, current, { x: p.x - current.x, y: p.y - current.y });
      }
      assert.ok(
        distance(current, e) <= 1.28,
        w.id + "/" + e.id + " is unreachable",
      );
      const destination = worldById.get(e.target!)!;
      assert.ok(
        destination.entities.some((other) => other.target === w.id),
        w.id + "/" + e.id + " missing return",
      );
      if (!reached.has(e.target!)) {
        reached.add(e.target!);
        queue.push(e.target!);
      }
    }
  }
  assert.equal(reached.size, 10);
});
test("new arrivals get the starter kit; old guest saves retain names and positions", () => {
  const newGuest = fresh();
  assert.equal(newGuest.world, "pek-arrivals");
  assert.deepEqual(newGuest.journey, {
    wallet: 300,
    passport: true,
    bag: true,
  });
  assert.equal(
    readProfile({
      ...newGuest,
      journey: { wallet: -1, passport: true, bag: true },
    }),
    null,
  );
  const old = fresh("courtyard");
  assert.equal(readProfile(old)?.world, "courtyard");
  assert.equal(readProfile(old)?.journey, undefined);
  assert.equal(
    readProfile({
      ...newGuest,
      journey: { wallet: 135, passport: true, bag: true },
    })?.journey?.wallet,
    135,
  );
});
