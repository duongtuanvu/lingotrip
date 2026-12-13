import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function texture(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function plane(root, map, x, y, z, w, h, flat = false, lit = false) {
  const mat = lit
    ? new T.MeshStandardMaterial({ map })
    : new T.MeshBasicMaterial({ map, toneMapped: false });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  o.position.set(x, y, z);
  if (flat) o.rotation.x = -Math.PI / 2;
  o.receiveShadow = lit;
  root.add(o);
  return o;
}
export function kit() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
  });
  const cache = new Map();
  const shade = texture(128, 128, (c) => {
    const q = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, "#381630cf");
    q.addColorStop(0.52, "#53354480");
    q.addColorStop(1, "#532a4400");
    c.fillStyle = q;
    c.fillRect(0, 0, 128, 128);
  });
  function shadow(root, x, z, w, d, opacity = 0.45, y = 0.018) {
    const o = plane(root, shade, x, y, z, w, d, true);
    Object.assign(o.material, {
      transparent: true,
      opacity,
      depthWrite: false,
    });
    return o;
  }
  function group(parent, x = 0, z = 0, angle = 0) {
    const root = new T.Group();
    parent.add(root);
    root.position.set(x, 0, z);
    root.rotation.y = angle;
    const pieces = [];
    function put(key, make, col, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
      if (!cache.has(key)) cache.set(key, make());
      let g = cache.get(key).clone();
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute("uv");
      g.scale(w, h, d);
      if (rz) g.rotateZ(rz);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      const n = g.attributes.position.count,
        a = new Float32Array(3 * n),
        c = new T.Color(col);
      for (let i = 0; i < n; i++) {
        const ao =
          0.74 +
          0.26 * Math.min(1, Math.max(0, g.attributes.position.getY(i)) * 1.15);
        a[i * 3] = c.r * ao;
        a[i * 3 + 1] = c.g * ao;
        a[i * 3 + 2] = c.b * (ao * 0.8 + 0.2);
      }
      g.setAttribute("color", new T.BufferAttribute(a, 3));
      pieces.push(g);
    }
    function box(c, x, y, z, w, h, d, r = 0, ...angles) {
      if (r)
        put(
          [w, h, d, r].join(","),
          () => new RoundedBoxGeometry(w, h, d, r > 0.09 ? 2 : 1, r),
          c,
          x,
          y,
          z,
          1,
          1,
          1,
          ...angles,
        );
      else
        put("box", () => new T.BoxGeometry(), c, x, y, z, w, h, d, ...angles);
    }
    function ball(c, x, y, z, w, h = w, d = w, ...a) {
      put(
        "ball",
        () => new T.SphereGeometry(1, 12, 9),
        c,
        x,
        y,
        z,
        w,
        h,
        d,
        ...a,
      );
    }
    function cyl(c, x, y, z, r, h, b = r, ...a) {
      put(
        "c" + r + "/" + b,
        () => new T.CylinderGeometry(r, b, 1, 20),
        c,
        x,
        y,
        z,
        1,
        h,
        1,
        ...a,
      );
    }
    function finish(cast = true) {
      if (pieces.length) {
        const mesh = new T.Mesh(mergeGeometries(pieces), mat);
        mesh.receiveShadow = true;
        mesh.castShadow = cast;
        root.add(mesh);
        pieces.length = 0;
      }
      return root;
    }
    function plant(x, y, z, s = 1) {
      cyl(0xffdfbd, x, y + 0.18 * s, z, 0.235 * s, 0.36 * s, 0.156 * s);
      cyl(0x785043, x, y + 0.365 * s, z, 0.206 * s, 0.015 * s);
      for (let i = 0; i < 9; i++) {
        const a = 2.4 * i;
        ball(
          [0x2d7968, 0x8ab74b, 0x459969][i % 3],
          x + 0.14 * s * Math.cos(a),
          y + s * (0.59 + 0.073 * (i % 3)),
          z + 0.14 * s * Math.sin(a),
          0.086 * s,
          0.345 * s,
          0.069 * s,
          -0.63 * Math.cos(a),
          0.64 * Math.sin(a),
        );
      }
    }
    function sign(text, x, y, z, w, h, bg = "#24445d", ink = "#fff5d4") {
      const map = texture(512, 128, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.fillStyle = ink;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "bold 60px sans-serif";
        c.fillText(text, W / 2, H / 2 + 3, W - 38);
      });
      plane(root, map, x, y, z, w, h);
    }
    return { root, box, ball, cyl, plant, sign, finish };
  }
  return { group, shadow };
}
