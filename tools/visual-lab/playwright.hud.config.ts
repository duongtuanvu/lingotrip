import { defineConfig } from "@playwright/test";
import labConfig from "./playwright.config.ts";

export default defineConfig({
  ...labConfig,
  testMatch: "game-hud.spec.ts",
  testIgnore: [],
  projects: [{ name: "game-hud", use: { browserName: "chromium" } }],
  use: { ...labConfig.use, baseURL: "http://127.0.0.1:4299/" },
  webServer: {
    cwd: labConfig.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4299 --strictPort",
    url: "http://127.0.0.1:4299/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/game-hud",
});
