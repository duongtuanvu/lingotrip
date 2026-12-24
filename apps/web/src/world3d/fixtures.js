import { staffedCounterDepth } from "./npc-look.ts";
import { places } from "./architecture.js";
const oak = 0xc48755,
  cream = 0xfff0d5,
  dark = 0x343847,
  white = 0xfffaf1,
  gold = 0xffba3a,
  red = 0xd54832,
  mint = 0x78bdb1,
  blue = 0x69b9dc;
const signs = [red, gold, mint, blue];
export function fixture(K, parent, world, e, unit, props) {
  const { id, kind } = e;
  const f = world.navigation?.footprints[id];
  const width = f ? (f.right - f.left) * unit : 1.08,
    depth = f ? (f.bottom - f.top) * unit : 0.7;
  const [, trim, accent] = places[world.id];
  const g = K.group(parent, e.x * unit, e.y * unit),
    { root, box, ball, cyl, plant, sign } = g;
  const match = (re) => re.test(id);
  const both = [-1, 1],
    pi = Math.PI;
  function desk(w, d, h = 0.96) {
    box(oak, 0, h - 0.066, 0, w, 0.132, d, 0.049);
    for (const s of both)
      for (const j of both)
        cyl(
          0x794637,
          s * w * 0.37,
          h * 0.46,
          j * d * 0.34,
          0.061,
          h * 0.92,
          0.039,
        );
  }
  function mug(x, y, z) {
    cyl(white, x, y + 0.103, z, 0.115, 0.206, 0.083);
    cyl(0x673d32, x, y + 0.208, z, 0.092, 0.006);
    ball(cream, x + 0.107, y + 0.097, z, 0.049, 0.067, 0.021);
    cyl(cream, x, y + 0.014, z, 0.173, 0.023);
  }
  function lantern(x, y, z) {
    ball(red, x, y, z, 0.176, 0.225, 0.176);
    for (const j of both) cyl(gold, x, y + j * 0.207, z, 0.094, 0.048);
    cyl(gold, x, y - 0.301, z, 0.023, 0.15);
  }
  function house(w, h, d, traditional) {
    box(traditional ? 0xd56745 : 0xf5cca6, 0, h / 2, 0, w, h, d, 0.044);
    for (let i = -1; i <= 1; i++) {
      box(dark, i * w * 0.29, 1.24, d / 2, w * 0.24, 2.42, 0.069);
      box(0x77abb1, i * w * 0.29, 1.3, d / 2 + 0.05, w * 0.207, 2.14, 0.04);
      for (let j = 0; j < 4; j++)
        box(
          trim,
          i * w * 0.29,
          0.54 + 0.51 * j,
          d / 2 + 0.083,
          w * 0.22,
          0.039,
          0.043,
        );
    }
    for (let i = 0; i < 4; i++)
      cyl(
        traditional ? 0x993532 : cream,
        (i - 1.5) * w * 0.293,
        h / 2,
        d * 0.532,
        0.113,
        h,
        0.12,
      );
    if (traditional) {
      for (let i = 0; i < 6; i++)
        box(
          i === 0 ? gold : 0x324959,
          0,
          h + i * 0.127,
          0,
          w + 0.77 - i * 0.211,
          0.167,
          d + 0.94 - i * 0.244,
          0.055,
        );
      for (const j of both) lantern(j * w * 0.39, h - 0.53, d * 0.65);
    } else {
      box(trim, 0, h, 0, w + 0.24, 0.32, d + 0.24, 0.04);
      for (let i = 0; i < 10; i++)
        box(
          i % 2 ? trim : cream,
          (i - 4.5) * w * 0.1,
          2.58,
          d / 2 + 0.28,
          w * 0.101,
          0.19,
          0.76,
          0.03,
          0,
          0.33,
        );
    }
  }
  function luggage(x, y, z, col) {
    box(col, x, y + 0.35, z, 0.49, 0.68, 0.36, 0.085);
    for (const j of both) {
      box(dark, x + 0.105 * j, y + 0.71, z, 0.027, 0.31, 0.04);
      cyl(dark, x + j * 0.146, y + 0.054, z, 0.053, 0.069, 0.053, 0, pi / 2);
    }
    box(dark, x, y + 0.871, z, 0.24, 0.055, 0.05, 0.019);
    box(cream, x, y + 0.46, z + 0.184, 0.136, 0.086, 0.012);
  }
  function item() {
    if (kind === "portal" || id === "life-home-care-door") {
      root.rotation.y = e.y > world.height * 0.69 ? pi : e.x < 0.8 ? pi / 2 : 0;
      const w = Math.min(2.05, Math.max(1.52, width));
      const storefront =
        world.id === "dongcheng" && match(/^to-(hutong|hotel|shop)$/);
      if (storefront) {
        house(3.54, id === "to-hotel" ? 5 : 3, 1.6, id === "to-hutong");
        root.position.z -= 0.94;
      }
      const facade = storefront ? 0.94 : 0;
      box(0x385264, 0, 1.34, facade - 0.085, w, 2.68, 0.16, 0.043);
      for (const j of both) {
        box(
          0x74b1b8,
          j * w * 0.218,
          1.31,
          facade + 0.028,
          w * 0.413,
          2.46,
          0.065,
          0.031,
        );
        box(
          cream,
          j * w * 0.46,
          1.29,
          facade + 0.098,
          0.132,
          2.67,
          0.193,
          0.03,
        );
        box(gold, j * 0.108, 1.1, facade + 0.12, 0.04, 0.43, 0.071, 0.02);
      }
      box(trim, 0, 2.7, facade, w + 0.21, 0.46, 0.33, 0.063);
      sign(e.label || "EXIT", 0, 2.7, facade + 0.177, w + 0.12, 0.38);
      box(accent, 0, 0.028, facade + 0.37, w, 0.041, 0.74, 0.02);
      return;
    }
    if (match(/market-north/)) {
      box(trim, 0, 1.15, 0, width, 2.3, 0.35);
      box(cream, 0, 1.4, 0.18, width, 1.22, 0.055);
      box(red, 0, 2.35, 0, width, 0.18, 0.95);
      lantern(0, 2, 0.49);
      return;
    }
    if (match(/large-lake|^pond$/)) {
      const r = id === "large-lake" ? 4.1 : 1.85;
      cyl(0x5fbfca, 0, 0.017, 0, r, 0.029);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        cyl(
          0x5b994e,
          Math.cos(a) * r * 0.84,
          0.045,
          Math.sin(a) * r * 0.84,
          0.224,
          0.02,
        );
        ball(
          0xffadc0,
          Math.cos(a) * r * 0.84,
          0.12,
          Math.sin(a) * r * 0.84,
          0.075,
          0.1,
          0.075,
        );
      }
      return;
    }
    if (
      kind === "tree" ||
      match(/planter|garden-pot|home-plant|grass-border/)
    ) {
      if (!match(/tree/) || match(/station|sample/)) plant(0, 0, 0, 1.39);
      else {
        cyl(0x865436, 0, 1.32, 0, 0.139, 2.64, 0.216);
        for (let i = 0; i < 13; i++)
          ball(
            [0x579638, 0x88bc3f, 0x44834b, 0xadca47][i % 4],
            Math.cos(i * 2.4) * 0.68,
            2.86 + 0.76 * Math.cos(i),
            Math.sin(i * 2.4) * 0.66,
            0.844,
            0.92,
            0.85,
          );
      }
      return;
    }
    if (kind === "fence" || match(/rail$|barrier|net$/)) {
      for (const j of both) {
        box(trim, j * width * 0.465, 0.49, 0, 0.085, 0.98, 0.09);
        box(oak, 0, 0.57 + j * 0.28, 0, width, 0.086, 0.087);
      }
      return;
    }
    if (kind === "lamp" || match(/lamp|light-display/)) {
      cyl(dark, 0, 0.068, 0, 0.27, 0.129);
      cyl(oak, 0, 1.14, 0, 0.042, 2.19);
      if (kind === "lamp" && !match(/bistro/)) {
        box(dark, 0, 2.28, 0, 0.11, 0.1, 0.51);
        lantern(0, 1.974, 0.21);
      } else {
        cyl(cream, 0, 2.07, 0, 0.241, 0.48, 0.42);
        cyl(gold, 0, 1.82, 0, 0.416, 0.025);
      }
      return;
    }
    if (match(/^train$|^(station|tube)-car-|^platform$/)) {
      box(white, 0, 1.5, 0, width, 2.87, depth, 0.208);
      box(
        world.id === "london-tube" ? red : trim,
        0,
        0.706,
        depth * 0.5,
        width,
        0.318,
        0.077,
      );
      for (const j of both) {
        box(
          dark,
          j * width * 0.324,
          1.846,
          depth * 0.501,
          width * 0.289,
          1.17,
          0.115,
          0.084,
        );
        box(
          blue,
          j * width * 0.324,
          1.84,
          depth * 0.501 + 0.065,
          width * 0.263,
          1.034,
          0.066,
          0.068,
        );
        box(
          trim,
          j * width * 0.071,
          1.46,
          depth * 0.501,
          width * 0.14,
          2.53,
          0.123,
        );
        box(
          blue,
          j * width * 0.071,
          1.93,
          depth * 0.501 + 0.078,
          width * 0.102,
          0.81,
          0.063,
          0.031,
        );
      }
      return;
    }
    if (match(/carousel|reclaim-belt/)) {
      box(dark, 0, 0.42, 0, width, 0.83, depth, 0.28);
      box(0x71818a, 0, 0.82, 0, width * 0.99, 0.16, depth * 0.97, 0.078);
      for (let i = 0; i < 5; i++)
        luggage((i - 2) * width * 0.18, 0.91, Math.sin(i) * 0.42, signs[i % 4]);
      return;
    }
    if (
      match(
        /tower|pagoda|pavilion|palace-gate|^court$|^court-hall|frontage|hutong-home|restaurant-front|newsstand|weather-shelter/,
      )
    ) {
      house(
        Math.max(width, 2.25),
        3.23,
        Math.max(depth, 1.57),
        !match(/factory|office|cafe/),
      );
      if (match(/tower|pagoda/))
        for (let j = 0; j < 3; j++) {
          const w = width * (0.81 - 0.17 * j),
            y = 4.59 + j * 1.58;
          box(cream, 0, y, 0, w, 1.49, w * 0.71);
          for (let i = 0; i < 4; i++)
            box(
              0x395164,
              0,
              y + 0.76 + i * 0.122,
              0,
              w + 0.9 - i * 0.23,
              0.154,
              w * 0.71 + 0.85 - i * 0.21,
              0.04,
            );
        }
      return;
    }
    if (match(/sofa|banquette|lobby-seats/)) {
      if (id === "lobby-seats") root.rotation.y = pi / 2;
      const sofa = props("Sofa");
      sofa.scale.set(id === "life-home-sofa" ? 1 : 0.79, 0.87, 0.86);
      root.add(sofa);
      box(0xffb866, 0.83, 0.775, 0.07, 0.467, 0.48, 0.26, 0.122, -0.21, -0.17);
      return;
    }
    if (match(/home-table|coffee-table/)) {
      const tea = props("Tea");
      root.add(tea, props("Mug"));
      plant(-0.29, 0.572, -0.12, 0.54);
      return;
    }
    if (match(/-bed$/)) {
      const w = Math.max(2.4, width),
        d = Math.max(3, depth);
      box(oak, 0, 0.42, 0, w, 0.69, d, 0.071);
      box(trim, 0, 0.85, -d * 0.46, w, 1.7, 0.236, 0.106);
      box(white, 0, 0.83, 0, w, 0.34, d, 0.149);
      box(0xf9c991, 0, 0.988, d * 0.137, w + 0.036, 0.3, d * 0.707, 0.132);
      box(0xfbe0a6, 0, 1.107, -d * 0.148, w + 0.04, 0.177, 0.31, 0.081);
      for (const j of both)
        box(
          cream,
          w * j * 0.23,
          1.156,
          -d * 0.31,
          w * 0.417,
          0.31,
          0.77,
          0.154,
          0,
          0.23,
        );
      return;
    }
    if (match(/check-bench|factory-|packing-station|storage-|carton/)) {
      const table = match(/desk|bench|packing/);
      if (table) desk(Math.max(1.55, width), 1);
      else box(gold, 0, 0.068, 0, width, 0.128, depth);
      for (let i = 0; i < (table ? 1 : 4); i++) {
        const x = table ? 0 : ((i % 2) - 0.5) * 0.583,
          y = (table ? 0.96 : 0.14) + 0.255 + Math.floor(i / 2) * 0.51;
        box(0xd69858, x, y, 0, 0.565, 0.498, 0.54, 0.014);
        box(cream, x, y + 0.003, 0, 0.105, 0.504, 0.554);
        box(white, x + 0.154, y, 0.277, 0.187, 0.116, 0.012);
      }
      return;
    }
    if (
      match(/seat-|seats|seating|waiting-area|bench|chair|stool|wait-room/) &&
      id !== "seat-guide"
    ) {
      if (match(/cafe-chair/)) root.rotation.y = pi / 2;
      if (match(/guest-chair|task-chair|room-chair/)) root.rotation.y = pi;
      const w = Math.max(0.85, width);
      for (const j of both)
        for (const k of both)
          cyl(dark, j * w * 0.358, 0.238, k * 0.24, 0.052, 0.48, 0.033);
      box(trim, 0, 0.48, 0, w, 0.14, 0.72, 0.062);
      if (!match(/stool/)) {
        box(oak, 0, 0.91, -0.311, w, 0.84, 0.124, 0.059, 0, -0.099);
        box(mint, 0, 0.974, -0.245, w * 0.94, 0.57, 0.123, 0.051);
      }
      return;
    }
    if (
      match(
        /wardrobe|file-cabinet|shower|bath-screen|toilet|curtains|laundry|window|conditioner/,
      )
    ) {
      if (match(/toilet/)) {
        ball(white, 0, 0.332, 0, 0.38, 0.36, 0.51);
        box(white, 0, 0.71, -0.42, 0.78, 0.8, 0.239, 0.061);
        return;
      }
      if (match(/laundry/)) {
        cyl(oak, 0, 0.37, 0, 0.454, 0.74, 0.376);
        for (let i = 0; i < 7; i++)
          ball(
            signs[i % 4],
            Math.cos(i) * 0.29,
            0.743,
            Math.sin(i) * 0.21,
            0.171,
            0.14,
            0.15,
          );
        return;
      }
      if (match(/conditioner/)) {
        box(white, 0, 3, 0, 1.48, 0.46, 0.36, 0.071);
        box(dark, 0, 2.852, 0.184, 1.36, 0.06, 0.011);
        return;
      }
      const w = Math.max(0.95, width),
        glass = match(/shower|screen|window/);
      box(glass ? cream : oak, 0, 1.38, 0, w, 2.76, 0.708, 0.042);
      for (const j of both) {
        box(
          glass ? blue : cream,
          j * w * 0.245,
          1.41,
          0.359,
          w * 0.467,
          2.53,
          0.122,
          0.036,
        );
        ball(gold, j * 0.099, 1.27, 0.45, 0.056);
      }
      return;
    }
    if (
      match(
        /kitchen|espresso|counter|checkout|desk|workstation|vanity|pickup$|ticket-window/,
      )
    ) {
      const lane = staffedCounterDepth(world.id, id);
      const w = Math.max(width, 1.54),
        d = lane ?? Math.max(0.84, depth);
      if (lane) root.position.z += (depth - lane) / 2;
      box(trim, 0, 0.501, 0, w, 1, d, 0.045);
      box(cream, 0, 1.062, 0, w + 0.095, 0.127, d + 0.058, 0.038);
      for (let i = 0; i < 3; i++) {
        box(
          mint,
          (i - 1) * w * 0.321,
          0.547,
          d * 0.5,
          w * 0.297,
          0.759,
          0.054,
          0.025,
        );
        box(
          gold,
          (i - 1) * w * 0.321,
          0.832,
          d * 0.5 + 0.038,
          0.212,
          0.039,
          0.044,
        );
      }
      if (match(/kitchen|espresso/)) {
        box(oak, 0, 2.16, -d * 0.408, w, 0.092, 0.496);
        for (let i = -2; i <= 2; i++)
          cyl(
            [...signs, cream][i + 2],
            w * i * 0.18,
            2.4,
            -d * 0.404,
            0.118,
            0.38,
          );
        if (match(/kitchen/)) {
          cyl(dark, 0, 1.166, 0.097, 0.43, 0.07);
          cyl(red, 0, 1.39, 0.097, 0.328, 0.382);
          ball(cream, 0, 1.58, 0.097, 0.34, 0.08, 0.34);
          ball(dark, 0, 1.688, 0.097, 0.066);
        } else {
          box(dark, 0, 1.596, -0.095, 0.812, 0.943, 0.53, 0.075);
          box(white, 0, 1.922, 0.18, 0.8, 0.282, 0.167, 0.039);
          mug(0, 1.13, 0.278);
        }
      } else {
        box(dark, 0, 1.342, 0, 0.102, 0.444, 0.114);
        box(0x32455d, 0, 1.655, 0, 0.937, 0.618, 0.096, 0.035);
        box(blue, 0, 1.661, 0.051, 0.878, 0.55, 0.021);
        box(cream, 0, 1.15, 0.252, 0.707, 0.049, 0.26, 0.02);
      }
      plant(-w * 0.394, 1.122, 0, 0.518);
      return;
    }
    if (
      match(
        /fruit|vegetable|dry-goods|aromatics|greens|egg-tray|meat-case|flour|produce\d/,
      )
    ) {
      const w = Math.max(width, 1.01),
        shade = match(/vegetable|green/)
          ? 0x328951
          : match(/fruit/)
            ? red
            : 0xe79a37;
      if (e.y > 12) root.rotation.y = pi;
      box(oak, 0, 0.494, 0, w, 0.954, 0.89, 0.041);
      for (let i = 0; i < 4; i++)
        box(0xf0b578, 0, 0.24 + i * 0.21, 0.45, w - 0.05, 0.143, 0.041);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < Math.floor(w / 0.245); i++) {
          const x = i * 0.245 - w / 2 + 0.157,
            z = (j - 1) * 0.229;
          ball(
            match(/egg/)
              ? cream
              : [shade, shade, 0xecc051, 0x86b346][(i + j) % 4],
            x,
            1.06,
            z,
            0.126,
            0.134,
            0.128,
          );
          ball(0x497640, x, 1.196, z, 0.052, 0.021, 0.064);
        }
      if (w > 2.5) {
        for (const j of both)
          cyl(oak, j * (w / 2 - 0.084), 1.476, -0.27, 0.043, 2.94);
        for (let i = 0; i < 12; i++) {
          const x = ((i - 5.5) * w) / 12,
            c = i % 2 ? cream : shade;
          box(c, x, 2.942, -0.391, w / 12, 0.099, 1.97, 0.031, 0, 0.212);
          box(c, x, 2.683, 0.556, w / 12, 0.32, 0.117, 0.056);
        }
      }
      return;
    }
    if (
      match(/shel|chiller|snack|bottle|supplies|pastry|cabinet|shop$|goods/)
    ) {
      const w = Math.max(width, 1.22),
        h = match(/pastry/) ? 1.42 : 2.39;
      box(trim, 0, h / 2, -0.281, w, h, 0.114, 0.027);
      for (let i = 0; i < 4; i++) {
        const y = 0.139 + i * h * 0.315;
        box(oak, 0, y, 0, w, 0.088, 0.678, 0.016);
        if (i < 3)
          for (let j = 0; j < Math.floor(w / 0.239); j++) {
            const x = j * 0.238 - w / 2 + 0.161;
            if (match(/pastry/))
              ball(0xf1ac53, x, y + 0.136, 0, 0.128, 0.106, 0.156);
            else {
              box(
                signs[(i + j) % 4],
                x,
                y + 0.269,
                0,
                0.191,
                0.45,
                0.327,
                0.021,
              );
              box(cream, x, y + 0.271, 0.17, 0.15, 0.142, 0.013);
            }
          }
      }
      return;
    }
    if (match(/carry-on|trolley|linen-cart|delivery-cart/)) {
      desk(1.03, 0.65, 0.32);
      luggage(0, 0.32, 0, accent);
      return;
    }
    if (
      match(
        /table|tea|tray|flavor|hot-food|place-setting|cups|scale|food|samples|materials/,
      )
    ) {
      const w = Math.max(width, 1.28);
      desk(w, Math.max(0.84, depth));
      mug(w * 0.271, 0.96, 0.147);
      if (match(/scale/)) {
        box(trim, 0, 1.09, 0, 0.62, 0.256, 0.577, 0.037);
        cyl(cream, 0, 1.26, 0, 0.36, 0.11, 0.254);
      } else {
        cyl(white, -0.196, 1.076, 0, 0.31, 0.231, 0.129);
        ball(0xffb834, -0.196, 1.185, 0, 0.269, 0.042, 0.269);
        for (const j of both)
          box(
            oak,
            0.058 + j * 0.032,
            1.326,
            0.042,
            0.021,
            0.712,
            0.021,
            0,
            -0.302,
          );
      }
      return;
    }
    if (match(/clock/)) {
      cyl(dark, 0, 1, 0, 0.054, 2);
      cyl(trim, 0, 2, 0, 0.49, 0.162, 0.49, 0, pi / 2);
      cyl(cream, 0, 2, 0.094, 0.428, 0.029, 0.428, 0, pi / 2);
      box(dark, 0, 2.154, 0.12, 0.042, 0.312, 0.021);
      box(dark, 0.102, 2, 0.12, 0.21, 0.045, 0.021);
      return;
    }
    if (
      match(
        /post-box|machine|kiosk|speaker|gate|water-station|alarm|phone|dispenser/,
      )
    ) {
      box(
        id === "post-box" ? red : trim,
        0,
        0.817,
        0,
        0.766,
        1.634,
        0.631,
        0.074,
      );
      box(dark, 0, 1.213, 0.325, 0.624, 0.493, 0.056, 0.025);
      box(blue, 0, 1.222, 0.36, 0.544, 0.392, 0.036);
      box(cream, 0, 0.768, 0.348, 0.521, 0.096, 0.096);
      return;
    }
    if (match(/boat|pier/)) {
      ball(oak, 0, 0.316, 0, 1.25, 0.34, 0.572);
      ball(cream, 0, 0.566, 0, 1.08, 0.151, 0.478);
      return;
    }
    if (match(/traffic-info|signal-model/)) {
      cyl(dark, 0, 1.16, 0, 0.046, 2.32);
      box(dark, 0, 2.19, 0, 0.462, 1.12, 0.37, 0.082);
      for (let i = 0; i < 3; i++)
        ball(
          [red, gold, 0x4ad499][i],
          0,
          2.52 - 0.331 * i,
          0.195,
          0.137,
          0.137,
          0.061,
        );
      return;
    }
    if (
      match(
        /walkway-guide|crossing-guide|lane-marker|park-trail|escalator-way|stair-sign/,
      )
    ) {
      box(0x287391, 0, 0.027, 0, 0.87, 0.049, 0.82, 0.024);
      box(white, 0, 0.057, 0.012, 0.084, 0.012, 0.56);
      for (const j of both)
        box(
          white,
          j * 0.115,
          0.057,
          -0.15,
          0.336,
          0.012,
          0.072,
          0,
          0,
          0,
          -j * 0.785,
        );
      return;
    }
    if (match(/health-sign|clinic-board|help-point/)) {
      cyl(mint, 0, 0.609, 0, 0.241, 1.218, 0.38);
      ball(cream, 0, 1.568, 0, 0.431, 0.431, 0.16);
      box(red, 0, 1.567, 0.161, 0.459, 0.119, 0.027);
      box(red, 0, 1.567, 0.161, 0.119, 0.459, 0.027);
      return;
    }
    if (match(/bus-stop|taxi-board|direction-board|metro-sign|way-out/)) {
      cyl(trim, 0, 1.211, 0, 0.058, 2.42);
      box(trim, 0, 2.027, 0, 1.13, 0.521, 0.132, 0.055);
      sign(
        match(/bus/)
          ? "BUS"
          : match(/taxi/)
            ? "TAXI"
            : match(/metro/)
              ? "METRO"
              : "EXIT  →",
        0,
        2.026,
        0.073,
        1.07,
        0.44,
      );
      return;
    }
    if (
      match(
        /screen|flight-status|boarding-display|train-board|directory|terminal|network|timetable/,
      )
    ) {
      box(dark, 0, 1.078, 0, 0.144, 2.153, 0.144);
      box(dark, 0, 1.754, 0, 1.49, 1.025, 0.127, 0.045);
      for (let i = 0; i < 4; i++) {
        box(
          i ? cream : gold,
          -0.314,
          2.089 - i * 0.21,
          0.076,
          0.623,
          0.072,
          0.036,
        );
        box(
          i ? mint : gold,
          0.394,
          2.089 - i * 0.21,
          0.076,
          0.372,
          0.073,
          0.033,
        );
      }
      return;
    }
    if (
      match(/menu|notice|meeting-board|map-board|gallery-board|produce-sign/)
    ) {
      const w = match(/meeting-board/) ? 2.65 : 1.156;
      for (const j of both)
        box(
          oak,
          j * w * 0.385,
          0.894,
          0,
          0.081,
          1.79,
          0.092,
          0.024,
          -j * 0.069,
        );
      box(oak, 0, 1.195, 0, w, 1.238, 0.133, 0.044);
      box(0x2a544f, 0, 1.194, 0.067, w - 0.119, 1.12, 0.043);
      sign(e.label || "Menu", 0, 1.521, 0.096, w - 0.167, 0.291, "#2a544f");
      for (let i = 0; i < 4; i++) {
        box(
          cream,
          -w * 0.11,
          1.297 - i * 0.155,
          0.098,
          w * 0.454,
          0.032,
          0.016,
        );
        box(gold, w * 0.264, 1.297 - i * 0.155, 0.098, 0.134, 0.032, 0.016);
      }
      return;
    }
    if (
      match(
        /document|form|card$|picture|schedule|calendar|ticket|guest-services|service|sample|guide|labels|price|contact|assistance|book|plan$|flavor|plaque|art-|pattern/,
      )
    ) {
      desk(1, 0.65, 0.755);
      for (let i = 0; i < 3; i++)
        box(
          signs[i],
          -0.19,
          0.793 + i * 0.072,
          0.095,
          0.445,
          0.063,
          0.38,
          0.019,
          0,
          0,
          (i - 1) * 0.17,
        );
      box(dark, 0.19, 1.06, -0.039, 0.494, 0.64, 0.084, 0.031, 0, -0.25);
      box(cream, 0.19, 1.076, 0.003, 0.443, 0.57, 0.027, 0.013, 0, -0.25);
      for (let i = 0; i < 4; i++)
        box(
          i ? trim : red,
          0.19,
          1.259 - i * 0.097,
          -0.018 + i * 0.025,
          0.314,
          0.029,
          0.022,
        );
      return;
    }
    // Information displays use their actual lesson title and a legible face.
    const w = Math.max(1.13, Math.min(width, 2.8)),
      h = match(
        /guide|card|form|holder|example|sample|tray|labels|notice|plate/,
      )
        ? 1.06
        : 1.61;
    cyl(dark, 0, 0.046, 0, 0.31, 0.092);
    cyl(oak, 0, h * 0.49, 0, 0.058, h * 0.94);
    box(trim, 0, h, 0, w, 0.724, 0.101, 0.048);
    box(accent, 0, h + 0.266, 0.067, w * 0.899, 0.056, 0.044);
    sign(e.label || places[world.id][0], 0, h - 0.032, 0.061, w * 0.93, 0.367);
  }
  item();
  g.finish();
  if (!match(/lake|pond|conditioner/))
    K.shadow(
      root,
      0,
      0,
      Math.max(1.35, width * 1.55),
      Math.max(1.07, depth * 1.69),
    );
  return root;
}
