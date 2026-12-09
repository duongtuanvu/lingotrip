# UX09-B29 · Full local regression on main

Tested main at [PR #181 merge commit](https://github.com/duongtuanvu/lingotrip/commit/8669e2b34e85179f8437716991b69b332b732428), with all 999 tracked source blobs matched to the Git tree. No source changes during verification. A single Chromium worker ran both complete configured suites with zero retries on 2026-12-09, from 14:27 to 15:24 UTC after moving temporary browser output to disk.

| Check                                                   | Result                                                                                                               |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Node tests                                              | 233 passed, 0 failed, 0 skipped                                                                                      |
| Chromium client                                         | 449 passed, 0 failed, 3 intentional skips                                                                            |
| Chromium Worker-backed                                  | 143 passed, 0 failed, 3 intentional skips                                                                            |
| Typecheck, lint, format, content validation, Vite build | All passed                                                                                                           |
| Offline package audit                                   | Passed: 14 route pairs, 152 asset URLs                                                                               |
| Wrangler dry-run; local Worker/D1 integration           | Passed; integration fixture applies 0001 in Miniflare                                                                |
| D1 migrations on a fresh local database                 | 0001–0003 applied in order; none pending                                                                             |
| Clean dependency install                                | Not verified: `npm ci --offline` lacked `youch-core-0.3.3.tgz`; used an existing installation with matching lockfile |
| WebKit/Safari, physical phones, production              | Not verified by this run                                                                                             |

Browser totals: **592 passed, 0 failed, 6 intentional skips, 0 flaky**. This is one pinned revision, not the sum of earlier PR results. Desktop and the Playwright 375px touch profile are not physical-device tests. The [browser receipts](PLAYWRIGHT_REGRESSION_SUMMARY.md) record suite splits, skip reasons and SHA-256 hashes. The preliminary browser process was interrupted for temporary filesystem capacity; no partial results from it are counted. No remote migration, production deployment or GitHub Actions rerun was performed.

## Follow-up: clean install and identical rebuilt app

This is a separate dependency-install receipt for the **same pinned revision**, not a change to the dependency provenance of the original browser run. It used Node v24.22.3 and npm 11.21.3 in independent workspaces, each starting without `node_modules` and with the same byte-for-byte package manifests and lockfile.

- The previously available alternate cache contained the exact `youch-core@0.3.3` registry URL, but a clean offline install using that cache still failed with `ENOTCACHED` for `yocto-queue@0.1.0`.
- Bounded `npm ci --prefer-offline --no-audit` against the already configured official npm registry succeeded, adding 211 packages in 28 seconds. No registry, package versions, integrity hashes or install-script approvals were changed.
- A second clean `npm ci --offline --no-audit` using only the isolated cache warmed by that successful install added 211 packages in 8 seconds. All package manifests and the lockfile remained unchanged.
- With the independent lockfile-installed dependency tree and the exact frozen source, typecheck, lint, 233/233 Node tests, fresh Vite build and offline package audit passed. npm warned that its install-script allowlist did not cover esbuild and workerd; no overrides were used. Local Worker/Chromium were not rerun for this receipt.
- The entire Vite `dist/` from the clean rebuild was compared against the existing browser-tested `dist/` with recursive `diff -qr`: no missing, extra or differing files. Each tree contained 157 regular files totaling 5,412,589 bytes (sum of regular-file sizes), no symlinks, and the same `sw.js` SHA-256 `bb62099e7124bbd3a6f9b557ab6e42d5e97ec421fa1e3ee233d11c726cc99bf3`. This comparison covers distributable app files, not dependency directories or browser reports.
