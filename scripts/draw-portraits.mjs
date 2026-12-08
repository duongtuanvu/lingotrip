import { writeFileSync } from "node:fs";
const svg = (w, h, s) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const art = {};
art.tree = svg(
  100,
  118,
  `<defs><linearGradient id="c" x2="0.45" y2="1"><stop stop-color="#a9d488"/><stop offset="1" stop-color="#477f64"/></linearGradient></defs><ellipse cx="54" cy="104" rx="35" ry="10" fill="#173c33" opacity=".21"/><path d="m45 49 13 1 1 47-7 11-8-6z" fill="#825841"/><path d="m51 75 12-18 5 2-15 23z" fill="#a47a58"/><path d="M28 79C8 77 2 60 15 49 8 34 18 22 31 23c1-18 29-26 39-6 16-5 29 8 28 22-1 9-3 13-7 17 12 15-5 29-19 26-7 9-27 11-44-3Z" fill="url(#c)" stroke="#487e68" stroke-width="2"/><path d="M19 47c6-8 15-7 22-5M33 25c8-5 18-5 23-1M56 61c11-11 22-11 32-7" fill="none" stroke="#d5edaa" stroke-width="3" opacity=".43" stroke-linecap="round"/><path d="M15 65c12 10 24 12 38 12s31-5 42-17c-1 18-21 29-42 28-20 0-31-6-38-23Z" fill="#366c58" opacity=".41"/><g fill="#e8b999"><circle cx="30" cy="47" r="2"/><circle cx="73" cy="35" r="2"/><circle cx="59" cy="70" r="2"/><circle cx="38" cy="67" r="1.8"/></g>`,
);
art.building = svg(
  218,
  162,
  `<ellipse cx="109" cy="142" rx="100" ry="15" fill="#284338" opacity=".2"/><path d="m20 105 102-46 81 42v25l-93 27-90-26z" fill="#bfa384"/><path d="m25 99 96-47 71 41v30l-81 26-85-26z" fill="#e9d9a9"/><path d="m111 78 81 15v30l-81 26z" fill="#cba57c"/><path d="m46 69 67-31 62 31v36l-64 30-65-24z" fill="#f4dec0"/><path d="m111 77 64-8v36l-64 30z" fill="#e3b785"/><path d="m43 67 68-45 76 42-76 46z" fill="#80a882"/><path d="m8 77 101-70 99 61-99 56z" fill="#455b4f"/><path d="m9 74 100-69 98 61-98 54z" fill="#567a65"/><path d="m109 5 1 114 98-53z" fill="#416453"/><path d="m11 73 98-67 98 59M38 90l83-75M63 100l79-73M87 111l75-71m-26 65L84 23m73 70L65 34m109 48L49 48" fill="none" stroke="#8da88a" stroke-width="2" opacity=".49"/><path d="m62 105 23 10v19l-23-8zm73 12 19-9v19l-19 8z" fill="#496756" stroke="#9b6744" stroke-width="2"/><path d="m103 121 18-8v20l-18 7z" fill="#775641"/><g fill="#d79068"><circle cx="38" cy="118" r="4"/><circle cx="174" cy="119" r="4"/></g>`,
);
art.pond = svg(
  112,
  63,
  `<path d="M3 32c1-18 22-30 51-30 33-2 55 12 56 29s-21 30-54 31S1 50 3 32Z" fill="#789d7e"/><path d="M9 33c0-15 22-26 48-26 29-1 48 10 47 24S85 54 57 56 7 47 9 33Z" fill="#79aaa4" stroke="#d7d9ad" stroke-width="4"/><path d="M28 34c5-4 24-7 34-5m8 10c7 0 18-4 21-8M37 44c7 2 18 2 24 1" fill="none" stroke="#c7e1bc" stroke-width="2" stroke-linecap="round"/><ellipse cx="79" cy="23" rx="11" ry="5" fill="#557c61"/><path d="m77 23 2-9 3 6 5-3-3 7z" fill="#e9afac"/>`,
);
art.fence = svg(
  64,
  53,
  `<ellipse cx="32" cy="43" rx="29" ry="7" fill="#284338" opacity=".15"/><path d="M6 40V20l7-4v21m38-19V4l8-4v24" stroke="#9e7754" stroke-width="6" fill="none"/><path d="m11 23 41-17v5L11 29zm0 8 42-17v6L11 38z" fill="#b99869"/><path d="m11 23 41-17m-41 25 42-17" stroke="#ebcea0" stroke-width="1.8"/>`,
);
art.lamp = svg(
  42,
  67,
  `<ellipse cx="24" cy="60" rx="14" ry="5" fill="#284338" opacity=".2"/><path d="M20 61V17h5v44" fill="#4f6b57"/><path d="m12 16 10-9 9 9z" fill="#48715d"/><rect x="15" y="17" width="14" height="16" rx="2" fill="#f7d489" stroke="#886a51" stroke-width="2"/><path d="M22 17v15m-7-7h14" stroke="#a9875b"/><path d="M12 34h19" stroke="#52735d" stroke-width="3"/>`,
);
art.object = svg(
  54,
  62,
  `<ellipse cx="26" cy="54" rx="21" ry="6" fill="#244439" opacity=".25"/><path d="M13 34v22m27-23v22" stroke="#865e49" stroke-width="5"/><path d="m5 13 39-3 5 25-42 6z" fill="#be9469" stroke="#805f4a" stroke-width="2"/><path d="m10 17 32-3 3 17-34 5z" fill="#f0d8a4"/><path d="m16 24 19-2m-4-4 5 4-4 5" stroke="#59766a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
);
art.portal = svg(
  80,
  92,
  `<ellipse cx="42" cy="84" rx="35" ry="8" fill="#665939" opacity=".21"/><path d="M7 80V34h9v46m50 1V35h8v46" stroke="#987052" stroke-width="6" fill="none"/><path d="m1 33 38-27 40 26-10 7-30-14-30 15z" fill="#5b8068" stroke="#446753" stroke-width="2"/><path d="M24 43h32v18H24z" fill="#f4db93" stroke="#a68652" stroke-width="2"/><path d="M32 52h16m-5-5 6 5-6 5" stroke="#586a52" stroke-width="2" stroke-linecap="round" fill="none"/>`,
);
for (const [key, jacket, hair] of [
  ["player", "#bd684f", "#483a37"],
  ["player-moss", "#4f8a6e", "#433933"],
  ["player-dusk", "#6676a9", "#422e34"],
  ["npc", "#518b84", "#473332"],
]) {
  art[key] = svg(
    48,
    65,
    `<ellipse cx="24" cy="59" rx="15" ry="4" fill="#244439" opacity=".24"/><path d="m17 43 7 1-2 13-8 1zm7 1 7-1 3 14-8 1z" fill="#54635c"/><path d="m14 54 9 1v5H12zm12 1 9-1 2 6H26z" fill="#493d36"/><path d="M12 34q12-9 25 0l-3 17q-11 5-20 0z" fill="${jacket}" stroke="#624e45" stroke-width="1.2"/><path d="m15 37-5 9 4 4m21-13 4 9-4 4" stroke="#dda283" stroke-width="4" stroke-linecap="round" fill="none"/><path d="m13 41 5 4v6l-4 1z" fill="#d5a468"/><path d="M10 20C8 13 17 6 24 6c11 0 17 6 16 16l-4 6H13Z" fill="${hair}"/><ellipse cx="24.5" cy="24" rx="13" ry="12" fill="#edb79b"/><path d="M11 23c2-10 5-13 13-14 9 1 13 5 14 13-8-1-13-3-17-8-2 4-5 7-10 9z" fill="${hair}"/><path d="M13 12c4-9 15-10 23 0l-1 3c-8-2-15-4-23 1z" fill="#e0ac72"/><path d="M12 15c-4 1-6 3-2 4 7-2 13-3 24-2" stroke="#efc68b" stroke-width="3" stroke-linecap="round" fill="none"/><g fill="#453b38"><circle cx="21" cy="25" r="1.2"/><circle cx="30" cy="25" r="1.2"/></g><path d="M23 29q2.5 2 5 0" fill="none" stroke="#a35f59" stroke-linecap="round"/><path d="m19 37 5 6 6-6" fill="none" stroke="#f2d49c" stroke-width="2"/>`,
  );
}
for (const [k, s] of Object.entries(art))
  writeFileSync("apps/web/public/art/" + k + ".svg", s + "\n");
