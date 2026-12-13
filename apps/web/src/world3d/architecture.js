import * as T from "three";
import { texture, plane } from "./kit.js";
// Caption, joinery, accent and flooring for each destination.
export const places = {
  courtyard: ["LingoTrip", 0x972d28, 0x25695c, "garden"],
  station: ["CENTRAL STATION", 0x2d5162, 0xe99836, "rail"],
  "pek-arrivals": ["PEK   •   ARRIVALS", 0x215580, 0xe8a438, "terminal"],
  dongzhimen: ["DONGZHIMEN", 0x226985, 0xffb537, "rail"],
  dongcheng: ["DONGCHENG", 0xb04d39, 0x126664, "street"],
  hutong: ["HUTONG", 0x893836, 0x347572, "street"],
  hotel: ["JADE HOTEL", 0x225558, 0xd09342, "marble"],
  "hotel-guest-room": ["ROOM  308", 0x46726f, 0xdf9975, "oak"],
  restaurant: ["NOODLE HOUSE", 0xa63f32, 0xe7ac48, "oak"],
  market: ["FRESH MARKET", 0x26856d, 0xffaa35, "street"],
  convenience: ["DAILY MART", 0x128874, 0xf79942, "tile"],
  beihai: ["BEIHAI", 0x387961, 0xee9856, "garden"],
  palace: ["IMPERIAL PALACE", 0x9f2933, 0xf6b833, "garden"],
  "london-tube": ["UNDERGROUND", 0x253980, 0xd63838, "rail"],
  "london-cafe": ["BLOOM  •  COFFEE", 0x2d5f52, 0xb86b4b, "oak"],
  "dongzhimen-train-vestibule": [
    "AIRPORT EXPRESS",
    0x125b83,
    0xffab37,
    "terminal",
  ],
  "beijing-life-apartment": ["", 0x3d686d, 0xe89a69, "oak"],
  "beijing-life-office": ["WORKSPACE", 0x2c5878, 0xe2a664, "tile"],
  "beijing-life-bistro": ["JADE  •  BISTRO", 0x953742, 0xe2ae53, "oak"],
  "beijing-life-cafe": ["SUNNY  CAFÉ", 0x417267, 0xc78048, "oak"],
  "factory-quality-lab": ["QUALITY CONTROL", 0x235884, 0xf0ad36, "tile"],
};
const ivory = 0xffefd8,
  maple = 0xd99562,
  slate = 0x314255;
