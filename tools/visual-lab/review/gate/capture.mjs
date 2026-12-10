import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createReadStream, mkdirSync, existsSync } from "node:fs";
import { stat, readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createRequire } from "node:module";
import { resolve, join, extname, sep, basename } from "node:path";
import { availableParallelism, cpus, release } from "node:os";
const [stageDir, evidenceDir, label = "REHEARSAL"] = process.argv.slice(2);
assert(stageDir && evidenceDir, "node capture.mjs <built-stage> <fresh-dir> [review label]");
const stage = resolve(stageDir), dist = join(stage, "tools/visual-lab/dist"), out = resolve(evidenceDir);
assert(existsSync(join(dist, "index.html")) && !existsSync(out), "Use an existing exact build and new evidence directory");
mkdirSync(out, { recursive: true });
const require = createRequire(join(stage, "package.json"));
const { chromium, devices, expect } = require("@playwright/test");
async function fingerprint() {
  const sum = createHash("sha256");
  for (const file of (await readdir(dist, { recursive: true })).sort()) {
    const p=join(dist,file);
    if ((await stat(p)).isFile()) sum.update(file+"\0").update(await readFile(p));
  }
  return sum.digest("hex");
}
const integralHash=await fingerprint();
if (process.env.EXPECT_DIST_SHA256) assert.equal(integralHash, process.env.EXPECT_DIST_SHA256);
const server=createServer(async(req,res)=>{
  try {
    const pathname=new URL(req.url,"http://localhost").pathname;
    const p=resolve(dist,"."+(pathname==="/"?"/index.html":pathname));
    assert(p.startsWith(dist+sep));
    const s=await stat(p); assert(s.isFile());
    const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".png":"image/png",".mp3":"audio/mpeg"};
    res.writeHead(200,{"Content-Type":types[extname(p)]??"application/octet-stream","Content-Length":s.size,"Cache-Control":"no-store"});
    createReadStream(p).pipe(res);
  } catch {res.writeHead(404).end();}
});
server.listen(0,"127.0.0.1"); await once(server,"listening");
const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:["--no-sandbox"]});
const summary={
  label, build:basename(stage), distSha256:integralHash,
  bundles:(await readdir(join(dist,"assets"))).filter(n=>/^lab-.*\.(js|css)$/.test(n)),
  browser:browser.version(), host:{kernel:release(),cpu:cpus()[0]?.model,visibleCPUs:availableParallelism()},
  timingLimits:"Loopback, fresh no-store contexts, callback timing not actual FPS. No retail/mobile hardware. Cold route always loads Park B (the app default under the existing flag) then applies selected style.",
  samples:[],
};
const route=seq=>seq.map(([name,p])=>({name,at:p}));
const poses=route([
  ["bench",[1.65,3.55,20]], ["lamp",[2.6,4.94,63]], ["rear path",[3.55,1.60,0]],
  ["front tree",[4.51,3.87,35]], ["apartment door",[8.125,.9,35]],
]);
function pct(vals,p){const a=[...vals].sort((a,b)=>a-b);return Math.round(a[Math.ceil(a.length*p)-1]*100)/100;}
const mark=(name, value)=>expect(name).toBe(value);
async function trial(profile, viewport, touch, style) {
  const context=await browser.newContext(touch?{...devices["Pixel 7"],viewport,deviceScaleFactor:1}:{viewport,deviceScaleFactor:1});
  const page=await context.newPage();
  page.setDefaultTimeout(12_000);
  const errors=[], outbound=[];
  page.on("request",r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin) outbound.push(r.url());});
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const marks=[];
    const scan=()=>{
      const h=document.querySelector("#world");
      if(!h||h.dataset.ready!=="true"||!h.querySelector("canvas")||!h.dataset.renderedAssets) return;
      const signature=[h.dataset.room,h.dataset.style].join(":");
      if(marks.at(-1)?.signature===signature)return;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const again=[h.dataset.room,h.dataset.style].join(":");
        if(h.dataset.ready==="true"&&again===signature&&marks.at(-1)?.signature!==signature)
          marks.push({signature,time:performance.now()});
      }));
    };
    new MutationObserver(scan).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["data-ready","data-room","data-style","data-rendered-assets"]});
    window.__harnessReady=marks;
  });
  const host=page.locator("#world"), canvas=host.locator("canvas"), status=page.getByRole("status"),
    parse=s=>s.split(",").map(Number);
  const tap=element=>touch?element.tap():element.click();
  const ready=async(room,variant)=> {
    await expect(host).toHaveAttribute("data-room",room);
    await expect(host).toHaveAttribute("data-style",variant);
    await expect(host).toHaveAttribute("data-ready","true");
    await page.waitForFunction(s=>window.__harnessReady.some(m=>m.signature===s),room+":"+variant);
  };
  async function select(id,value) {
    await tap(page.getByRole("button",{name:"Cài đặt",exact:true}));
    const panel=page.getByRole("region",{name:"Cài đặt cảnh"});
    await panel.locator("#"+id).selectOption(value);
    await tap(panel.getByRole("button",{name:"Đóng cài đặt"}));
    await expect(panel).toBeHidden();
  }
  const readyTime=async key=> page.evaluate(k=>window.__harnessReady.filter(m=>m.signature===k).at(-1)?.time,key);
  async function hero(point) {
    await canvas.scrollIntoViewIfNeeded();
    await canvas.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const r=await canvas.boundingBox(), [cx,cy]=parse(await host.getAttribute("data-camera")), z=Number(await host.getAttribute("data-camera-zoom"));
    const [x,y,h]=point; const px=r.x+r.width/2+((x-y)*32-cx)*z, py=r.y+r.height/2+((x+y)*16-h-cy)*z;
    assert(px>=r.x&&px<=r.x+r.width&&py>=r.y&&py<=r.y+r.height,"target projected beyond canvas");
    if(touch) await page.touchscreen.tap(px,py); else await page.mouse.click(px,py);
  }
  const shot=name=>page.screenshot({path:join(out,`${profile}-${style}-${name}.jpg`),type:"jpeg",quality:84});
  const resources=()=>page.evaluate(()=>[...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")]
    .filter(r=>/^https?:/.test(r.name))
    .map(r=>({ key:`${r.name}:${r.startTime}`,url:new URL(r.name).pathname,at:r.responseEnd,body:r.encodedBodySize,transfer:r.transferSize })));
  function increment(before,after) {
    const keys=new Set(before.map(e=>e.key)); const newly=after.filter(e=>!keys.has(e.key));
    return {requests:newly.length,encodedBodyBytes:newly.reduce((s,r)=>s+r.body,0),transferEstimateBytes:newly.reduce((s,r)=>s+r.transfer,0),paths:newly.map(r=>r.url)};
  }
  const positions = {};
  let tracker;
  try {
    await page.goto(origin+"/?park-study=1");
    await ready("park","premium");
    await expect(host).toHaveAttribute("data-rendered-assets",/park-courtyard-tree/u);
    const boot=await readyTime("park:premium"); const base=(await resources()).filter(r=>r.at<=boot);
    const styleBegin=await page.evaluate(()=>performance.now());
    if(style!=="premium") { await select("style",style); await ready("park",style); }
    const activationTime=style==="premium"?null:Math.round((await readyTime("park:"+style))-styleBegin);
    const styleResources=await resources(); const styleExtra=increment(base,styleResources);
    await expect(host).toHaveAttribute("data-position","1.370,6.530");
    await expect(host).toHaveAttribute("data-lighting","day");
    await expect(host).toHaveAttribute("data-camera-follow","off");
    positions.parkSpawn=[await host.getAttribute("data-position"),await host.getAttribute("data-camera"),await host.getAttribute("data-camera-zoom")];
    await shot("park-day");
    tracker=await host.evaluateHandle(el=>{
      const moving=[]; let prev, t0, handle, active=true, sampling=true;
      function frame(t) {
        if(!active)return;
        const now=el.getAttribute("data-position");
        if(sampling&&t0!==undefined&&now!==prev)moving.push(t-t0);
        prev=now;t0=t;handle=requestAnimationFrame(frame);
      }
      handle=requestAnimationFrame(frame);
      return {moving,enable(active){sampling=active;},stop(){active=false;cancelAnimationFrame(handle);}};
    });
    await hero(poses[0].at); await expect(status).toContainText("đứng cạnh ghế dài");
    await hero(poses[1].at); await expect(status).toContainText("đứng cạnh đèn đọc sách");
    await hero(poses[2].at);
    await expect.poll(async()=>{const p=parse(await host.getAttribute("data-position"));return Math.hypot(p[0]-3.55,p[1]-1.60);}).toBeLessThan(.095);
    await expect(host).not.toHaveAttribute("data-movement-art", /.+/u);
    positions.behind=parse(await host.getAttribute("data-position"));
    await tracker.evaluate(o=>o.enable(false)); await shot("behind-tree"); await tracker.evaluate(o=>o.enable(true));
    await hero(poses[3].at); await expect(status).toContainText("đứng cạnh cây bóng mát");
    positions.front=await host.getAttribute("data-position");
    await tracker.evaluate(o=>o.enable(false)); await shot("front-tree");
    const frames=await tracker.evaluate(o=>{o.stop();return o.moving;});await tracker.dispose();tracker=null;
    assert(frames.length>=60,"too few actually moving rAF intervals");
    await select("lighting","evening"); await expect(host).toHaveAttribute("data-lighting","evening");
    await expect(host).toHaveAttribute("data-position",positions.front); await shot("park-evening");
    await select("lighting","day");
    await select("room","street"); await ready("street",style);
    const streetLoaded=await resources();
    positions.streetSpawn=[await host.getAttribute("data-position"),await host.getAttribute("data-camera"),await host.getAttribute("data-camera-zoom")];
    mark(positions.streetSpawn[0],"7.250,5.250");
    await shot("street-day");
    await hero(poses[4].at); await ready("apartment",style);
    const flatLoaded=await resources();
    await expect(host).toHaveAttribute("data-rendered-assets",/trial-apartment-sofa.*trial-apartment-door/u);
    positions.apartmentSpawn=[await host.getAttribute("data-position"),await host.getAttribute("data-camera"),await host.getAttribute("data-camera-zoom")];
    mark(positions.apartmentSpawn[0],"5.750,4.750");
    await shot("apartment-day");
    await select("lighting","evening");
    await expect(host).toHaveAttribute("data-lighting","evening");
    await expect(host).toHaveAttribute("data-position",positions.apartmentSpawn[0]);
    await shot("apartment-evening");
    assert.deepEqual(errors,[]); assert.deepEqual(outbound,[]);
    return {profile,viewport,style,positions,frames:{n:frames.length,p50ms:pct(frames,.5),p95ms:pct(frames,.95)},firstPlayableMs:Math.round(boot),coldToPlayable:increment([],base),styleActivationMs:activationTime,styleActivationPath:styleExtra,streetIncrement:increment(styleResources,streetLoaded),apartmentIncrement:increment(streetLoaded,flatLoaded)};
  } catch(error) {
    await shot("failure").catch(()=>{});
    throw error;
  } finally {
    if(tracker)await tracker.evaluate(o=>o.stop()).catch(()=>{});
    await context.close();
  }
}
try {
  for(const [profile,viewport,touch] of [["desktop",{width:1024,height:768},false],["touch-375",{width:375,height:812},true]]) {
    for(const style of ["cozy","premium","urban"]) {
      const sample=await trial(profile,viewport,touch,style); summary.samples.push(sample);
      await writeFile(join(out,"results.json"),JSON.stringify(summary,null,2)+"\n");
      console.log(profile,style,`first-playable=${sample.firstPlayableMs}ms rAF=${sample.frames.p50ms}/${sample.frames.p95ms}ms n=${sample.frames.n}`);
    }
    const [a,b,c]=summary.samples.filter(s=>s.profile===profile);
    const [ax,ay]=a.positions.front.split(",").map(Number);
    assert(Math.hypot(ax-4.51,ay-5.49)<=.026,"front tree approach out of tolerance");
    for(const entry of [b,c]) {
      for(const k of ["parkSpawn","streetSpawn","apartmentSpawn"])
        assert.deepEqual(entry.positions[k],a.positions[k],`unstable ${profile}/${k}`);
      // Fixed target and camera, but Phaser intentionally stops within 0.025
      // world units of a waypoint. Compare to the single authored approach,
      // not to rounded coordinates from a different animation frame.
      const [fx,fy]=entry.positions.front.split(",").map(Number);
      assert(Math.hypot(fx-4.51,fy-5.49)<=.026,"front tree approach out of tolerance");
      const [x,y]=a.positions.behind,[p,q]=entry.positions.behind;
      const zoom=Number(a.positions.parkSpawn[2]);
      const pixels=(dx,dy)=>Math.hypot((dx-dy)*32*zoom,(dx+dy)*16*zoom);
      assert(pixels(p-x,q-y)<=1,"rear camera-projected mismatch exceeds 1 CSS px");
      assert(pixels(fx-ax,fy-ay)<=1,"front camera-projected mismatch exceeds 1 CSS px");
    }
  }
  assert.equal(await fingerprint(),integralHash,"dist changed during capture");
} finally {await browser.close();server.close();}
