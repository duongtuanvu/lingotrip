# UX09-B23 — IndexedDB progress recovery

Baseline: main #174, `36ec12ea1173bb37a6edb03b48bbda636a4bf8e1`.

## Bug and fix

A blocked or silent IndexedDB open could indefinitely delay `restore()` even when a valid localStorage backup already existed. An exception thrown while starting the transaction or building its request in the asynchronous open-success handler also escaped the promise. This was reproduced on the previous code: after sending the blocked event, restore was still pending on the next event-loop turn.

The progress-store helper now gives the whole operation (open, possible upgrade, transaction) one 2,000 ms deadline and falls back immediately on blocked, synchronous-error or database-error paths. It tries to abort an active transaction and closes its database handle. A timed-out or blocked open cannot be cancelled directly; its eventual upgrade is aborted and its eventual success is closed without starting a read or write. Success still requires transaction completion. Rejected operations use the existing localStorage backup behavior; if neither store works, restore still uses the existing fresh profile fallback.

No data format, database version, progress key, backup key or precedence changed. A newer valid IndexedDB snapshot still wins; equal timestamps still prefer localStorage. Beijing and London remain isolated. No write, deletion, migration or reset is performed to recover data.

A browser that pauses or throttles its event loop may run the timer late; this is not a hard real-time bound. An already committed IndexedDB transaction cannot be rolled back if its completion notification arrives after the deadline. The abort is best effort and the code does not claim such a write never reached storage.

## Verification

```sh
node --test tests/storage-failure-recovery.test.ts tests/world-save-compatibility-matrix.test.ts
npm run build
npm run test:e2e -- ux09-storage-failure-recovery.spec.ts ux08-airport-save.spec.ts ux09-airport-offline.spec.ts
```

- Before the fix: the blocked restore test failed deterministically while the fake IDB open was pending.
- After the fix: 25/25 tests passed (9 new fault/precedence tests and the 16 existing map/save tests). Manual fake deadlines avoid wall-clock sleeps and global timer interception.
- Covered: blocked restore backup, silent open and late upgrade/success, timeout during transaction or initial schema creation, transaction/request creation exceptions, success after completion, fallback results when IDB open throws, equal/newer snapshot selection and experience isolation.
- Scoped ESLint and formatting passed. Fake-IDB tests are not a substitute for real browser contention, background suspension, or disk failure testing.

- Fresh typecheck and Vite production build passed (existing large-chunk warning).
- Chromium headless 158.0.8127.0: 12/12 desktop and emulated 375px cases passed. In the new two-tab test, a native v1 database connection held a v2 upgrade blocked; the game's real v1 open remained pending while the backup's position, profile name and wallet rendered. The backup bytes stayed unchanged. The existing airport save/legacy recovery plus warm-offline baggage/rail/taxi and cold-offline boundary cases also passed.
- No physical device, Safari/WebKit, production or server storage was tested in this batch.
