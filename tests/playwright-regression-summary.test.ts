import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";

type Attempt = {
  retry: number;
  status: string;
  workerIndex: number;
  duration: number;
  errors: { message: string }[];
};
type Scenario = {
  projectId: string;
  projectName: string;
  expectedStatus: string;
  status: "expected" | "skipped" | "unexpected" | "flaky";
  results: Attempt[];
};
type Summary = {
  verdict: string;
  inventoryTotal?: number;
  issues: string[];
  scopes: Record<
    string,
    {
      evidence: string;
      reported: number | null;
      missing: number | null;
      counts: Record<string, number>;
      cases: {
        id: string;
        specId: string;
        titlePath: string[];
        attempts: { id: string; status: string; errors: string[] }[];
      }[];
    }
  >;
};
type Options = {
  commit: string;
  checkout: string;
  status: string;
  client: string;
  worker: string;
  clientTotal: number;
  workerTotal: number;
  read(path: string): string;
};
const { summarizeRegression } = (await import(
  new URL("../scripts/summarize-playwright-regression.mjs", import.meta.url)
    .href
)) as { summarizeRegression(options: Options): Summary };

const commit = "8669e2b34e85179f8437716991b69b332b732428";
const checkout = resolve("isolated-playwright-fixture");
const raw = [
  `commit\t${commit}`,
  "reason\treplay on disk",
  "static_evidence\t/tmp/other-run",
  "started_utc\t2026-12-09T14:20:00Z",
  "start:chromium-client\t2026-12-09T14:20:03Z",
  "exit:chromium-client\t0\t2026-12-09T14:20:12Z",
  "start:chromium-worker\t2026-12-09T14:20:13Z",
  "exit:chromium-worker\t0\t2026-12-09T14:20:22Z",
  "finished_utc\t2026-12-09T14:20:22Z",
].join("\n");
const attempt = (status = "passed", retry = 0, workerIndex = 0): Attempt => ({
  retry,
  status,
  workerIndex,
  duration: workerIndex < 0 ? 0 : 11,
  errors: status === "failed" ? [{ message: "synthetic assertion" }] : [],
});
function scenario(project: string, changes: Partial<Scenario> = {}): Scenario {
  return {
    projectId: project,
    projectName: project,
    expectedStatus: "passed",
    status: "expected",
    results: [attempt()],
    ...changes,
  };
}
function report(
  scope: "client" | "worker",
  entries: Scenario[] = [
    scenario("desktop"),
    scenario("mobile", {
      expectedStatus: "skipped",
      status: "skipped",
      results: [attempt("skipped", 0, -1)],
    }),
  ],
) {
  const testDir = resolve(
    checkout,
    "tests",
    scope === "client" ? "e2e" : "worker-e2e",
  );
  const stats = {
    startTime: `2026-12-09T14:20:${scope === "client" ? "04" : "14"}.042Z`,
    duration: 3000,
    expected: 0,
    skipped: 0,
    unexpected: 0,
    flaky: 0,
  };
  for (const entry of entries) stats[entry.status]++;
  return {
    config: {
      configFile: resolve(
        checkout,
        scope === "client"
          ? "playwright.config.ts"
          : "playwright.worker.config.ts",
      ),
      rootDir: testDir,
      projects: ["desktop", "mobile"].map((id) => ({
        id,
        testDir,
        repeatEach: 1,
      })),
    },
    stats,
    errors: [],
    suites: [
      {
        title: "regression.spec.ts",
        specs: [],
        suites: [
          {
            title: "nested",
            specs: [],
            suites: [
              {
                title: "deeper",
                specs: [
                  {
                    id: "real-reporter-spec-id",
                    title: "guest enters",
                    file: "regression.spec.ts",
                    line: 16,
                    tests: entries,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}
function run(
  changes: {
    client?: ReturnType<typeof report> | string | null;
    worker?: ReturnType<typeof report> | string | null;
    ledger?: string;
    opts?: Partial<Options>;
  } = {},
) {
  const values = new Map([
    ["status", changes.ledger ?? raw],
    [
      "client",
      changes.client === undefined
        ? JSON.stringify(report("client"))
        : changes.client === null
          ? undefined
          : typeof changes.client === "string"
            ? changes.client
            : JSON.stringify(changes.client),
    ],
    [
      "worker",
      changes.worker === undefined
        ? JSON.stringify(report("worker"))
        : changes.worker === null
          ? undefined
          : typeof changes.worker === "string"
            ? changes.worker
            : JSON.stringify(changes.worker),
    ],
  ]);
  return summarizeRegression({
    commit,
    checkout,
    status: "status",
    client: "client",
    worker: "worker",
    clientTotal: 2,
    workerTotal: 2,
    read(path) {
      const text = values.get(path);
      if (text === undefined) throw new Error("missing " + path);
      return text;
    },
    ...changes.opts,
  });
}

test("keeps nested case and attempt IDs distinct and explicitly classifies a declared skip", () => {
  const result = run();
  assert.equal(result.verdict, "PASS");
  assert.equal(result.inventoryTotal, 4);
  assert.deepEqual(result.scopes.client.counts, { PASS: 1, EXPECTED_SKIP: 1 });
  assert.deepEqual(result.scopes.client.cases[0]?.titlePath, [
    "regression.spec.ts",
    "nested",
    "deeper",
    "guest enters",
  ]);
  assert.equal(result.scopes.client.cases[0]?.specId, "real-reporter-spec-id");
  assert.equal(
    result.scopes.client.cases[0]?.attempts[0]?.id,
    "client:real-reporter-spec-id:desktop:attempt:0",
  );
  assert.notEqual(
    result.scopes.client.cases[0]?.id,
    result.scopes.worker.cases[0]?.id,
  );
});

test("keeps earlier failures on retry and never silently counts unexpected skips or an expected failure as a pass", () => {
  const retried = report("client", [
    scenario("desktop", {
      status: "flaky",
      results: [attempt("failed"), attempt("passed", 1)],
    }),
    scenario("mobile", { status: "skipped", results: [attempt("skipped")] }),
  ]);
  const result = run({ client: retried });
  assert.equal(result.verdict, "FAIL");
  assert.deepEqual(result.scopes.client.counts, {
    FLAKY: 1,
    UNEXPECTED_SKIP: 1,
  });
  assert.deepEqual(
    result.scopes.client.cases[0]?.attempts.map((row) => row.status),
    ["failed", "passed"],
  );
  assert.deepEqual(result.scopes.client.cases[0]?.attempts[0]?.errors, [
    "synthetic assertion",
  ]);
  const expectedFailure = run({
    worker: report("worker", [
      scenario("desktop", {
        expectedStatus: "failed",
        results: [attempt("failed")],
      }),
      scenario("mobile", {
        status: "unexpected",
        results: [attempt("timedOut")],
      }),
    ]),
  });
  assert.equal(expectedFailure.verdict, "FAIL");
  assert.deepEqual(expectedFailure.scopes.worker.counts, {
    EXPECTED_FAILURE: 1,
    FAILED: 1,
  });
});

test("surfaces interrupted, never-scheduled, and setup-failed cases separately", () => {
  const result = run({
    client: report("client", [
      scenario("desktop", {
        status: "skipped",
        results: [attempt("interrupted")],
      }),
      scenario("mobile", { status: "skipped", results: [] }),
    ]),
  });
  assert.equal(result.verdict, "UNVERIFIED");
  assert.deepEqual(result.scopes.client.counts, { INTERRUPTED: 1, NOT_RUN: 1 });
  const setup = run({
    client: report("client", [
      scenario("desktop", {
        status: "unexpected",
        results: [attempt("failed", 0, -1)],
      }),
      scenario("mobile", {
        status: "skipped",
        results: [attempt("skipped", 0, -1)],
      }),
    ]),
  });
  assert.equal(setup.verdict, "UNVERIFIED");
  assert.deepEqual(setup.scopes.client.counts, { SETUP_FAILED: 1, NOT_RUN: 1 });
});

test("never labels mismatched, stale, malformed or missing reports PASS", () => {
  const stale = report("client");
  stale.stats.startTime = "2026-12-09T14:19:00.042Z";
  const otherConfig = report("worker");
  otherConfig.config.configFile = resolve(
    checkout,
    "other",
    "playwright.worker.config.ts",
  );
  const badTotals = report("client");
  badTotals.stats.expected++;
  for (const [fixture, pattern] of [
    [run({ client: stale }), /outside the execution window/],
    [run({ worker: otherConfig }), /configuration does not match/],
    [run({ client: badTotals }), /reported count does not match cases/],
    [run({ worker: "{" }), /worker:/],
    [run({ worker: null }), /missing worker/],
    [run({ opts: { commit: "a".repeat(40) } }), /commit does not match/],
    [
      run({ ledger: raw.replace(/^exit:chromium-worker.*$/m, "") }),
      /no completed raw execution record/,
    ],
  ] as const) {
    assert.equal(fixture.verdict, "UNVERIFIED");
    assert.match(fixture.issues.join(" "), pattern);
  }
  const duplicates = run({
    client: report("client", [scenario("desktop"), scenario("desktop")]),
  });
  assert.equal(duplicates.verdict, "UNVERIFIED");
  assert.match(duplicates.issues.join(" "), /duplicate case ID/);
});

test("inventory count and raw exit codes never turn incomplete or failed execution green", () => {
  const short = run({ opts: { clientTotal: 3 } });
  assert.equal(short.verdict, "UNVERIFIED");
  assert.equal(short.scopes.client.reported, 2);
  assert.equal(short.scopes.client.missing, 1);
  const extra = run({ opts: { workerTotal: 1 } });
  assert.equal(extra.verdict, "UNVERIFIED");
  assert.equal(extra.scopes.worker.reported, 2);
  const oneProject = run({
    worker: report("worker", [scenario("desktop")]),
    opts: { workerTotal: 1 },
  });
  assert.equal(oneProject.verdict, "UNVERIFIED");
  assert.match(oneProject.issues.join(" "), /does not contain both projects/);
  const exit = run({
    ledger: raw.replace("exit:chromium-worker\t0", "exit:chromium-worker\t1"),
  });
  assert.equal(exit.verdict, "FAIL");
  const abort = run({
    ledger: raw.replace("exit:chromium-worker\t0", "exit:chromium-worker\t130"),
  });
  assert.equal(abort.verdict, "UNVERIFIED");
});
