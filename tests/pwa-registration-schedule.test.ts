import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import {
  createWorkerScriptHold,
  installRegistrationProbe,
} from "../scripts/pwa-registration-schedule-probe.ts";

function fixture(mode: "baseline" | "after-draw", fails = false) {
  let now = 0,
    id = 0;
  const timers = new Map<number, { callback: () => void; at: number }>();
  const calls: { params: unknown[]; receiver: unknown }[] = [];
  const active = {} as ServiceWorkerRegistration;
  const originalDraw = () => 123;
  const fake = {
    navigator: {
      serviceWorker: {
        register(this: ServiceWorkerContainer, ...params: unknown[]) {
          calls.push({ params, receiver: this });
          return fails
            ? Promise.reject(new DOMException("Test", "AbortError"))
            : Promise.resolve(active);
        },
        controller: undefined,
      },
    },
    URL,
    location: {
      origin: "http://localhost:4100",
      href: "http://localhost:4100/",
    },
    Date: { now: () => 1000000 + now },
    performance: { now: () => now },
    setTimeout(callback: () => void, delay: number) {
      timers.set(++id, { callback, at: now + delay });
      return id;
    },
    clearTimeout(timerId: unknown) {
      timers.delete(Number(timerId));
    },
    CanvasRenderingContext2D: { prototype: { fillRect: originalDraw } },
  };
  const trace = installRegistrationProbe(
    { mode, fallbackMs: 2000, world: "pek-arrivals" },
    fake,
  );
  const worker = fake.navigator
    .serviceWorker as unknown as ServiceWorkerContainer;
  const advance = (delta: number) => {
    now += delta;
    for (const [timer, job] of timers) {
      if (job.at <= now) {
        timers.delete(timer);
        job.callback();
      }
    }
  };
  const draw = (
    world = "pek-arrivals",
    connected = true,
    renderer = "layered",
  ) =>
    fake.CanvasRenderingContext2D.prototype.fillRect.call({
      canvas: { isConnected: connected, dataset: { scene: world, renderer } },
    });
  return {
    calls,
    worker,
    active,
    advance,
    draw,
    trace,
    timers,
    fake,
    originalDraw,
  };
}

test("baseline forwards native receiver and arguments immediately", async () => {
  const f = fixture("baseline");
  const options = { scope: "/" };
  assert.equal(await f.worker.register("/sw.js", options), f.active);
  assert.deepEqual(f.calls[0], {
    params: ["/sw.js", options],
    receiver: f.worker,
  });
  assert.equal(f.trace.attempts[0].started?.reason, "baseline");
  assert.equal(f.trace.attempts[0].started?.ms, 0);
  assert.equal(f.timers.size, 0);
});

test("after-draw ignores detached, wrong-world and legacy surfaces", async () => {
  const f = fixture("after-draw");
  const result = f.worker.register("/sw.js");
  f.advance(37);
  f.draw("pek-arrivals", false);
  f.draw("hutong");
  f.draw("pek-arrivals", true, "perspective");
  assert.equal(f.calls.length, 0);
  f.advance(14);
  assert.equal(f.draw(), 123);
  assert.equal(await result, f.active);
  assert.equal(f.trace.firstDraw?.ms, 51);
  assert.equal(f.trace.attempts[0].started?.reason, "first-draw");
  assert.equal(f.trace.attempts[0].started?.ms, 51);
  assert.equal(f.timers.size, 0);
  assert.equal(
    f.fake.CanvasRenderingContext2D.prototype.fillRect,
    f.originalDraw,
  );
  f.advance(3000);
  assert.equal(f.calls.length, 1);
});

test("bounded fallback forwards every pending call exactly once", async () => {
  const f = fixture("after-draw");
  const first = f.worker.register("/sw.js");
  const second = f.worker.register("/sw.js", { scope: "/" });
  f.advance(1999);
  assert.equal(f.calls.length, 0);
  f.advance(1);
  await Promise.all([first, second]);
  for (const attempt of f.trace.attempts) {
    assert.equal(attempt.started?.reason, "timeout");
    assert.equal(attempt.started?.ms, 2000);
  }
  f.draw();
  assert.equal(f.calls.length, 2);
  assert.equal(f.timers.size, 0);
});

test("after-draw registers immediately if the real first draw already occurred", async () => {
  const f = fixture("after-draw");
  f.draw();
  f.advance(200);
  await f.worker.register(new URL("/sw.js", f.fake.location.origin));
  assert.equal(f.calls.length, 1);
  assert.equal(f.trace.attempts[0].started?.reason, "first-draw");
  assert.equal(f.trace.attempts[0].started?.ms, 200);
  assert.equal(f.timers.size, 0);
});

test("unrelated registrations are forwarded and native errors remain observable", async () => {
  const f = fixture("after-draw", true);
  await assert.rejects(f.worker.register("/sw.js?other=1"), {
    name: "AbortError",
  });
  assert.equal(f.trace.attempts.length, 0);
  const watched = assert.rejects(f.worker.register("/sw.js"), {
    name: "AbortError",
  });
  f.draw();
  await watched;
  assert.equal(f.trace.attempts[0].rejected?.name, "AbortError");
});

test("Playwright can serialize the injected function without module bindings", () => {
  const standalone = runInNewContext(
    "(" + installRegistrationProbe.toString() + ")",
  );
  const f = fixture("baseline");
  const trace = standalone(
    { mode: "baseline", fallbackMs: 2000, world: "pek-arrivals" },
    f.fake,
  );
  assert.equal(trace.attempts.length, 0);
});

test("the interruption gate observes but withholds the worker until release", async () => {
  const hold = createWorkerScriptHold();
  const sent: string[] = [];
  hold.dispatch(() => sent.push("closing page"));
  hold.dispatch(() => sent.push("reopening page"));
  await hold.firstRequest;
  assert.equal(sent.length, 0);
  hold.release();
  hold.release();
  hold.dispatch(() => sent.push("later requests"));
  assert.deepEqual(sent, ["closing page", "reopening page", "later requests"]);
});
