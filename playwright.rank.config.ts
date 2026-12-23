import { defineConfig } from "@playwright/test";
const url = "http://localhost:" + (process.env.RANK_BROWSER_PORT ?? "4507");
export default defineConfig({
  testDir: "./tests/rank-e2e",
  timeout: 150000,
  workers: 1,
  reporter: "list",
  webServer: {
    command: "node scripts/serve-rank-browser.mjs",
    url: url + "/api/v1/health",
    timeout: 60000,
    reuseExistingServer: false,
  },
  use: {
    baseURL: url,
    serviceWorkers: "block",
    launchOptions: {
      executablePath: process.env.CHROMIUM_BIN,
      args: ["--no-sandbox", "--disable-webgl"],
    },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "375px-touch",
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
      },
    },
  ],
});
