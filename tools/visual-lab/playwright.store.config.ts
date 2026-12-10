import labConfig from "./playwright.config.ts";
import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const url = "http://127.0.0.1:4298/";
export default defineConfig({
  ...labConfig,
  testMatch: "store.spec.ts",
  use: { ...labConfig.use, baseURL: url },
  webServer: {
    cwd,
    command:
      "node ../../node_modules/vite/bin/vite.js preview --config vite.config.ts --port 4298",
    url,
    reuseExistingServer: false,
  },
  outputDir: "../../test-results/visual-lab-store",
});
