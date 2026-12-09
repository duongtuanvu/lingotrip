import { defineConfig } from "@playwright/test";
import labConfig from "./playwright.config.ts";

export default defineConfig({
  ...labConfig,
  testMatch: "studio.spec.ts",
  use: { ...labConfig.use, baseURL: "http://127.0.0.1:4296/" },
  webServer: {
    cwd: labConfig.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4296 --strictPort",
    url: "http://127.0.0.1:4296/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/character-studio",
});
