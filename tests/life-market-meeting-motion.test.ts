import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, type Point } from "../packages/core/world.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  marketAppointment as fixture,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import {
  desiredMarketMeetingPlace,
  startMarketMeetingMotion,
  stepMarketMeetingMotion,
} from "../apps/web/src/life-market-meeting-motion.ts";
const base = designMarketFloor(worldById.get("market")!);
const home = base.entities.find((e) => e.id === "sun")!;
const side = { x: 9.25, y: 9.85 };

test("existing appointment window and attended interval control when the NPC comes or returns", () => {
  const input: MarketAppointmentInput = {
    scope: {
      mode: "life",
      destination: "china",
      world: "market",
      role: "logistics",
      preview: true,
    },
    clock: createLifeClock(1440 + 735),
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    record: {
      version: 1,
      sourceDay: 1,
      stage: "scheduled",
      day: 2,
      slot: 735,
      rescheduled: false,
    },
  };
  assert.equal(desiredMarketMeetingPlace(input), "meeting");
  const record = {
    version: 1,
    sourceDay: 1,
    stage: "met",
    day: 2,
    slot: 735,
    rescheduled: false,
  } as const;
  assert.equal(desiredMarketMeetingPlace({ ...input, record }), "meeting");
  assert.equal(
    desiredMarketMeetingPlace({
      ...input,
      record,
      clock: createLifeClock(1440 + 750),
    }),
    "post",
  );
  assert.equal(
    desiredMarketMeetingPlace({
      ...input,
      scope: { ...input.scope, preview: false },
    }),
    "post",
  );
});

test("takes actual intermediate positions, stops safely, and resumes when the aisle is clear", () => {
  let state = startMarketMeetingMotion(home);
  const pulse = (where: "post" | "meeting", player: Point, frames: number) => {
    const track: Point[] = [];
    for (let i = 0; i < frames; i++) {
      const result = stepMarketMeetingMotion(
        base,
        home,
        player,
        state,
        where,
        50,
        false,
      );
      if (result.world) assert.equal(canStand(result.world, player), true);
      state = result.journey;
      track.push(state.at);
    }
    return track;
  };
  assert.equal(
    stepMarketMeetingMotion(base, home, side, state, "meeting", 900, true)
      .journey,
    state,
  );
  assert.ok(
    new Set(pulse("meeting", side, 60).map((p) => JSON.stringify(p))).size > 5,
  );
  assert.ok(distance(state.at, fixture.actor) < 1e-6);
  assert.ok(
    stepMarketMeetingMotion(
      base,
      home,
      fixture.player,
      state,
      "meeting",
      50,
      false,
    ).settledAtMeeting,
  );
  pulse("post", fixture.player, 60);
  assert.ok(distance(state.at, home) > 0.1);
  pulse("post", side, 60);
  assert.ok(distance(state.at, home) < 1e-6);
});
