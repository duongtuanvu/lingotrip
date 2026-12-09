import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { URL } from "node:url";

const workerVersion = 2;
const items = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => {
    const parent = e.parentPath.replaceAll("\\", "/");
    return `/${parent.replace(/^.*?dist\/?/, "")}${parent.endsWith("dist") ? "" : "/"}${e.name}`;
  })
  .filter((p) => !p.endsWith("/sw.js"))
  .sort();
const build = createHash("sha256").update(
  await readFile(new URL(import.meta.url)),
);
for (const f of items) build.update(await readFile("dist" + f));
const id = `lingotrip-v${workerVersion}-${build.digest("hex").slice(0, 14)}`;
const precache = items.filter((path) => !path.startsWith("/audio/ambience/"));
if (!precache.includes("/index.html"))
  throw new Error("Missing PWA HTML shell");

await writeFile(
  "dist/sw.js",
  `const CACHE=${JSON.stringify(id)}, FILES=${JSON.stringify(precache)};
const SHELL='/index.html', LEGACY=/^lingotrip-[a-f0-9]{14}$/, OWN=/^lingotrip-(?:v2-)?[a-f0-9]{14}$/;
const root=()=>new URL('/',self.location.origin).href;
const directRequest=url=>new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'});
function safeShell(response) {
  try {
    if(!response||response.status!==200||response.type==='opaque'||response.type==='opaqueredirect')return false;
    const redirected=response.redirected;
    if(redirected!==false&&redirected!==undefined)return false;
    if(response.url&&response.url!==root())return false;
    return /^text\\/html(?:\\s*;|$)/i.test(response.headers.get('Content-Type')||'');
  } catch {
    // Reject unexpected accessors; never turn a redirect into synthetic HTML.
    return false;
  }
}
async function networkShell() {
  // The host may redirect /index.html to /. Fetch only the canonical root.
  const response=await fetch(directRequest(root()));
  if(!safeShell(response))throw new Error('Unusable PWA shell');
  return response;
}
async function install() {
  const keys=await caches.keys();
  const migrate=keys.some(key=>LEGACY.test(key));
  const shell=await networkShell();
  const cache=await caches.open(CACHE);
  try {
    await cache.addAll(FILES.filter(path=>path!==SHELL).map(path=>directRequest(new URL(path,self.location.origin))));
    await cache.put(SHELL,shell);
  } catch (error) {
    // Do not modify the still-active cache if this deployment is incomplete.
    if(!keys.includes(CACHE))await caches.delete(CACHE);
    throw error;
  }
  // Existing affected clients may be unable to open the page and close every
  // tab. Activate automatically once, only when replacing a v1 app cache.
  if(migrate)await self.skipWaiting();
}
async function activate() {
  const keys=await caches.keys();
  const migrate=keys.some(key=>LEGACY.test(key));
  await Promise.all(keys.filter(k=>OWN.test(k)&&k!==CACHE).map(k=>caches.delete(k)));
  if(migrate)await self.clients.claim();
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil(activate()));
const fromThisBuild=request=>caches.open(CACHE).then(c=>c.match(request));
async function appShell() {
  const cached=await fromThisBuild(SHELL);
  if(safeShell(cached))return cached;
  return networkShell().catch(()=>Response.error());
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(e.request.mode==='navigate'){
    if(url.pathname==='/'||url.pathname===SHELL)e.respondWith(appShell());
    else e.respondWith(fetch(e.request).catch(appShell));
    return;
  }
  if(url.pathname===SHELL){e.respondWith(appShell());return;}
  if(FILES.includes(url.pathname))e.respondWith(fromThisBuild(e.request).then(hit=>hit||fetch(e.request)));
});
`,
);
