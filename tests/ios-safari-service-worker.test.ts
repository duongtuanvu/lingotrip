import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const origin = "https://lingotrip.example";
const legacy = "lingotrip-0123456789abcd";
const neighbor = "lingotrip-neighbor";
const shell = "/index.html";
const generated = fileURLToPath(
  new URL("../scripts/build-offline.mjs", import.meta.url),
);
const fixture = await mkdtemp(join(tmpdir(), "lingotrip-sw-unit-"));
let source: string;
try {
  const dist = join(fixture, "dist");
  await mkdir(dist);
  await writeFile(
    join(dist, "index.html"),
    "<!doctype html><title>LingoTrip</title>",
  );
  await writeFile(join(dist, "scene.js"), "/* demo */");
  execFileSync(process.execPath, [generated], { cwd: fixture });
  source = await readFile(join(dist, "sw.js"), "utf8");
} finally {
  await rm(fixture, { recursive: true, force: true });
}
const build = /^const CACHE="(lingotrip-v2-[a-f0-9]{14})"/m.exec(source)?.[1];
assert.ok(build);
const good = () =>
  Object.assign(
    new Response("<!doctype html>", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }),
  );
const oldHtml = { redirected: true, status: 200 };
type HarnessOptions = {
  keys?: string[];
  fetch?: (request: Request) => Promise<unknown>;
  badAsset?: boolean;
};
function harness(options: HarnessOptions = {}) {
  const cache = new Map<string, Map<string, unknown>>(
    (options.keys ?? []).map((key) => [key, new Map()]),
  );
  cache.get(legacy)?.set(shell, oldHtml);
  const fetched: Request[] = [];
  const precached: Request[] = [];
  const actions: string[] = [];
  const handlers = new Map<string, (e: unknown) => void>();
  runInNewContext(source, {
    URL,
    Request,
    Response,
    fetch: (req: Request) => {
      fetched.push(req);
      return options.fetch ? options.fetch(req) : Promise.resolve(good());
    },
    self: {
      location: { origin },
      addEventListener: (key: string, fn: (e: unknown) => void) =>
        handlers.set(key, fn),
      skipWaiting: () => {
        actions.push("skip");
      },
      clients: {
        claim: () => {
          actions.push("claim");
        },
      },
    },
    caches: {
      keys: async () => [...cache.keys()],
      delete: async (key: string) => cache.delete(key),
      open: async (key: string) => {
        if (!cache.has(key)) cache.set(key, new Map());
        const values = cache.get(key)!;
        return {
          match: async (url: string) => values.get(url),
          put: async (url: string, response: unknown) =>
            values.set(url, response),
          addAll: async (reqs: Request[]) => {
            precached.push(...reqs);
            if (options.badAsset) throw Error("asset failure");
          },
        };
      },
    },
  });
  function dispatch(kind: string, request?: object) {
    let work: Promise<unknown> | undefined;
    const capture = (promise: Promise<unknown>) => {
      work = promise;
    };
    handlers.get(kind)!({ request, waitUntil: capture, respondWith: capture });
    return work;
  }
  return { cache, fetched, precached, actions, dispatch };
}

test("one-time migration installs the direct canonical root and replaces only app caches", async () => {
  const h = harness({ keys: [legacy, neighbor, "unrelated"] });
  await h.dispatch("install");
  assert.deepEqual(h.actions, ["skip"]);
  assert.equal(h.fetched[0].url, origin + "/");
  assert.equal(h.fetched[0].redirect, "error");
  assert.equal(h.fetched[0].cache, "reload");
  assert.equal(h.fetched[0].credentials, "same-origin");
  assert.deepEqual(
    h.precached.map((r) => [new URL(r.url).pathname, r.redirect]),
    [["/scene.js", "error"]],
  );
  assert.ok(h.cache.get(build)?.has(shell));
  assert.ok(h.cache.has(legacy), "install must not touch the active old cache");
  await h.dispatch("activate");
  assert.deepEqual(h.actions, ["skip", "claim"]);
  assert.deepEqual(
    [...h.cache.keys()].sort(),
    [neighbor, build, "unrelated"].sort(),
  );
});

test("normal version-two updates do not force active clients to switch", async () => {
  const other = "lingotrip-v2-aaaaaaaaaaaaaa";
  const h = harness({ keys: [other] });
  await h.dispatch("install");
  assert.deepEqual(h.actions, []);
  assert.ok(h.cache.has(other));
  await h.dispatch("activate");
  assert.deepEqual(h.actions, []);
  assert.deepEqual([...h.cache.keys()], [build]);
});

test("redirects, invalid HTML and throwing browser getters cannot poison the cache", async () => {
  const cases = [
    { redirected: true, status: 200 },
    { type: "opaqueredirect", status: 0 },
    {
      ...good(),
      get redirected() {
        throw new TypeError("unsupported");
      },
    },
    new Response("redirect", { status: 307 }),
    new Response("oops", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    }),
  ];
  for (const response of cases) {
    const h = harness({
      keys: [legacy, neighbor],
      fetch: async () => response,
    });
    await assert.rejects(h.dispatch("install")!, /Unusable PWA shell/);
    assert.deepEqual([...h.cache.keys()], [legacy, neighbor]);
    assert.deepEqual(h.precached, []);
    assert.deepEqual(h.actions, []);
  }
});

test("a missing redirected getter is compatible when redirect:error and safe HTML are in place", async () => {
  const h = harness({
    fetch: async () => ({
      status: 200,
      type: "basic",
      url: origin + "/",
      headers: new Headers({ "Content-Type": "text/html" }),
    }),
  });
  await h.dispatch("install");
  assert.ok(h.cache.get(build)?.has(shell));
  assert.deepEqual(h.actions, []);
});

test("an incomplete asset deployment preserves the old app and does not skip waiting", async () => {
  const h = harness({ keys: [legacy], badAsset: true });
  await assert.rejects(h.dispatch("install")!, /asset failure/);
  assert.deepEqual([...h.cache.keys()], [legacy]);
  assert.deepEqual(h.actions, []);
});

test("a tainted cache response is never served; unrelated requests still bypass the worker", async () => {
  const h = harness({
    keys: [build],
    fetch: async () => {
      throw Error("offline");
    },
  });
  h.cache.get(build)?.set(shell, oldHtml);
  const response = (await h.dispatch("fetch", {
    method: "GET",
    url: origin + "/",
    mode: "navigate",
  })) as Response;
  assert.equal(response.type, "error");
  assert.equal(h.fetched[0].redirect, "error");
  assert.equal(
    h.dispatch("fetch", {
      method: "GET",
      url: origin + "/api/example",
      mode: "navigate",
    }),
    undefined,
  );
  assert.equal(
    h.dispatch("fetch", {
      method: "GET",
      url: "https://example.com/",
      mode: "cors",
    }),
    undefined,
  );
});
