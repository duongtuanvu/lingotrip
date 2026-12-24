import { defineConfig, devices } from "@playwright/test";
import { classicWorld } from "./tests/e2e/helpers/world-view.ts";

// Independent of the default Chromium config: this entry point always uses
// the Playwright WebKit binary and never inherits CHROMIUM_BIN setup.
const port = 4270;
const address = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/ux08-airport-preview.spec.ts",
  grep: /layered PEK preserves the baggage lesson and Airport Express hop|the taxi doorway leads to Dongcheng and preserves the destination on reload/,
  timeout: 55_000,
  workers: 1,
  reporter: "list",
  outputDir: "test-results/webkit-smoke",
  use: {
    baseURL: address,
    storageState: classicWorld(address),
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "webkit-desktop",
      use: { ...devices["Desktop Safari"], browserName: "webkit" },
    },
    {
      name: "webkit-touch-375",
      use: { ...devices["iPhone X"], browserName: "webkit" },
    },
  ],
  webServer: {
    command: `npm exec -- vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: address,
    timeout: 30_000,
    reuseExistingServer: false,
  },
});
