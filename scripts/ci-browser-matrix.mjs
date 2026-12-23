// One source of truth for the GitHub matrix, its selection audit and execution.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import process from "node:process";
import console from "node:console";

const layouts = Array.from({ length: 10 }, (_, i) => ({
  id: `web-${i + 1}`,
  family: "web",
  args: [`--shard=${i + 1}/10`],
}));
const guestFiles = "^(?!.*[/\\\\]optional-account-ui\\.spec\\.ts$).*";
const jobs = [
  ...layouts,
  ...[1, 2].map((n) => ({
    id: `guest-${n}`,
    family: "worker",
    args: [guestFiles, `--shard=${n}/2`],
  })),
  {
    id: "account",
    family: "worker",
    args: ["optional-account-ui\\.spec\\.ts$"],
  },
  ...["desktop", "375px-touch"].map((viewport) => ({
    id: `rank-${viewport}`,
    family: "rank",
    args: [`--project=${viewport}`],
  })),
];
const configs = {
  web: "playwright.config.ts",
  worker: "playwright.worker.config.ts",
  rank: "playwright.rank.config.ts",
};

function exec(job, listing) {
  const env = {
    ...process.env,
    LINGOTRIP_E2E_ACCOUNTS: job.id === "account" ? "1" : "0",
    WRANGLER_SEND_METRICS: "false",
  };
  const args = [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--forbid-only",
    "--config",
    configs[job.family],
    ...job.args,
    ...(listing ? ["--list", "--reporter=json"] : []),
  ];
  const result = spawnSync(process.execPath, args, {
    env,
    stdio: listing ? "pipe" : "inherit",
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw Error(
      `${job.id}: Playwright exited ${result.status} ${result.signal || ""} ${listing ? result.stderr + result.stdout.slice(-1500) : ""}`,
    );
  }
  if (!listing) return;
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.errors, []);
  const found = [];
  function walk(suite) {
    for (const spec of suite.specs || [])
      for (const test of spec.tests) {
        found.push(`${test.projectName}:${spec.id}`);
        if (job.id === "account")
          assert.notEqual(test.expectedStatus, "skipped");
      }
    (suite.suites || []).forEach(walk);
  }
  report.suites.forEach(walk);
  assert(found.length > 0, `No cases in ${job.id}`);
  return found;
}

const [mode, id] = process.argv.slice(2);
if (mode === "matrix") {
  console.log(JSON.stringify({ include: jobs.map(({ id }) => ({ id })) }));
} else if (mode === "audit") {
  for (const family of Object.keys(configs)) {
    const expected = exec({ id: `all-${family}`, family, args: [] }, true);
    const merged = [];
    for (const job of jobs.filter((candidate) => candidate.family === family)) {
      const ids = exec(job, true);
      console.log(`${job.id}: ${ids.length}`);
      merged.push(...ids);
    }
    assert.deepEqual(
      merged.sort(),
      expected.sort(),
      `Missing or repeated ${family} cases`,
    );
    assert.equal(new Set(merged).size, merged.length);
    console.log(`${family}: ${merged.length} distinct tests, exact coverage`);
  }
} else if (mode === "run") {
  const job = jobs.find((entry) => entry.id === id);
  assert(job, `Unknown browser partition: ${id}`);
  exec(job, false);
} else {
  throw Error("Use matrix, audit, or run <id>");
}
