import { readFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const attempts = new Set([
  "passed",
  "failed",
  "timedOut",
  "skipped",
  "interrupted",
]);
const outcomes = new Set(["expected", "unexpected", "flaky", "skipped"]);
const expectedProjects = ["desktop", "mobile"];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function date(value) {
  assert(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value),
    "expected a UTC timestamp",
  );
  const result = Date.parse(value);
  assert(
    Number.isFinite(result) &&
      new Date(result).toISOString().slice(0, 19) === value.slice(0, 19),
    "invalid UTC timestamp",
  );
  return result;
}

function parseStatus(body, commit) {
  const values = new Map();
  for (const line of body.trimEnd().split(/\r?\n/)) {
    if (!line) continue;
    const [key, ...fields] = line.split("\t");
    assert(!values.has(key), `duplicate raw status key: ${key}`);
    values.set(key, fields);
  }
  assert(
    values.get("commit")?.length === 1 && values.get("commit")?.[0] === commit,
    "raw status commit does not match the pinned commit",
  );
  const started = date(values.get("started_utc")?.[0]);
  const finished = values.has("finished_utc")
    ? date(values.get("finished_utc")?.[0])
    : null;
  assert(
    finished === null || finished >= started,
    "raw status finish is before start",
  );
  return { values, started, finished };
}
function runWindow(raw, label) {
  const start = raw.values.get("start:" + label);
  const exit = raw.values.get("exit:" + label);
  assert(
    start?.length === 1 && exit?.length === 2,
    `${label} has no completed raw execution record`,
  );
  assert(
    /^\d+$/.test(exit[0]) && Number(exit[0]) <= 255,
    `${label} has invalid exit code`,
  );
  const lo = date(start[0]);
  const hi = date(exit[1]);
  assert(
    raw.started <= lo &&
      lo <= hi &&
      (raw.finished === null || hi <= raw.finished),
    `${label} has inconsistent raw timestamps`,
  );
  return { start: lo, end: hi, exitCode: Number(exit[0]) };
}
function samePath(actual, expected) {
  return (
    typeof actual === "string" &&
    isAbsolute(actual) &&
    resolve(actual) === expected
  );
}
function nonnegative(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function verdictFor(test, rows) {
  if (!rows.length) return "NOT_RUN";
  if (rows.some((row) => row.status === "interrupted")) return "INTERRUPTED";
  if (rows.every((row) => row.status === "skipped"))
    return test.expectedStatus === "skipped"
      ? "EXPECTED_SKIP"
      : rows.some((row) => row.workerIndex < 0)
        ? "NOT_RUN"
        : "UNEXPECTED_SKIP";
  if (rows.some((row) => row.status === "failed" && row.workerIndex < 0))
    return "SETUP_FAILED";
  if (rows.at(-1).status === "skipped") return "UNEXPECTED_SKIP";
  if (rows.at(-1).status === "passed") {
    if (test.expectedStatus !== "passed") return "UNEXPECTED_PASS";
    return rows.length === 1 && test.status === "expected" ? "PASS" : "FLAKY";
  }
  if (
    test.expectedStatus === "failed" &&
    test.status === "expected" &&
    rows.length === 1
  )
    return "EXPECTED_FAILURE";
  return "FAILED";
}

function inspectReport(report, scope, checkout, window) {
  const config = report?.config;
  const stats = report?.stats;
  assert(
    config &&
      stats &&
      Array.isArray(report.suites) &&
      Array.isArray(report.errors),
    "not a complete Playwright JSON report",
  );
  const configName =
    scope === "client" ? "playwright.config.ts" : "playwright.worker.config.ts";
  const testDir = scope === "client" ? "e2e" : "worker-e2e";
  const expectedRoot = resolve(checkout, "tests", testDir);
  assert(
    samePath(config.configFile, resolve(checkout, configName)),
    "Playwright configuration does not match the pinned checkout and scope",
  );
  assert(
    samePath(config.rootDir, expectedRoot),
    "Playwright test root does not match the pinned checkout and scope",
  );
  assert(config.shard == null, "a sharded report is not a complete regression");
  assert(
    Array.isArray(config.projects) &&
      JSON.stringify(config.projects.map((project) => project?.id).sort()) ===
        JSON.stringify(expectedProjects) &&
      config.projects.every(
        (project) =>
          samePath(project.testDir, expectedRoot) && project.repeatEach === 1,
      ),
    "unexpected Playwright projects, test roots or repeat count",
  );
  assert(
    Number.isFinite(stats.duration) && stats.duration > 0,
    "missing execution duration",
  );
  const started = date(stats.startTime);
  // The shell ledger records whole seconds. The JSON reporter has millisecond
  // precision and can include teardown before the command's exit is recorded.
  assert(
    started >= window.start &&
      started <= window.end + 1000 &&
      started + stats.duration <= window.end + 1500,
    "report is outside the execution window; possible stale file",
  );
  for (const key of outcomes)
    assert(nonnegative(stats[key]), `invalid stats.${key}`);

  const rows = [];
  const ids = new Set();
  const reported = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
  function walk(suite, parents) {
    assert(
      suite &&
        typeof suite.title === "string" &&
        Array.isArray(suite.specs) &&
        (suite.suites === undefined || Array.isArray(suite.suites)),
      "malformed nested suite",
    );
    const titlePath = [...parents, suite.title];
    for (const spec of suite.specs) {
      assert(
        spec &&
          typeof spec.id === "string" &&
          spec.id.length > 0 &&
          typeof spec.file === "string" &&
          spec.file.length > 0 &&
          typeof spec.title === "string" &&
          Number.isInteger(spec.line) &&
          spec.line > 0 &&
          Array.isArray(spec.tests) &&
          spec.tests.length > 0,
        "malformed spec identity",
      );
      for (const test of spec.tests) {
        assert(
          test &&
            expectedProjects.includes(test.projectId) &&
            test.projectName === test.projectId &&
            outcomes.has(test.status) &&
            ["passed", "failed", "skipped", "timedOut", "interrupted"].includes(
              test.expectedStatus,
            ) &&
            Array.isArray(test.results),
          `malformed project case for ${spec.id}`,
        );
        const id = `${scope}:${spec.id}:${test.projectId}`;
        assert(!ids.has(id), `duplicate case ID: ${id}`);
        ids.add(id);
        const runs = test.results.map((result, index) => {
          assert(
            result &&
              attempts.has(result.status) &&
              result.retry === index &&
              Number.isInteger(result.workerIndex) &&
              result.workerIndex >= -1 &&
              Number.isFinite(result.duration) &&
              result.duration >= 0 &&
              Array.isArray(result.errors),
            `malformed attempt: ${id} #${index}`,
          );
          assert(
            result.workerIndex >= 0 ||
              result.status === "skipped" ||
              result.status === "interrupted" ||
              result.status === "failed",
            `attempt has no worker: ${id} #${index}`,
          );
          return {
            id: `${id}:attempt:${result.retry}`,
            retry: result.retry,
            status: result.status,
            workerIndex: result.workerIndex,
            parallelIndex: result.parallelIndex ?? null,
            duration: result.duration,
            startTime: result.startTime ?? null,
            errors: result.errors.map(
              (error) => error?.message ?? error?.value ?? null,
            ),
          };
        });
        reported[test.status]++;
        rows.push({
          id,
          specId: spec.id,
          file: spec.file,
          line: spec.line,
          titlePath: [...titlePath, spec.title],
          project: test.projectId,
          expectedStatus: test.expectedStatus,
          reporterStatus: test.status,
          annotations: Array.isArray(test.annotations) ? test.annotations : [],
          outcome: verdictFor(test, runs),
          attempts: runs,
        });
      }
    }
    for (const nested of suite.suites ?? []) walk(nested, titlePath);
  }
  for (const suite of report.suites) walk(suite, []);
  for (const status of outcomes)
    assert(
      stats[status] === reported[status],
      `reported count does not match cases: ${status}`,
    );
  return { rows, started, runnerErrors: report.errors };
}

export function summarizeRegression({
  commit,
  checkout,
  status,
  client,
  worker,
  clientTotal,
  workerTotal,
  read = (path) => readFileSync(path, "utf8"),
}) {
  assert(
    /^[0-9a-f]{40}$/.test(commit),
    "a full lowercase 40-character commit is required",
  );
  assert(
    typeof checkout === "string" && isAbsolute(checkout),
    "an absolute checkout path is required",
  );
  const expectations = { client: clientTotal, worker: workerTotal };
  for (const [scope, count] of Object.entries(expectations))
    assert(
      nonnegative(count) && count > 0,
      `a positive ${scope} inventory count is required`,
    );
  let ledger;
  try {
    ledger = parseStatus(read(status), commit);
  } catch (error) {
    return {
      commit,
      verdict: "UNVERIFIED",
      inventory: expectations,
      issues: [String(error.message)],
      scopes: {},
    };
  }
  const result = {
    commit,
    verdict: "UNVERIFIED",
    inventory: expectations,
    inventoryTotal: clientTotal + workerTotal,
    issues: [],
    scopes: {},
  };
  for (const scope of ["client", "worker"]) {
    const expected = expectations[scope];
    const summary = {
      evidence: "UNVERIFIED",
      inventory: expected,
      reported: null,
      missing: null,
      counts: {},
      cases: [],
    };
    result.scopes[scope] = summary;
    try {
      const window = runWindow(ledger, `chromium-${scope}`);
      summary.exitCode = window.exitCode;
      const path = scope === "client" ? client : worker;
      const observed = inspectReport(
        JSON.parse(read(path)),
        scope,
        resolve(checkout),
        window,
      );
      summary.reported = observed.rows.length;
      summary.missing = Math.max(0, expected - summary.reported);
      summary.runnerErrors = observed.runnerErrors;
      summary.cases = observed.rows;
      for (const row of observed.rows)
        summary.counts[row.outcome] = (summary.counts[row.outcome] ?? 0) + 1;
      if (summary.reported !== expected)
        result.issues.push(
          `${scope}: inventory ${expected} differs from ${summary.reported} reported cases`,
        );
      const hasBothProjects = expectedProjects.every((id) =>
        observed.rows.some((row) => row.project === id),
      );
      if (!hasBothProjects)
        result.issues.push(`${scope}: report does not contain both projects`);
      if (observed.runnerErrors.length)
        result.issues.push(`${scope}: Playwright runner recorded errors`);
      if (
        summary.missing ||
        window.exitCode >= 128 ||
        observed.rows.some((row) =>
          ["NOT_RUN", "INTERRUPTED", "SETUP_FAILED"].includes(row.outcome),
        )
      )
        result.issues.push(`${scope}: execution is incomplete`);
      if (
        summary.reported === expected &&
        window.exitCode < 128 &&
        hasBothProjects &&
        !observed.runnerErrors.length &&
        !observed.rows.some((row) =>
          ["NOT_RUN", "INTERRUPTED", "SETUP_FAILED"].includes(row.outcome),
        )
      )
        summary.evidence = "COMPLETE";
    } catch (error) {
      result.issues.push(`${scope}: ${error.message}`);
    }
  }
  const complete = Object.values(result.scopes).every(
    (scope) => scope.evidence === "COMPLETE",
  );
  if (complete) {
    const pass = Object.values(result.scopes).every(
      (scope) =>
        scope.exitCode === 0 &&
        scope.cases.every((row) =>
          ["PASS", "EXPECTED_SKIP"].includes(row.outcome),
        ),
    );
    result.verdict = pass ? "PASS" : "FAIL";
  }
  return result;
}

function args(values) {
  assert(values.length % 2 === 0, "each option requires one value");
  const out = {};
  const keys = {
    "--commit": "commit",
    "--checkout": "checkout",
    "--status": "status",
    "--client": "client",
    "--worker": "worker",
    "--client-total": "clientTotal",
    "--worker-total": "workerTotal",
  };
  for (let index = 0; index < values.length; index += 2) {
    const flag = values[index];
    const key = keys[flag];
    assert(
      Object.hasOwn(keys, flag) && !Object.hasOwn(out, key),
      `unknown or repeated option: ${flag}`,
    );
    const value = values[index + 1];
    if (key.endsWith("Total"))
      assert(/^\d+$/.test(value), `invalid count: ${flag}`);
    out[key] = key.endsWith("Total") ? Number(value) : value;
  }
  for (const flag of Object.keys(keys))
    assert(Object.hasOwn(out, keys[flag]), `missing ${flag}`);
  return out;
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const result = summarizeRegression(args(process.argv.slice(2)));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    process.exitCode = { PASS: 0, FAIL: 1, UNVERIFIED: 2 }[result.verdict];
  } catch (error) {
    process.stderr.write(
      `Invalid regression summary invocation: ${error.message}\n`,
    );
    process.exitCode = 2;
  }
}
