# UX09-B31 — Summarize a pinned Playwright regression

The helper produces JSON only; it does not start a browser, create reports,
write into a checkout, rerun failures or change CI. Use the runner's two
original Playwright JSON report files and its same-run tab-separated
`status.tsv`. Capture inventory counts from the corresponding `--list` runs
at the same pinned checkout; do not take expected counts from the results.
For the #181 replay that was **452 client + 146 Worker = 598 discovered**.
Those numbers describe inventory, not completed tests, and are arguments
rather than defaults.

```sh
node scripts/summarize-playwright-regression.mjs \
  --commit 8669e2b34e85179f8437716991b69b332b732428 \
  --checkout /absolute/path/to/the/pinned/checkout \
  --status /absolute/path/to/evidence/status.tsv \
  --client /absolute/path/to/evidence/chromium-client.json \
  --worker /absolute/path/to/evidence/chromium-worker.json \
  --client-total 452 --worker-total 146
```

The ledger shape is the replay convention below (tabs, ISO UTC timestamps).
Other unique metadata or setup-step rows are allowed. The final row is
optional; a suite must still have both its start and exit rows.

```text
commit<TAB><full lowercase commit SHA>
started_utc<TAB><UTC timestamp>
start:chromium-client<TAB><UTC timestamp>
exit:chromium-client<TAB><exit code><TAB><UTC timestamp>
start:chromium-worker<TAB><UTC timestamp>
exit:chromium-worker<TAB><exit code><TAB><UTC timestamp>
finished_utc<TAB><UTC timestamp>
```

The program validates exact configuration paths, exact test roots, the
desktop/mobile project IDs, same-run report timestamps, raw exits, unique
case identity, reporter totals and independently supplied inventory counts.
The ledger **attests** the frozen Git tree: Playwright itself does not put a
Git SHA into the JSON report. Correct metadata is necessary but not a
cryptographic proof of provenance. Keep the checkout, inventory, reports
and ledger together when archiving. The helper does not infer a Git commit
from a branch name or filenames.

## Interpretation

- **Exit 0 / PASS**: both complete ledgers and reports match the pins and
  inventory; the commands exit 0 and cases are passing or explicitly
  skipped. Expected skips are reported separately, never added to passes.
- **Exit 1 / FAIL**: complete evidence with an unexpected case result,
  flaky retry, expected failure (tracked separately, not a pass), or a
  nonzero raw exit. A passing retry is not converted into a clean pass.
- **Exit 2 / UNVERIFIED**: stale/missing/malformed/misattributed evidence,
  an incomplete run, inventory mismatch, interruption, setup failure or
  runner-level error. If one report is incomplete, the other scope can
  still show valid observations without making the overall run green.
  An invalid CLI invocation also exits 2 with a message on stderr.

Nested paths and the reporter's original spec ID are retained. The summary
adds a scope/project-qualified case ID and an ID per retry, since Playwright
merges projects under the same serialized spec. Attempts retain their raw
outcome, index, time, duration and error messages. A declared skip can have
a `-1` worker index; a never-scheduled test or an undeclared synthetic skip
without a worker is instead categorized as not run. Trace attachments, web
server logs, full assertion stacks and source remain in the original
artifacts; the program does not copy them into the summary.

## Verification

```sh
node --test tests/playwright-regression-summary.test.ts
```

Five synthetic test groups passed, covering nested suites, both projects,
explicit and unexpected skips, retries, setup failures, missing and
interrupted attempts, wrong configuration/commit, stale timestamps,
malformed and missing files, duplicate IDs, independent inventory mismatches,
and nonzero or signal raw exits. Scoped TypeScript, ESLint and formatting
checks passed. A read-only smoke against the active #181 replay returned
`UNVERIFIED` (exit 2) before either suite had a completed raw execution row;
it did not report 598 passes. No browser was launched by this batch.

## Final verified B29 replay on #181

Pinned tree: `8669e2b34e85179f8437716991b69b332b732428`. The local replay
started at 14:27:02 UTC on 2026-12-09 and ended at 15:24:42 UTC.
Both raw commands exited 0. The completed JSON reports were ingested with
the separately observed `--list` inventories and compared to the independent
console totals. The summarizer returned **PASS** (exit 0), with no issues.

| Suite | Inventory | Reported | Passed | Declared skips | Failures | Flaky / interrupted / not run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium client | 452 | 452 | 449 | 3 | 0 | 0 |
| Chromium with local Worker | 146 | 146 | 143 | 3 | 0 | 0 |
| **Total** | **598** | **598** | **592** | **6** | **0** | **0** |

Every reported case had exactly one attempt. Client skips: the keyboard-only
case on the mobile project and two touch-only accessibility cases on desktop
(320px and 375px). Worker skips: the 320px touch-only dialogue intro and two
touch-only orientation cases on desktop. These were declared skips and do
not count as passes. Playwright WebKit and physical iPhone/Safari are not
covered by this Chromium replay.

Evidence digests from the original completed files:

| Evidence file | SHA-256 |
| --- | --- |
| `status.tsv` (completed replay ledger) | `b9bbf74d731ec3877dc3edb2a99295845f6e0810ead7f1a26a63d08554114fb0` |
| `chromium-client.json` | `65d7596351f3a0fbdae4771a5752525ba59000b76f18acc2628cf1357fc67277` |
| `chromium-worker.json` | `207d1e14f325afd38372dff8f90718e10ae2f3268f770eac43b8e096c5d75eb5` |
| Full generated case-by-case summary (local evidence) | `de64ac51a1b36b37d5c25337b1f3846f4cfd59338e451e8e2bbc8377a7df13cc` |

The input files were read without modification. The full local summary keeps
serialized test and attempt identifiers; this report carries the public
totals and provenance digests without duplicating 598 case records.
