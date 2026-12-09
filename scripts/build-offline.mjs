import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
const items = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => {
    const parent = e.parentPath.replaceAll("\\", "/");
    return `/${parent.replace(/^.*?dist\/?/, "")}${parent.endsWith("dist") ? "" : "/"}${e.name}`;
  })
  .filter((p) => !p.endsWith("/sw.js"))
  .sort();
const build = createHash("sha256");
for (const f of items) build.update(await readFile("dist" + f));
const id = "lingotrip-" + build.digest("hex").slice(0, 14);
const precache = items.filter((path) => !path.startsWith("/audio/ambience/"));
await writeFile(
  "dist/sw.js",
  `const CACHE=${JSON.stringify(id)}, FILES=${JSON.stringify(precache)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ids=>Promise.all(ids.filter(k=>k.startsWith('lingotrip-')&&k!==CACHE).map(k=>caches.delete(k))))));
const fromThisBuild=request=>caches.open(CACHE).then(c=>c.match(request));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(e.request.mode==='navigate'){
    // A waiting worker can already have another build in CacheStorage.
    // Keep a controlled app navigation on the active worker's shell and assets.
    if(url.pathname==='/'||url.pathname==='/index.html')
      e.respondWith(fromThisBuild('/index.html').then(hit=>hit||fetch(e.request)));
    else e.respondWith(fetch(e.request).catch(()=>fromThisBuild('/index.html')));
    return;
  }
  if(FILES.includes(url.pathname))e.respondWith(fromThisBuild(e.request).then(hit=>hit||fetch(e.request)));
});
`,
);
