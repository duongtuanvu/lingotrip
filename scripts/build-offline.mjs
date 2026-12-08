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
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/index.html')));return;}
  if(FILES.includes(url.pathname))e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));
});
`,
);
