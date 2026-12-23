import { defineConfig, devices } from "@playwright/test";

// Production web assets, same-origin local Worker and a fresh non-persistent D1.
// Run one viewport per invocation; this gives each suite its own test database
// while retaining the same account registration limits as the deployed Worker.
const port = process.env.RANK_BROWSER_PORT ?? "4507";
const origin = "http://localhost:" + port;
export default defineConfig({
  testDir: "./tests",
  testMatch: [
    "e2e/{j11-logistics-default-arrival,j11-reception-first-wallet,j11-speaking-aid,life-default-entry,life-game-first,world-3d,ux08-airport-preview,world-raster-quality}.spec.ts",
    "worker-e2e/{study-hub,optional-account-ui,practice}.spec.ts",
    "rank-e2e/rank-game.spec.ts",
  ],
  timeout: 90_000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: origin,
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath: process.env.CHROMIUM_BIN || undefined,
      args: !process.env.LINGOTRIP_TEST_SWIFTSHADER
        ? ["--disable-webgl"]
        : [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
    },
  },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 375, height: 812 },
        deviceScaleFactor: 1,
      },
    },
  ],
  webServer: {
    command: "node scripts/serve-rank-browser.mjs",
    env: { RANK_BROWSER_PORT: port },
    url: origin + "/api/v1/health",
    timeout: 60_000,
    reuseExistingServer: false,
  },
});
