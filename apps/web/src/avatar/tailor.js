import { Color, Group } from "three";

// Palette, second cut, shirt and the actual 3D pieces worn with that uniform.
export const uniforms = {
  student: ["Sinh viên", 0xfff0db, 0x538294, 0xffac28, "Pack"],
  logistics: [
    "Nhân viên logistics",
    0xfc882e,
    0xffbd33,
    0x254269,
    "Safety Badge",
  ],
  hospitality: ["Nhân viên dịch vụ", 0x7a2845, 0x392e51, 0xfff9ec, "Bow Badge"],
  retail: [
    "Nhân viên cửa hàng tiện lợi",
    0x16a48c,
    0x207991,
    0xffdc6a,
    "Pocket Badge",
  ],
  restaurant: ["Nhân viên nhà hàng", 0xffedd1, 0xb3cfd6, 0xfff6dc, "Apron Bow"],
  office: ["Nhân viên văn phòng", 0x314464, 0x494256, 0xe9f7ff, "Tie Pass"],
  factory: ["Nhân viên nhà máy", 0x255d99, 0x216878, 0xabc9d5, "Pocket Helmet"],
};
const extras = [
  ...new Set(Object.values(uniforms).flatMap((u) => u[4].split(" "))),
];
const originals = new WeakMap();
function tint(mesh, hex) {
  const color = mesh.geometry.attributes.color;
  if (!originals.has(color)) originals.set(color, color.array.slice());
  color.array.set(originals.get(color));
  const dye = new Color(hex);
  for (let i = 0; i < color.count; i++)
    color.setXYZ(
      i,
      color.getX(i) * dye.r,
      color.getY(i) * dye.g,
      color.getZ(i) * dye.b,
    );
  color.needsUpdate = true;
}
// Chibi proportions: a short, rounder trunk under a large head. The model keeps
// its own scale, so uniforms and wardrobe pieces still line up.
export const chibi = { trunk: [0.99, 0.585, 0.96], neck: 1.75, head: 1.46 };
/** Hip height after the trunk is shortened, for seats and falling poses. */
export const chibiHip = 0.96 * chibi.trunk[1];

// Fuller cheeks and a shorter chin. Hair, glasses and eyes sit above this area.
const puffed = new WeakSet();
function puff(mesh) {
  const at = mesh.geometry.attributes.position;
  if (puffed.has(at)) return;
  puffed.add(at);
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    const t = Math.min(1, Math.max(0, (0.2 - y) / 0.19));
    const soft = t * t * (3 - 2 * t);
    at.setXYZ(
      i,
      at.getX(i) * (1 + 0.3 * soft),
      y + 0.034 * soft,
      at.getZ(i) * (1 + 0.05 * soft),
    );
  }
  at.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}
export function rig(parts, body) {
  const trunk = new Group();
  body.add(trunk);
  for (const name of ["Torso", "Pack", "ArmL", "ArmR", "LegL", "LegR"])
    trunk.add(parts[name]);
  body.add(parts.Head);
  puff(parts.Head);
  for (const name of [
    "Eyes",
    "Frames",
    "Hair",
    "Fringe",
    "Bob",
    "Pony",
    "Helmet",
  ])
    parts.Head.attach(parts[name]);
  for (const name of [
    "JacketTorso",
    "ShirtTorso",
    ...extras.filter((s) => s !== "Pack" && s !== "Helmet"),
  ])
    parts.Torso.attach(parts[name]);
  for (const side of ["L", "R"]) {
    parts["Arm" + side].attach(parts["Fore" + side]);
    parts["Fore" + side].attach(parts["JacketFore" + side]);
    parts["Leg" + side].attach(parts["Shin" + side]);
  }
  // Scale last: attach() above keeps each piece where the model placed it.
  trunk.scale.set(...chibi.trunk);
  parts.Eyes.scale.set(1.2, 1.42, 1);
  parts.Head.position.y = (chibi.neck - 0.045) * chibi.trunk[1];
}
export function dress(p, role, female, hair, formal = false) {
  const [, primary, secondary, shirt, items] = uniforms[role];
  const jacket = formal ? secondary : primary;
  for (const key of extras) p[key].visible = items.split(" ").includes(key);
  for (const key of [
    "JacketTorso",
    "ArmL",
    "ArmR",
    "JacketForeL",
    "JacketForeR",
  ])
    tint(p[key], jacket);
  tint(p.ShirtTorso, shirt);
  p.Head.scale
    .set(female ? 1.19 : 1.235, 1.225, 1.215)
    .multiplyScalar(chibi.head);
  p.Frames.visible = !female;
  p.Fringe.visible = female && !p.Helmet.visible;
  p.Bob.visible = female && hair === "loose";
  p.Pony.visible = female && hair !== "loose";
  // Shorter crown under a hard hat. Keep the nape in place.
  const trim = p.Helmet.visible
    ? 0.85
    : female
      ? 0.79
      : hair === "cropped"
        ? 0.82
        : 1;
  p.Hair.scale.set(
    p.Helmet.visible ? 0.91 : female ? 0.96 : 1,
    trim,
    p.Helmet.visible ? 0.77 : female ? 0.86 : hair === "cropped" ? 0.91 : 1,
  );
  p.Hair.position.y = 0.075 * (1 - trim);
  p.Hair.position.z = p.Helmet.visible ? -0.024 : female ? -0.022 : 0;
  p.Hair.visible = true;
  p.Helmet.scale.set(1.075, 1.035, 1.065);
  tint(p.Hair, female ? 0xffcdb0 : 0xffffff);
  tint(p.Head, female ? 0xffedee : 0xffffff);
  p.Torso.scale.x = female ? 0.93 : 1;
  p.Pack.scale.x = p.Torso.scale.x;
  for (const side of ["L", "R"]) {
    const arm = p["Arm" + side];
    arm.position.x = (side === "L" ? -1 : 1) * (female ? 0.221 : 0.238);
    arm.scale.x = female ? 0.93 : 1;
  }
}
