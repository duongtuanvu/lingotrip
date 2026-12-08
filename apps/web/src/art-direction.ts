import type Phaser from "phaser";
import { worldLook } from "./world-art.ts";
import {
  project,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

type Palette = {
  top: string;
  grass: string;
  shade: string;
  edge: string;
  road: string;
  grout: string;
  flower: string;
};
const palettes: Record<string, Palette> = {
  hutong: {
    top: "#c9bc8c",
    grass: "#a2ab70",
    shade: "#6d854e",
    edge: "#576852",
    road: "#bbaa8c",
    grout: "#8d826e",
    flower: "#eabd8e",
  },
  park: {
    top: "#d8e3a2",
    grass: "#a7c07a",
    shade: "#638d58",
    edge: "#497358",
    road: "#e0c5a0",
    grout: "#ad9872",
    flower: "#fef0bd",
  },
  palace: {
    top: "#e1d1a0",
    grass: "#abaf75",
    shade: "#7d9258",
    edge: "#657456",
    road: "#dec4a2",
    grout: "#a49075",
    flower: "#efac87",
  },
};
const urban: Palette = {
  top: "#cbdad2",
  grass: "#a4c0aa",
  shade: "#769989",
  edge: "#5a7680",
  road: "#d7dedc",
  grout: "#9baeb0",
  flower: "#f1d58c",
};
const concourse: Palette = {
  top: "#dce7e9",
  grass: "#aebfc6",
  shade: "#8da6af",
  edge: "#536f80",
  road: "#dce5e9",
  grout: "#9eafb8",
  flower: "#ffe08b",
};
const indoors = new Set(["airport", "metro", "shop", "hotel", "food"]);
export const modernTheme = (theme?: string) =>
  !!theme &&
  (indoors.has(theme) || ["street", "market", "hutong"].includes(theme));
const fallback = palettes.park;
const originX = 870,
  originY = 68;
const at = (x: number, y: number): Point => {
  const p = project({ x, y });
  return { x: p.x + originX, y: p.y + originY };
};
function seed(n: number) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function trace(c: CanvasRenderingContext2D, points: Point[]) {
  c.beginPath();
  for (const [i, p] of points.entries())
    if (i) c.lineTo(p.x, p.y);
    else c.moveTo(p.x, p.y);
  c.closePath();
}
const cloudPalette: Record<string, string[]> = {
  hutong: ["#79a4ad", "#dbe4c8", "#739582", "#a7b787"],
  park: ["#77aec7", "#e4ebc9", "#689c89", "#abc589"],
  palace: ["#819dab", "#f0dbb1", "#718977", "#adac79"],
};

export function paintVista(scene: Phaser.Scene, world: World) {
  const theme = world.theme || "park",
    key = "vista:" + theme;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, 900, 520);
    if (!tex) return;
    const c = tex.getContext(),
      colors = modernTheme(theme)
        ? ["#80bae0", "#e6f3f2", "#a5c3c1", "#95b4ae"]
        : (cloudPalette[theme] ?? cloudPalette.park),
      rng = seed(441);
    const sky = c.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, colors[0]);
    sky.addColorStop(0.47, colors[1]);
    sky.addColorStop(1, colors[3]);
    c.fillStyle = sky;
    c.fillRect(0, 0, 900, 520);
    const sun = c.createRadialGradient(212, 103, 4, 212, 103, 200);
    sun.addColorStop(0, "#fff5cbdc");
    sun.addColorStop(0.24, "#fff0b974");
    sun.addColorStop(1, "#fbe8af00");
    c.fillStyle = sun;
    c.fillRect(0, 0, 900, 450);
    for (let l = 0; l < 4; l++) {
      c.beginPath();
      c.moveTo(0, 520);
      c.lineTo(0, 206 + l * 24);
      for (let x = 0; x <= 900; x += 18) {
        const y =
          205 +
          l * 23 +
          Math.sin(x * (0.009 + l * 0.0012) + l * 3) * 28 +
          Math.sin(x * 0.018 + l * 8) * 10;
        c.lineTo(x, y);
      }
      c.lineTo(900, 520);
      c.closePath();
      c.fillStyle =
        l === 0
          ? "#99b6a8"
          : l === 1
            ? "#85a89a"
            : l === 2
              ? colors[2]
              : colors[3];
      c.fill();
    }
    for (let i = 0; i < 68; i++) {
      const x = rng() * 900,
        y = 270 + rng() * 247,
        w = 12 + rng() * 57;
      c.fillStyle = i % 2 ? "#e8e7aa2e" : "#4a785824";
      c.beginPath();
      c.ellipse(x, y, w, 2 + rng() * 6, -0.18, 0, Math.PI * 2);
      c.fill();
    }
    if (modernTheme(theme)) {
      // The city sits behind the playable block. Air perspective keeps silhouettes from competing with NPCs.
      for (let layer = 0; layer < 2; layer++) {
        let x = -16;
        while (x < 920) {
          const w = 24 + rng() * 53;
          const base = 343 + layer * 29;
          const h = 54 + rng() * (layer ? 114 : 152);
          const y = base - h;
          const side = Math.min(12, w * 0.23);
          c.fillStyle = layer ? "#83a9bb" : "#a7c6d3";
          c.fillRect(x, y, w, h);
          c.fillStyle = layer ? "#6d97ab" : "#9bbccc";
          c.fillRect(x + w - side, y, side, h);
          c.fillStyle = "#e2f2f1aa";
          c.fillRect(x, y, w - side, 2);
          if (rng() > 0.55) c.fillRect(x + w * 0.32, y - 12, w * 0.29, 12);
          for (let yy = y + 11; yy < base - 8; yy += 10)
            for (let xx = x + 5; xx < x + w - side - 4; xx += 7) {
              c.fillStyle = rng() > 0.81 ? "#f5e7ba99" : "#deeff1a0";
              c.fillRect(xx, yy, 3.5, 4.8);
            }
          x += w + 9 + rng() * 17;
        }
      }
      const haze = c.createLinearGradient(0, 284, 0, 446);
      haze.addColorStop(0, "#cadfda00");
      haze.addColorStop(1, "#bdccc5");
      c.fillStyle = haze;
      c.fillRect(0, 284, 900, 236);
    }
    tex.refresh();
  }
  const bg = scene.add
    .image(0, 0, key)
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(-120);
  const fit = () => {
    const z = scene.cameras.main.zoom;
    const w = scene.scale.width / z,
      h = scene.scale.height / z;
    bg.setDisplaySize(w, h).setPosition(
      (scene.scale.width - w) / 2,
      (scene.scale.height - h) / 2,
    );
  };
  scene.events.on("postupdate", fit);
  scene.events.once("shutdown", () => scene.events.off("postupdate", fit));
  fit();
}

