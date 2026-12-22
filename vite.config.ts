import { defineConfig } from "vite";
import { assertBrowserContentModules } from "./scripts/browser-content-boundary.ts";
const proxy = { "/api": "http://127.0.0.1:8787" };
export default defineConfig({
  root: "apps/web",
  server: { port: 4173, strictPort: true, proxy },
  preview: { port: 4173, strictPort: true, proxy },
  plugins: [
    {
      name: "browser-content-boundary",
      apply: "build",
      generateBundle(_options, bundle) {
        for (const file of Object.values(bundle))
          if (file.type === "chunk")
            assertBrowserContentModules(Object.keys(file.modules));
      },
    },
  ],
  build: { outDir: "../../dist", emptyOutDir: true },
});
