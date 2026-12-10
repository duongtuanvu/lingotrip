import { defineConfig } from "@playwright/test";
import base from "./playwright.config.ts";
export default defineConfig({
  ...base,
  testMatch: "phone-study.spec.ts",
  use: { ...base.use, baseURL: "http://127.0.0.1:4322/" },
  webServer: {
    cwd: base.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4322 --strictPort",
    url: "http://127.0.0.1:4322/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/phone-study",
});
