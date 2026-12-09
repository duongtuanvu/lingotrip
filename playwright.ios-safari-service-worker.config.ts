import { defineConfig, devices } from "@playwright/test";

const viewport = { width: 375, height: 812 };

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/ios-safari-service-worker.spec.ts",
  outputDir: "./test-results/ios-safari-service-worker",
  reporter: "list",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  use: {
    serviceWorkers: "allow",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium-375",
      use: {
        ...devices["Pixel 7"],
        browserName: "chromium",
        viewport,
        deviceScaleFactor: 1,
        ...(process.env.CHROMIUM_BIN
          ? {
              launchOptions: {
                executablePath: process.env.CHROMIUM_BIN,
                args: ["--no-sandbox"],
              },
            }
          : {}),
      },
    },
    {
      name: "webkit-375",
      use: {
        ...devices["iPhone 13 Mini"],
        browserName: "webkit",
        viewport,
        deviceScaleFactor: 1,
      },
    },
  ],
});
