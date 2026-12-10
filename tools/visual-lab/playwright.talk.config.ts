import { defineConfig } from "@playwright/test";
import base from "./playwright.config.ts";
export default defineConfig({
  ...base,
  testMatch: "attendant-talk.spec.ts",
  use: { ...base.use, baseURL: "http://127.0.0.1:4332/" },
  webServer: {
    cwd: base.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4332 --strictPort",
    url: "http://127.0.0.1:4332/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/attendant-talk",
});
