import { defineConfig, devices } from "@playwright/test";
import labConfig from "./playwright.config.ts";

export default defineConfig({
  ...labConfig,
  testMatch: "npc-dock.spec.ts",
  projects: [
    ...labConfig.projects!,
    {
      name: "lab-touch-320",
      use: { ...devices["Pixel 7"], viewport: { width: 320, height: 568 } },
    },
  ],
  outputDir: "../../test-results/mobile-dialogue",
});
