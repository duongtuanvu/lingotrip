// Serves a local production web build with a real Worker + disposable D1 on the same origin.
// No remote credentials, fake ranking events, automatic login or hardcoded XP.
import process from "node:process";
import { URL } from "node:url";
import { Buffer } from "node:buffer";
import console from "node:console";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { build } from "esbuild";
import { preview } from "vite";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
const port = Number(process.env.RANK_BROWSER_PORT ?? 4507),
  origin = "http://localhost:" + port;
const bundle = await build({
  entryPoints: ["apps/worker/src/index.ts"],
  bundle: true,
  write: false,
  platform: "browser",
  format: "esm",
  target: "es2022",
  external: ["node:*"],
});
const worker = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: bundle.outputFiles[0].text,
    compatibilityDate: "2025-11-18",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DB"],
    bindings: {
      AUTH_ENABLED: "true",
      ALLOW_EXPERIMENTAL_SYNC: "false",
      AUTH_ORIGIN: origin,
    },
  }),
);
const db = await worker.getD1Database("DB");
for (const file of [
  "0004_optional_accounts",
  "0005_virtual_world_rank",
  "0006_verified_office_shift",
]) {
  const sql = await readFile("migrations/" + file + ".sql", "utf8");
  await db.batch(
    sql
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s)),
  );
}
const host = await preview({
  configFile: false,
  root: "apps/web",
  build: { outDir: "../../dist" },
  preview: { port, host: "127.0.0.1", strictPort: true },
  plugins: [
    {
      name: "local-rank-worker",
      configurePreviewServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          try {
            const url = new URL(req.url, origin),
              method = req.method ?? "GET";
            const out = await worker.dispatchFetch(url.href, {
              method,
              headers: req.headers,
              ...(method === "GET" || method === "HEAD"
                ? {}
                : { body: Readable.toWeb(req), duplex: "half" }),
            });
            res.writeHead(out.status, Object.fromEntries(out.headers));
            res.end(Buffer.from(await out.arrayBuffer()));
          } catch (e) {
            next(e);
          }
        });
      },
    },
  ],
});
console.log("Local D1 + game preview:", origin);
for (const sig of ["SIGTERM", "SIGINT"])
  process.once(sig, async () => {
    await host.close();
    await worker.dispose();
  });