export function buildShell(scene, world, K, unit) {
  const { id } = world,
    W = world.width * unit,
    D = world.height * unit;
  const [name, trim, accent, type] = places[id],
    out = ["garden", "street"].includes(type);
  const wood = type === "oak",
    rail = type === "rail",
    glass = type === "terminal" || rail;
  let seed = 17;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const floor = texture(1536, 1536, (c, w, h) => {
    c.fillStyle = wood ? "#b4815a" : "#afa69b";
    c.fillRect(0, 0, w, h);
    const n = Math.round(W / (wood ? 2.5 : 1.22)),
      m = Math.round(D / (wood ? 0.38 : 1.22)),
      a = w / n,
      b = h / m;
    for (let i = 0; i < m; i++)
      for (let j = -1; j < n; j++) {
        const x = (j + (i % 2) * 0.5) * a,
          y = b * i;
        c.fillStyle = (
          wood
            ? ["#e7b57f", "#efc999", "#ecbf8c", "#f3cea0"]
            : out
              ? ["#ece0c9", "#e9d7bf", "#f5e3cd", "#e8d4b6"]
              : ["#e3dfd8", "#f8eddf", "#f3e9db", "#eee6db"]
        )[Math.floor(rand() * 4)];
        c.fillRect(x + 0.65, y + 0.65, a - 1.3, b - 1.3);
        if (wood) {
          c.fillStyle = "#96501912";
          for (let k = 0; k < 18; k++)
            c.fillRect(
              x + rand() * a,
              y + rand() * b,
              rand() * a * 0.36,
              rand() * 1.2,
            );
        }
      }
    if (id === "dongcheng") {
      c.fillStyle = "#798492";
      c.fillRect(0, h * 0.46, w, h * 0.2);
      c.fillStyle = "#ffffed";
      for (let j = 0; j < 19; j++) c.fillRect((j * w) / 19, h * 0.56, 46, 4);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 8; j++)
          c.fillRect(w * (0.29 + i * 0.41), h * (0.47 + j * 0.024), 120, 21);
    }
    if (rail) {
      c.fillStyle = "#f6ba39";
      c.fillRect(
        0,
        (h * (world.navigation?.walkable[0].top ?? 2)) / world.height,
        w,
        21,
      );
    }
    if (id === "factory-quality-lab") {
      c.strokeStyle = "#ffa62d";
      c.lineWidth = 10;
      c.strokeRect(245, 940, 315, 250);
      c.strokeRect(912, 586, 364, 266);
    }
    const v = c.createRadialGradient(
      w * 0.5,
      h * 0.43,
      60,
      w * 0.5,
      h * 0.43,
      w * 0.74,
    );
    v.addColorStop(0, "#fff2bb26");
    v.addColorStop(0.58, "#fff3d424");
    v.addColorStop(1, "#52203470");
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
    if (!out) {
      c.save();
      c.transform(1, 0, -0.45, 1, w * 0.21, 0);
      const sun = c.createLinearGradient(0, 0, 0, h * 0.75);
      sun.addColorStop(0, "#fff6c99c");
      sun.addColorStop(1, "#fff6c900");
      c.fillStyle = sun;
      for (let i = 0; i < 6; i++)
        c.fillRect(w * 0.142 * i, 0, w * 0.125, h * 0.8);
      c.restore();
    }
  });
  if (wood) {
    const c = floor.image.getContext("2d");
    function rug(x, y, w, h, tone) {
      c.save();
      c.scale(1536 / world.width, 1536 / world.height);
      c.fillStyle = tone;
      c.strokeStyle = "#f5d6a2";
      c.lineWidth = 0.035;
      for (const m of [0, 0.11, 0.18]) {
        c.beginPath();
        c.roundRect(x - w / 2 + m, y - h / 2 + m, w - 2 * m, h - 2 * m, 0.22);
        if (!m) c.fill();
        else c.stroke();
      }
      c.fillStyle = "#ffefd630";
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          c.save();
          c.translate(x + i * w * 0.134, y + j * h * 0.137);
          c.rotate(0.785);
          c.fillRect(-0.092, -0.092, 0.184, 0.184);
          c.restore();
        }
      c.restore();
    }
    if (id === "beijing-life-apartment") {
      rug(6.97, 5.57, 3.42, 2.95, "#b56647");
      rug(1.9, 2.27, 3.29, 3.53, "#93aba1");
    } else if (id.includes("cafe"))
      rug(world.width * 0.5, world.height * 0.57, 4.4, 3.36, "#69988c");
    else if (id === "restaurant") {
      rug(3.19, 4.6, 3.45, 3.17, "#944a3e");
      rug(8.65, 5.12, 3.45, 3.17, "#944a3e");
    } else rug(world.width / 2, world.height * 0.55, 3.97, 3.25, "#b86b4e");
  }
  const shell = new T.Group();
  scene.add(shell);
  plane(shell, floor, W / 2, 0, D / 2, W, D, true, true);
  const base = K.group(shell, W / 2, D / 2);
  base.box(
    out ? 0xdabf98 : wood ? 0xd69a63 : 0xd7d1c4,
    0,
    -0.137,
    0,
    W + 16,
    0.259,
    D + 16,
  );
  base.box(out ? 0xefdcb0 : 0xa5795b, 0, -0.043, 0, W + 0.29, 0.082, D + 0.29);
  base.finish(false);
  if (!out) {
    const roof = texture(512, 512, (c, w, h) => {
      c.fillStyle = "#ffefde";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#efdbbd";
      for (let i = 0; i <= 10; i++) c.fillRect((i * w) / 10, 0, 3, h);
    });
    plane(
      shell,
      roof,
      W / 2,
      glass ? 5.29 : 4.19,
      D / 2,
      W + 0.14,
      D + 0.14,
    ).rotation.x = Math.PI / 2;
  }
  // A continuous skyline outside all four walls, also visible on camera turns.
  const sky = texture(2048, 768, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#5fc3ed");
    g.addColorStop(0.58, "#fff6d9");
    g.addColorStop(1, "#81b689");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      c.fillStyle = "#ffffff80";
      c.beginPath();
      c.ellipse(
        rand() * w,
        170 + rand() * 140,
        30 + rand() * 95,
        15 + rand() * 30,
        0,
        0,
        7,
      );
      c.fill();
    }
    for (let i = 0; i < 70; i++) {
      const x = rand() * w,
        y = 310 + rand() * 150;
      c.fillStyle = ["#aed0dc", "#b2dadd", "#bed4d2", "#c3dce2"][i % 4];
      c.fillRect(x, y, 58, 400);
      c.fillStyle = "#ffffff64";
      for (let j = 0; j < 12; j++) c.fillRect(x + 4, y + 7 + j * 13, 43, 5);
    }
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ["#98bc70", "#73ac74", "#699d6d", "#a0c86f"][i % 4];
      c.beginPath();
      c.arc(rand() * w, 550 + rand() * 91, 35 + rand() * 48, 0, 7);
      c.fill();
    }
  });
  const sides = [];
  for (const [x, z, angle, len] of [
    [W / 2, 0, 0, W],
    [0, D / 2, Math.PI / 2, D],
    [W, D / 2, -Math.PI / 2, D],
    [W / 2, D, Math.PI, W],
  ]) {
    const far = K.group(shell, x, z, angle);
    plane(far.root, sky, 0, 1, -7, len + 28, 25);

    const walls = K.group(shell, x, z, angle),
      { box, cyl, ball, sign, plant } = walls;
    const count = Math.ceil(len / 3),
      step = len / count;
    if (out) {
      for (let i = 0; i < count; i++) {
        let p = (i + 0.5) * step - len / 2;
        if (id === "dongcheng" || id === "market") {
          const h = 3 + rand() * 4;
          far.box(
            [0xf0c299, 0xf6dfb4, 0xa0c7bf][i % 3],
            p,
            h / 2,
            -2,
            step - 0.07,
            h,
            3,
          );
          for (let j = 0; j < 3; j++)
            for (let k = 1; k < h - 1; k += 1.45) {
              far.box(
                0x528493,
                p + step * (j - 1) * 0.292,
                k + 0.31,
                -0.47,
                0.61,
                1,
                0.12,
              );
              far.box(
                ivory,
                p + step * (j - 1) * 0.292,
                k - 0.23,
                -0.39,
                0.78,
                0.12,
                0.23,
              );
            }
          far.box(ivory, p, h, -2, step, 0.26, 3.2);
        } else {
          box(id === "palace" ? trim : 0xffe7cc, p, 1, -0.26, step, 2, 0.35);
          box(slate, p, 2.1, -0.26, step, 0.22, 0.84);
        }
        if (i % 2 === 0 || id === "beihai") {
          const h = 2.1 + rand();
          cyl(0x80533d, p, h / 2, -0.54, 0.135, h, 0.23);
          for (let k = 0; k < 10; k++)
            ball(
              [0x5d9647, 0x98bb39, 0x73ac42, 0x3b8548][k % 4],
              p + Math.sin(k * 4) * 0.74,
              h + Math.cos(k * 4) * 0.58 + 0.41,
              -0.65 + Math.sin(k) * 0.59,
              0.86,
              0.94,
              0.81,
            );
        }
      }
    } else {
      const H = glass ? 5.3 : 4.2;
      box(trim, 0, 0.44, -0.105, len, 0.88, 0.24);
      box(maple, 0, 0.92, 0, len, 0.12, 0.13);
      box(ivory, 0, H - 0.39, -0.12, len, 0.8, 0.26);
      box(trim, 0, H - 0.13, 0.06, len, 0.16, 0.24);
      for (let i = 0; i <= count; i++) {
        const p = step * i - len / 2;
        box(glass ? slate : ivory, p, H / 2, 0, 0.18, H, 0.19);
        if (i === count) break;
        if (!glass && (i % 3 === 0 || angle === Math.PI)) {
          box(0xffebcd, p + step / 2, H / 2, -0.09, step, H - 0.4, 0.15);
          for (let j = 0; j < 7; j++)
            box(
              trim,
              p + (step * (j + 0.5)) / 7,
              0.5,
              0.036,
              0.026,
              0.8,
              0.047,
            );
        } else {
          box(ivory, p + step / 2, 2.63, 0, step, 0.078, 0.12);
          box(ivory, p + step / 2, H / 2, 0, 0.08, H, 0.11);
          if (wood)
            for (let j = 0; j < 5; j++)
              cyl(
                j % 2 ? 0xffddba : 0xffedcf,
                p + 0.08 * j,
                2.27,
                0.12,
                0.087,
                2.75,
                0.11,
              );
        }
        if (angle === 0 && i % 2 === 1 && Math.abs(p) > 1.75) {
          cyl(slate, p, H - 0.42, 0.72, 0.021, 0.83);
          cyl(trim, p, H - 0.98, 0.72, 0.14, 0.38, 0.34);
          cyl(0xffdc94, p, H - 1.19, 0.72, 0.322, 0.051);
        }
      }
      if (name && angle === 0) {
        box(trim, 0, H - 0.79, 0.15, 4.64, 0.87, 0.18, 0.085);
        sign(name, 0, H - 0.79, 0.25, 4.5, 0.76);
        box(accent, 0, H - 1.23, 0.14, 4.42, 0.058, 0.15);
      }
      if (wood && angle === 0) {
        for (const q of [-1, 1]) {
          const xx = q * len * 0.348;
          box(maple, xx, 2.76, 0.25, 1.48, 1.01, 0.096, 0.04);
          box(ivory, xx, 2.76, 0.314, 1.39, 0.927, 0.047);
          ball(0xf1a267, xx - 0.22, 2.89, 0.361, 0.161, 0.161, 0.02);
          ball(0x467579, xx + 0.157, 2.591, 0.357, 0.45, 0.17, 0.021);
          ball(0x92b79b, xx - 0.216, 2.533, 0.38, 0.39, 0.124, 0.017);
        }
      }
      if (angle === 0) {
        plant(-len / 2 + 0.42, 0, 0.37, 1.53);
        plant(len / 2 - 0.42, 0, 0.37, 1.6);
      }
    }
    far.finish(false);
    sides.push(walls.finish(false));
  }
  return { sides, W, D, out };
}
