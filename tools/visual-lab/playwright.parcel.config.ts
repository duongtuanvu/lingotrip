import { defineConfig } from "@playwright/test";
import base from "./playwright.config.ts";
export default defineConfig({
  ...base,
  testMatch: [
    "parcel-study.spec.ts",
    "npc-dock.spec.ts",
    "desk-action.spec.ts",
  ],
  use: { ...base.use, baseURL: "http://127.0.0.1:4314/" },
  webServer: {
    cwd: base.testDir,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4314 --strictPort",
    url: "http://127.0.0.1:4314/",
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/parcel-study",
});
