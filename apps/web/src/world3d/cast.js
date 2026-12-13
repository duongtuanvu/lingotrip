import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { rig, dress } from "../avatar/tailor.js";
import { shade } from "../avatar/material.js";

const catalog = new Map();
export function models(key) {
  if (!catalog.has(key))
    catalog.set(
      key,
      (async () => {
        const r = await fetch("/art/career/" + key + ".bin");
        if (!r.ok || !r.body) throw Error("Model unavailable: " + key);
        const bytes = await new Response(
          r.body.pipeThrough(new DecompressionStream("gzip")),
        ).arrayBuffer();
        const { scene } = await new GLTFLoader().parseAsync(bytes, "");
        return Object.fromEntries(scene.children.map((o) => [o.name, o]));
      })().catch((err) => {
        catalog.delete(key);
        throw err;
      }),
    );
  return catalog.get(key);
}

export function copy(source, name) {
  const o = source[name].clone();
  if (/^(Hair|Head|Arm[LR]|Jacket|Shirt)/.test(name))
    o.geometry = o.geometry.clone();
  shade(o);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function person(source, style, hero = false) {
  const root = new T.Group(),
    body = new T.Group(),
    p = {};
  for (const key in source)
    if (!["Sofa", "Tea", "Mug"].includes(key)) p[key] = copy(source, key);
  rig(p, body);
  root.add(body);
  body.scale.setScalar(hero ? 0.91 : 0.86);
  dress(p, style.role, style.female, style.hair, style.outfit === "office");
  function pose(angle, phase, walk, seat, jump, eat, gesture) {
    root.rotation.y = angle;
    p.Pack.visible = style.role === "student" && !seat;
    const swing = walk ? Math.sin(phase) * 0.52 : 0;
    body.position.y = seat ? -0.247 : jump + Math.abs(swing) * 0.073;
    p.Apron.rotation.x = seat ? -0.52 : 0;
    for (const side of ["L", "R"]) {
      const d = side === "L" ? 1 : -1;
      p["Leg" + side].rotation.set(
        seat ? -1.39 : jump ? -0.48 : d * swing,
        -d * 0.07,
        -d * 0.03,
      );
      p["Shin" + side].rotation.x = seat
        ? 1.39
        : jump
          ? 0.82
          : walk
            ? Math.max(0, -d * Math.cos(phase) * 0.61)
            : 0;
      p["Arm" + side].rotation.set(
        seat ? -0.27 : 0.105 - d * swing * 0.87,
        0,
        jump ? -d * 0.89 : 0,
      );
      p["Fore" + side].rotation.set(seat ? -0.81 : walk ? -0.55 : -0.32, 0, 0);
    }
    if (gesture !== undefined && !seat) {
      p.ArmR.rotation.set(-0.35, 0, 1.61);
      p.ForeR.rotation.set(-0.24, 0, 0.75 + 0.26 * Math.sin(gesture * 0.018));
    }
    if (eat) {
      p.ArmR.rotation.set(-0.81, -0.29, 0);
      p.ForeR.rotation.set(-1.68, 0, -0.37);
    }
  }
  pose(0, 0, false, false, 0, false);
  return { root, pose };
}

export function uniform(id, map) {
  const hash = [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const role =
    {
      market: "retail",
      convenience: "retail",
      restaurant: "restaurant",
      hotel: "hospitality",
      "factory-quality-lab": "factory",
      "beijing-life-office": "office",
      "beijing-life-bistro": "restaurant",
      "beijing-life-cafe": "restaurant",
      "london-cafe": "restaurant",
      dongzhimen: "office",
      "london-tube": "office",
      "pek-arrivals": "hospitality",
    }[map] || "student";
  return {
    role,
    female:
      ["mei", "ellie", "lan", "marta"].includes(id) ||
      (!["wang", "he", "zhang", "sun", "gao"].includes(id) && hash % 2 === 0),
    hair: hash % 3 ? "loose" : "cropped",
    outfit: hash % 3 ? "casual" : "office",
  };
}
