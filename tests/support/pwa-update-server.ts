import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import workerAPI from "../../apps/worker/src/index.ts";

const run = promisify(execFile);
const appRoot = fileURLToPath(new URL("../../", import.meta.url));
const versionPath = "/pwa-test-version.txt";
const foreignCache = "another-local-application";
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
};

async function fixture(temp: string, tag: string) {
  const root = join(temp, tag);
  const dist = join(root, "dist");
  await cp(join(appRoot, "dist"), dist, { recursive: true });
  // Both deployments use the built application. Add a versioned immutable
  // script plus one stable-URL static file with different bytes per deploy.
  const js =
    "document.documentElement.dataset.pwaTestBuild=" +
    JSON.stringify(tag) +
    ";\n";
  const filename =
    "/assets/test-version-" +
    createHash("sha256").update(js).digest("hex").slice(0, 12) +
    ".js";
  const index = join(dist, "index.html");
  const html = await readFile(index, "utf8");
  if (!html.includes("</head>"))
    throw new Error("Vite app document must have a closing head.");
  await writeFile(
    index,
    html.replace(
      "</head>",
      '<script type="module" src="' + filename + '"></script></head>',
    ),
  );
  await writeFile(join(dist, filename), js);
  await writeFile(join(dist, versionPath), tag);
  // Run the production generator, not a test implementation of a worker.
  await run(process.execPath, [join(appRoot, "scripts/build-offline.mjs")], {
    cwd: root,
  });
  const sw = await readFile(join(dist, "sw.js"), "utf8");
  const cache = /^const CACHE="(lingotrip-(?:v2-)?[a-f0-9]+)"/m.exec(sw)?.[1];
  if (!cache) throw new Error("Generated cache name missing.");
  return { dist, cache, filename };
}

export async function createPwaUpdateServer() {
  const temp = await mkdtemp(join(tmpdir(), "lingotrip-pwa-update-"));
  const cleanup = () => rm(temp, { recursive: true, force: true });
  try {
    const deployments = {
      one: await fixture(temp, "one"),
      two: await fixture(temp, "two"),
    };
    let current: keyof typeof deployments = "one";
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://" + req.headers.host);
      try {
        if (req.method !== "GET") {
          res.writeHead(405).end();
          return;
        }
        if (url.pathname.startsWith("/api/v1/language/")) {
          // Exercise the actual public release handler; no login, D1 state,
          // routing mocks or synthetic lesson payloads are used.
          const out = await workerAPI.fetch(new Request(url));
          res.writeHead(out.status, Object.fromEntries(out.headers));
          res.end(Buffer.from(await out.arrayBuffer()));
          return;
        }
        const localPath = decodeURIComponent(
          url.pathname === "/" ? "/index.html" : url.pathname,
        );
        const dist = deployments[current].dist;
        const file = resolve(dist, "." + localPath);
        const beneath = relative(dist, file);
        if (
          !beneath ||
          beneath === ".." ||
          beneath.startsWith(".." + sep) ||
          isAbsolute(beneath)
        ) {
          res.writeHead(404).end();
          return;
        }
        const asset = await readFile(file);
        res.writeHead(200, {
          "Content-Type": mime[extname(file)] ?? "application/octet-stream",
          "Cache-Control": "no-store",
        });
        res.end(asset);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise<void>((accept, fail) => {
      server.once("error", fail);
      server.listen(0, "127.0.0.1", accept);
    });
    const addr = server.address();
    if (!addr || typeof addr === "string")
      throw new Error("Could not listen on loopback");
    return {
      origin: "http://127.0.0.1:" + addr.port,
      versionPath,
      foreignCache,
      deployments,
      publishTwo() {
        current = "two";
      },
      async close() {
        server.closeAllConnections();
        await new Promise<void>((accept, fail) =>
          server.close((err) => (err ? fail(err) : accept())),
        );
        await cleanup();
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
