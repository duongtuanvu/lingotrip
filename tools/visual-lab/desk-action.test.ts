import assert from "node:assert/strict";
import test from "node:test";
import { canStand, route } from "../../packages/core/world.ts";
import {
  deskComposition,
  deskPose,
  deskPoseDurations,
  deskStillPose,
} from "./desk-action.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("uses every authored pose once, then idle; reduced motion stays on one pose", () => {
  let t = 0;
  for (const [pose, duration] of deskPoseDurations.entries()) {
    assert.equal(deskPose(t, false), pose);
    assert.equal(deskPose(t + duration - 0.1, false), pose);
    assert.equal(deskPose(t, true), deskStillPose);
    t += duration;
  }
  assert.equal(t, 1400);
  assert.equal(deskPose(t, false), null);
  assert.equal(deskPose(t * 10, false), null);
  assert.equal(deskPose(t * 10, true), deskStillPose);
});

test("notches the actual operator stance beside the desk and its affixed laptop", () => {
  const room = rooms.workplace;
  const world = roomGeometry(room);
  const desk = room.props.find((prop) => prop.workplaceKind === "desk")!;
  const { feet, laptop, mountM } = deskComposition(desk.visualAnchor!);
  assert.ok(canStand(world, feet));
  assert.ok(route(world, room.spawn, feet).length);
  assert.ok(route(world, desk.approach, feet).length);
  assert.ok(!canStand(world, laptop));
  assert.deepEqual(desk.attachments?.[0]?.point, laptop);
  assert.ok(Math.abs(laptop.y - feet.y - 0.601) < 1e-12);
  assert.equal(laptop.x, feet.x);
  assert.equal(mountM, 1.118);
});
