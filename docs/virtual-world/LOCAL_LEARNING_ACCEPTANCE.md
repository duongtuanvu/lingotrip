# Run the integrated learning routes locally

These checks use the production web build, a local Worker and disposable D1. No Cloudflare account, Google credentials, deployment, or production writes are required. The test account mode is never copied to production. The base app remains usable as a guest.

Use the Node version in `package.json`, then run:

```sh
npm ci
npm run build
npm run validate
npm test
npx playwright install chromium
```

On macOS/Linux:

```sh
export LINGOTRIP_E2E_ACCOUNTS=1
npx playwright test -c playwright.learning.config.ts --project=desktop
npx playwright test -c playwright.learning.config.ts --project=mobile
```

On PowerShell, set `$env:LINGOTRIP_E2E_ACCOUNTS = '1'` before running the same two Playwright commands. Run the projects **separately**: each gets a fresh D1 so repeatedly creating test accounts does not trip the production-equivalent signup limit for a single IP. Do not raise that limit to make a test pass. The runner uses port 4507 unless `RANK_BROWSER_PORT` is set; `CHROMIUM_BIN` optionally supplies an installed Chromium executable.

The checks cover home → language → study or Virtual World, flashcard scheduling, optional accounts, rank earned from actual NPC conversations and an office shift, the first logistics and hotel jobs, the game dock, checked 3D hit targets and offline return. The regular run uses the canvas fallback to give repeatable results without a GPU. For a software WebGL2 pass, set `LINGOTRIP_TEST_SWIFTSHADER=1` and run:

```sh
npx playwright test -c playwright.learning.config.ts world-3d.spec.ts ux08-airport-preview.spec.ts -g "can sit|sofa|new guests can tap"
```

SwiftShader exercises the WebGL API but runs on a CPU. It cannot establish iPhone/Android frame rates, physical touch behavior or real Google OAuth. Real-device UX, GPU profiling and production sign-in are separate gates. See [optional accounts](../OPTIONAL_ACCOUNTS.md) and [rank receipts](RANK_API.md).
