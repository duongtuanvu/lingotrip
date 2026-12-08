import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const bundle = process.argv[2];
if (!bundle) throw new Error("Missing bundled Worker");
const worker = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: (await readFile(bundle, "utf8")).split("//# sourceMappingURL=")[0],
    compatibilityDate: "2025-11-18",
    d1Databases: ["DB"],
    bindings: { ALLOW_EXPERIMENTAL_SYNC: "false" },
  }),
);
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost:4173");
    const method = req.method ?? "GET";
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(req.headers))
      if (value !== undefined)
        headers[name] = Array.isArray(value) ? value.join(", ") : value;
    const response = await worker.dispatchFetch(url.href, {
      method,
      headers,
      ...(method === "GET" || method === "HEAD"
        ? {}
        : { body: Readable.toWeb(req), duplex: "half" }),
    });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(502).end();
  }
});
server.listen(8787, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => server.close(() => void worker.dispose()));
