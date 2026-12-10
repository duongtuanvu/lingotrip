import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  airportOverheard,
  airportOverheardView,
  initialAirportOverheard,
  joinAirportOverheard,
  pulseAirportOverheard,
  type AirportOverheardContext,
  type AirportOverheardState,
} from "../packages/core/life-overheard-scene.ts";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

const airport = airportArrivals(worldById.get("pek-arrivals")!);
const ctx: AirportOverheardContext = {
  mode: "life",
  destination: "china",
  world: airport.id,
  opted: true,
  clock: createLifeClock(480),
  player: airportOverheard.listener,
  actors: airport.entities.filter(({ kind }) => kind === "npc"),
  clear: true,
  hidden: false,
  modal: false,
};
const start = () => pulseAirportOverheard(initialAirportOverheard, ctx, 0);
function ticks(s: AirportOverheardState, n: number) {
  for (let i = 0; i < n; i++) s = pulseAirportOverheard(s, ctx, 100);
  return s;
}

test("both speaker anchors and the listener are reachable with actual arrivals geometry", () => {
  assert.ok(canStand(airport, airportOverheard.listener));
  assert.ok(
    distance(
      route(airport, airport.spawn, airportOverheard.listener).at(-1)!,
      airportOverheard.listener,
    ) < 0.11,
  );
  for (const [id, at] of Object.entries(airportOverheard.actors)) {
    const actor = airport.entities.find((entity) => entity.id === id);
    assert.ok(actor && distance(actor, at) < 0.02);
  }
});

test("requires explicit Beijing Life, canonical time, clear coverage and distinct actors", () => {
  const liu = ctx.actors.find((actor) => actor.id === "liu")!;
  const zhang = ctx.actors.find((actor) => actor.id === "zhang")!;
  for (const bad of [
    { mode: "travel" },
    { destination: "uk" },
    { world: "market" },
    { opted: false },
    { clock: undefined },
    { clock: createLifeClock(479) },
    { clock: createLifeClock(720) },
    { player: { x: 8, y: 8 } },
    { clear: false },
    { actors: [liu] },
    { actors: [...ctx.actors, liu] },
    { actors: [liu, { ...zhang, x: 12.99 }] },
  ])
    assert.deepEqual(
      pulseAirportOverheard(initialAirportOverheard, { ...ctx, ...bad }, 100),
      initialAirportOverheard,
    );
});

test("four alternating turns with optional question, response, and no automatic replay", () => {
  let s = start();
  for (const speaker of ["liu", "zhang", "liu", "zhang"]) {
    const v = airportOverheardView(s, ctx);
    assert.equal(v && "turn" in v ? v.turn?.speaker : undefined, speaker);
    s = ticks(s, 50);
  }
  assert.deepEqual(s, { stage: "finished", joined: false });
  assert.deepEqual(ticks(s, 500), s);
  assert.deepEqual(airportOverheardView(s, ctx), { canJoin: true });
  const joined = joinAirportOverheard(s, ctx);
  assert.deepEqual(
    joined?.turns.map((t) => t.speaker),
    ["player", "zhang"],
  );
  assert.equal(joinAirportOverheard(joined!.state, ctx), undefined);
});

test("pause hides the line and discards catch-up; once left, the scene does not restart", () => {
  const s = ticks(start(), 17);
  for (const pause of [{ hidden: true }, { modal: true }]) {
    assert.deepEqual(pulseAirportOverheard(s, { ...ctx, ...pause }, 100), s);
    assert.equal(airportOverheardView(s, { ...ctx, ...pause }), undefined);
  }
  assert.deepEqual(pulseAirportOverheard(s, ctx, 3000), s);
  assert.deepEqual(ticks(s, 33), { stage: "running", turn: 1, elapsedMs: 0 });
  for (const moved of [
    { player: { x: 8, y: 8 } },
    { world: "dongcheng" },
    { opted: false },
  ]) {
    const off = pulseAirportOverheard(s, { ...ctx, ...moved }, 100);
    assert.deepEqual(off, { stage: "closed" });
    assert.deepEqual(ticks(off, 500), off);
  }
});