// The street runs along a block edge. The pedestrian crossing is aligned
// to the existing path in the Tiled map; traffic decoration changes no routes.
function paintCityStreet(c: CanvasRenderingContext2D, w: World) {
  const avenue = w.theme === "street";
  const y = w.height - (avenue ? 3.65 : 2.55);
  const far = w.height - 0.38;
  const cross = avenue ? 7.45 : w.theme === "hutong" ? 5.85 : 6.75;
  const rect = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    fill: string | CanvasGradient,
  ) => {
    trace(c, [at(x1, y1), at(x2, y1), at(x2, y2), at(x1, y2)]);
    c.fillStyle = fill;
    c.fill();
  };
  const curb = c.createLinearGradient(0, at(0, y).y, 0, at(w.width, far).y);
  curb.addColorStop(0, "#52667d");
  curb.addColorStop(1, "#2e3e54");
  rect(0, y - 0.28, w.width, far + 0.22, "#d7e4e8");
  rect(0, y + 0.05, w.width, far, curb);
  const noise = seed(977);
  for (let i = 0; i < 430; i++) {
    const p = at(noise() * w.width, y + 0.1 + noise() * (far - y - 0.13));
    c.fillStyle = i % 2 ? "#b6cce41b" : "#16243929";
    c.fillRect(p.x, p.y, 1.3 + noise() * 1.8, 1);
  }
  if (avenue) {
    rect(0, far - 0.67, w.width, far - 0.09, "#426ca4");
    rect(0, far - 0.7, w.width, far - 0.65, "#acdbfd");
    rect(0, far - 0.12, w.width, far - 0.085, "#bbdcfe");
  }
  const line = (y + far - (avenue ? 0.68 : 0)) / 2;
  for (let x = 0.25; x < w.width; x += 1.45) {
    if (x + 0.75 > cross - 0.3 && x < cross + 1.85) continue;
    rect(x, line - 0.026, Math.min(w.width, x + 0.72), line + 0.035, "#f3dc8c");
  }
  for (let yy = y + 0.18; yy < far - 0.18; yy += 0.3)
    rect(cross, yy, cross + 1.48, Math.min(far - 0.1, yy + 0.145), "#eff8ff");
  for (const x of [cross - 0.3, cross + 1.6])
    rect(x, y - 0.22, x + 0.18, y + 0.06, "#f3cd69");
}

