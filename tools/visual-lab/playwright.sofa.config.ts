import { defineConfig } from "@playwright/test";
import base from "./playwright.config.ts";
export default defineConfig({
  ...base,
  testMatch: "sofa-study.spec.ts",
  use: { ...base.use, baseURL: "http://127.0.0.1:4301/" },
  webServer: {
    cwd: base.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4301 --strictPort",
    url: "http://127.0.0.1:4301/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/sofa-study",
});
