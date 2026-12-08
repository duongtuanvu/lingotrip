import { defineConfig } from "@playwright/test";
import config from "./playwright.config.ts";

export default defineConfig({
  ...config,
  testDir: "./tests/worker-e2e",
  webServer: [
    {
      command: "bash scripts/serve-worker-e2e.sh",
      url: "http://127.0.0.1:8787/api/v1/health",
      timeout: 45_000,
      reuseExistingServer: false,
    },
    {
      command: "npm exec -- vite preview --host 127.0.0.1",
      url: "http://localhost:4173",
      timeout: 30_000,
      reuseExistingServer: false,
    },
  ],
});
