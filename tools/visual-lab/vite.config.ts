import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  server: { host: "127.0.0.1", port: 4294, strictPort: true },
  preview: { host: "127.0.0.1", port: 4294, strictPort: true },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        lab: fileURLToPath(new URL("index.html", import.meta.url)),
        studio: fileURLToPath(new URL("studio.html", import.meta.url)),
      },
    },
  },
});
