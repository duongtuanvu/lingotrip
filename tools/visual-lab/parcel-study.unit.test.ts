import test from "node:test";
import assert from "node:assert/strict";
import { canStand, distance, move, route } from "../../packages/core/world.ts";
import { rooms, roomGeometry } from "./rooms.ts";
import { attendant } from "./workplace-attendant.ts";
import {
  parcelApproach,
  parcelFrames,
  parcelModes,
  parcelPathAllows,
  parcelRoot,
  parcelStudyCollision,
  parcelStudyOrigin,
} from "./parcel-study.ts";

const room = rooms.workplace;
const withBox = roomGeometry({
  ...room,
  props: [...room.props, attendant, parcelStudyCollision],
});
const holding = roomGeometry({ ...room, props: [...room.props, attendant] });
test("normal approach honours floor parcel and reaches legal pickup point", () => {
  assert(!canStand(withBox, { x: 4.7, y: 4.62 }));
  assert(canStand(withBox, parcelStudyOrigin));
  let previous = room.spawn;
  for (const next of [
    ...route(withBox, room.spawn, parcelApproach),
    parcelStudyOrigin,
  ]) {
    const got = move(withBox, previous, {
      x: next.x - previous.x,
      y: next.y - previous.y,
    });
    assert(distance(got, next) < 1e-8);
    previous = got;
  }
});
test("bounded carry travels 0.38m and reverse clears actual room and attendant collision", () => {
  assert(parcelPathAllows(holding, parcelStudyOrigin, parcelModes.carry));
  const end = parcelRoot(10);
  assert(Math.abs(distance(parcelStudyOrigin, end) - 0.38) < 1e-8);
  assert(parcelPathAllows(holding, end, parcelModes.lowerAtOrigin));
  assert(canStand(withBox, parcelRoot(0)));
  assert.equal(parcelFrames[0].parcelLiftM, 0);
  assert.equal(parcelFrames[10].parcelLiftM, 0.795);
});
