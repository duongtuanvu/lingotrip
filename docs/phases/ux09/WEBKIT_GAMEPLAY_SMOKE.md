# UX09-B22 — Optional WebKit gameplay smoke

This dedicated Playwright entry point reuses two authored airport regression
cases without adding a second test implementation or changing the default
tests or CI:

- Open the default layered Beijing airport, move through the concourse,
  open the baggage point directly on its artwork, and take the physical
  Airport Express gate to Dongzhimen.
- Take the physical taxi doorway to Dongcheng and reload the local saved
  destination.

Each case runs on Playwright WebKit desktop (1280×720, mouse) and a touch
profile using the 375×812 iPhone X viewport. The existing touch branch calls
`page.touchscreen.tap` and does not use CDP. This is engine smoke coverage,
not a test on Safari itself, an iPhone, browser chrome or screen readers.
A real device remains a separate acceptance check. Local save continuity is
in scope; warm offline releases, live language API and production are not.

## Run on a supported test host

Use Node 24 and the checked-in lockfile. Pick a host supported by the
[Playwright browser setup](https://playwright.dev/docs/browsers). On macOS use
the browser install command below; on supported Linux, add `--with-deps`
when a test-machine administrator has approved installing OS packages.
Do not copy partial browser caches or mix packages from different Linux
distributions.

```sh
npm ci
npx playwright install webkit
npm run build
npx playwright test --config playwright.webkit-smoke.config.ts --list
npx playwright test --config playwright.webkit-smoke.config.ts
```

Use a fresh browser cache if an earlier installation was incomplete. The
config starts one isolated local preview on `127.0.0.1:4270`; it refuses to
reuse a server on that port and does not need an online Worker or a
production account. Optional existing screenshot evidence can be enabled
by setting `LINGOTRIP_AIRPORT_EVIDENCE` to a writable output directory.
On failure, traces and failure screenshots are written to
`test-results/webkit-smoke`.

## Verification status

The engine run on the cloud host remains **UNVERIFIED**. See the measured
[WebKit host validation](WEBKIT_HOST_VALIDATION.md) for the incomplete
r2215 cache and missing host packages. Browser discovery is not gameplay
execution. After a supported run, record the actual WebKit version, host,
both project results and any trace IDs before making a compatibility claim.
