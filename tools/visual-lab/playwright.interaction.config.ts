import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  testDir: root,
  testMatch: "{interaction-dock,npc-dock}.spec.ts",
  timeout: 50_000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4308/",
    launchOptions: process.env.CHROMIUM_BIN
      ? { executablePath: process.env.CHROMIUM_BIN, args: ["--no-sandbox"] }
      : undefined,
  },
  projects: [
    {
      name: "lab-desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1024, height: 768 },
      },
    },
    {
      name: "lab-touch-375",
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
    {
      name: "lab-touch-320",
      use: { ...devices["Pixel 7"], viewport: { width: 320, height: 720 } },
    },
  ],
  webServer: {
    cwd: root,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4308 --strictPort",
    url: "http://127.0.0.1:4308/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/visual-lab",
});
