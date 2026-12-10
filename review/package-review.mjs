import { cp, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const [repoPath, outputPath] = process.argv.slice(2);
if (!repoPath || !outputPath)
  throw new Error(
    "usage: node package-review.mjs <repo> <new-output-directory>",
  );
const repo = await realpath(repoPath);
const output = resolve(outputPath);
const { fresh } = await import(
  pathToFileURL(resolve(repo, "packages/core/profile.ts")).href
);
await mkdir(output); // never overwrite a frozen build or production target
const dist = resolve(output, "dist");
await cp(resolve(repo, "dist"), dist, { recursive: true, errorOnExist: true });
const index = resolve(dist, "index.html");
const html = await readFile(index, "utf8");
if (!html.includes("<body>") || !html.includes('<div id="root"></div>'))
  throw new Error("Unexpected LingoTrip HTML");
const seed = fresh("restaurant");
seed.position = { x: 5.25, y: 8.75 };
const navigation = `<nav id="pilot-review" aria-label="So sánh đồ họa">
  <span><b>Nhà hàng Bắc Kinh</b><small>Bản thử riêng · tiến độ tách khỏi game chính</small></span>
  <div><a id="pilot-original" href="/?visual-style=cartoon&visual-pilot=restaurant-original">Bản hiện tại</a>
  <a id="pilot-premium" href="/?visual-style=cartoon">Thử 3D</a></div>
</nav>`;
await writeFile(
  index,
  html
    .replace(
      "<body>",
      `<body>${navigation}<script src="/review-start.js"></script>`,
    )
    .replace("</head>", '<link rel="stylesheet" href="/review.css"></head>'),
);
await writeFile(
  resolve(dist, "review-start.js"),
  `
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has("visual-style") && !q.has("visual-pilot")) {
    q.set("visual-style", "cartoon");
    history.replaceState(null, "", "?" + q);
  }
  const style = q.get("visual-pilot") === "restaurant-b" || (q.get("visual-pilot") !== "restaurant-original" && q.get("visual-style") === "cartoon" && q.get("restaurant") !== "legacy") ? "premium" : "original";
  document.querySelector("#pilot-" + style).setAttribute("aria-current", "true");
  try {
    const key = "lingotrip:profile:v1";
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(${JSON.stringify(seed)}));
  } catch (e) {
    document.querySelector("#pilot-review small").textContent = "Trình duyệt không cho lưu tiến độ bản thử.";
  }
})();
`,
);
await writeFile(
  resolve(dist, "review.css"),
  `
#pilot-review { box-sizing:border-box; margin:0 auto; max-width:1280px; padding:8px clamp(10px,3vw,24px); display:flex; align-items:center; gap:8px 16px; justify-content:space-between; flex-wrap:wrap; color:#edf4ff; background:#23374e; }
#pilot-review span { display:grid; gap:2px; }
#pilot-review small { font-size:.82rem; color:#cbd9e9; }
#pilot-review div { display:flex; gap:6px; flex-wrap:wrap; }
#pilot-review a { display:grid; min-height:44px; place-items:center; padding:0 12px; color:#deebf9; border:1px solid #98a9bd; border-radius:8px; text-decoration:none; }
#pilot-review a[aria-current] { color:#173046; background:#c4e2ec; border-color:#c4e2ec; }
#pilot-review a:focus-visible { outline:3px solid #fff; outline-offset:2px; }
`,
);
const sw = spawnSync(
  process.execPath,
  [resolve(repo, "scripts/build-offline.mjs")],
  {
    cwd: output,
    stdio: "inherit",
  },
);
if (sw.status !== 0)
  throw new Error("Failed to rebuild isolated preview cache");