export function paintGround(scene: Phaser.Scene, world: World) {
  const key = "diorama:" + world.id;
  // Bounded texture size; the current Beijing scenes are all < 17x15.
  // Larger authored maps use the legacy tiled renderer.
  if (world.width > 25 || world.height > 25) return false;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(
      key,
      Math.ceil(originX + world.width * 32 + 84),
      Math.ceil(originY + (world.width + world.height) * 16 + 78),
    );
    if (!tex) return false;
    const c = tex.getContext(),
      modern = modernTheme(world.theme),
      interior = indoors.has(world.theme || ""),
      neutral = modern
        ? interior
          ? concourse
          : urban
        : (palettes[world.theme || ""] ?? fallback),
      art = worldLook(world.id),
      pal = art
        ? {
            ...neutral,
            top: art.base,
            grass: art.green,
            edge: art.edge,
            shade: art.edge,
            road: art.base,
            grout: art.edge + "8c",
          }
        : neutral,
      rand = seed(world.id.split("").reduce((v, k) => v + k.charCodeAt(0), 0));
    const face = [
      at(0, 0),
      at(world.width, 0),
      at(world.width, world.height),
      at(0, world.height),
    ];
    const bottom = (v: Point) => ({ x: v.x, y: v.y + 26 });
    for (const [j, i] of [
      [3, 2],
      [2, 1],
    ]) {
      const a = face[j],
        b = face[i];
      const g = c.createLinearGradient(a.x, a.y, b.x, b.y + 28);
      g.addColorStop(0, pal.shade);
      g.addColorStop(1, pal.edge);
      trace(c, [a, b, bottom(b), bottom(a)]);
      c.fillStyle = g;
      c.fill();
      c.save();
      c.clip();
      for (let k = 0; k < 200; k++) {
        const f = rand();
        c.fillStyle = k % 2 ? "#dfd4aa4a" : "#304e4155";
        c.fillRect(
          a.x + (b.x - a.x) * f,
          a.y + (b.y - a.y) * f + 4 + rand() * 23,
          2 + rand() * 11,
          1 + rand() * 2,
        );
      }
      c.restore();
    }
    trace(c, face);
    c.save();
    c.clip();
    const grad = c.createLinearGradient(
      originX - 240,
      50,
      originX + 240,
      originY + world.height * 29,
    );
    grad.addColorStop(0, pal.top);
    grad.addColorStop(0.48, pal.grass);
    grad.addColorStop(1, pal.shade);
    c.fillStyle = grad;
    c.fillRect(0, 0, tex.width, tex.height);
    // Slightly irregular staggered paving keeps traversable paths readable without a tile grid.
    for (let y = 0; y < world.height; y++)
      for (let x = 0; x < world.width; x++) {
        const tile = world.tiles[y * world.width + x],
          paved = tile === 2 || interior;
        if (paved) {
          trace(c, [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]);
          c.fillStyle = pal.grout;
          c.fill();
          for (let row = 0; row < 3; row++)
            for (let col = 0; col < 2; col++) {
              const a = x + col * 0.5 + 0.014,
                b = y + row / 3 + 0.015;
              trace(c, [
                at(a, b),
                at(a + 0.473, b),
                at(a + 0.473, b + 0.304),
                at(a, b + 0.304),
              ]);
              c.fillStyle =
                modern && interior && tile !== 2
                  ? (art?.base ?? "#bacbd1")
                  : pal.road;
              c.fill();
              c.fillStyle = modern
                ? rand() > 0.48
                  ? "#fffafa34"
                  : "#46627718"
                : rand() > 0.54
                  ? "#fff5d630"
                  : "#715c4b22";
              c.fill();
              const e = at(a + 0.04, b + 0.023),
                f = at(a + 0.43, b + 0.023);
              c.beginPath();
              c.moveTo(e.x, e.y);
              c.lineTo(f.x, f.y);
              c.strokeStyle = "#fff0ca48";
              c.lineWidth = 0.7;
              c.stroke();
            }
        }
        // Mark the approach to the train and terminal with a yellow tactile line.
        if (
          modern &&
          (world.theme === "metro" || world.theme === "airport") &&
          y === 4 &&
          x > 2 &&
          x < world.width - 2
        ) {
          trace(c, [
            at(x, y + 0.05),
            at(x + 0.985, y + 0.05),
            at(x + 0.985, y + 0.25),
            at(x, y + 0.25),
          ]);
          c.fillStyle = "#f1c358";
          c.fill();
          for (let j = 1; j <= 7; j++) {
            const p = at(x + j / 8, y + 0.15);
            c.fillStyle = "#b18438";
            c.fillRect(p.x, p.y, 1.5, 1);
          }
        }
        for (let n = 0; n < (paved ? (modern ? 3 : 7) : art ? 22 : 45); n++) {
          const p = at(x + rand(), y + rand()),
            r = rand();
          c.fillStyle =
            r > 0.6 ? "#ede9b638" : r > 0.22 ? "#526c3934" : "#f9efd06a";
          c.beginPath();
          c.ellipse(
            p.x,
            p.y,
            0.45 + rand() * (paved ? 1.4 : 2.6),
            0.35 + rand() * 1.1,
            0.2,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        if (!paved && rand() > 0.54) {
          const p = at(x + rand() * 0.8, y + rand() * 0.8);
          for (let j = 0; j < 4; j++) {
            c.strokeStyle = j % 2 ? "#d2d48a9e" : "#4d794c99";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(p.x + j * 2, p.y);
            c.quadraticCurveTo(
              p.x + j * 2,
              p.y - 4,
              p.x + j * 3 - 3,
              p.y - 5 - rand() * 4,
            );
            c.stroke();
          }
          if (rand() > 0.47) {
            c.fillStyle = pal.flower;
            c.beginPath();
            c.arc(p.x + 3, p.y - 4, 1.6, 0, Math.PI * 2);
            c.arc(p.x + 7, p.y - 9, 1.4, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
    if (modern && !interior) paintCityStreet(c, world);
    c.restore();
    tex.refresh();
  }
  scene.add.image(-originX, -originY, key).setOrigin(0).setDepth(-96);
  scene.events.once("shutdown", () => scene.textures.remove(key));
  return true;
}

export function paintedShadow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  depth: number,
) {
  const key = "soft-contact-shadow";
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, 96, 64);
    if (!tex) return;
    const c = tex.getContext(),
      g = c.createRadialGradient(48, 32, 2, 48, 32, 30);
    g.addColorStop(0, "#21332bb0");
    g.addColorStop(0.45, "#23352a77");
    g.addColorStop(1, "#253b2900");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 64);
    tex.refresh();
  }
  return scene.add.image(x, y, key).setDisplaySize(w, h).setDepth(depth);
}
