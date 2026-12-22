// Small CPU rasterizer for WebViews that expose Canvas2D but no WebGL2.
// It projects the same Three meshes and camera, with a z buffer, interpolated lighting
// and perspective-correct sampling of the floor, window and contact decals.
import { Matrix4, Matrix3, Frustum } from "three";
const clamp = (x) => Math.min(255, Math.max(0, x));
const textures = new WeakMap(),
  cache = new WeakMap();
function source(map) {
  if (!map) return null;
  if (!textures.has(map)) {
    const { width: w, height: h } = map.image;
    textures.set(map, {
      w,
      h,
      bytes: map.image.getContext("2d").getImageData(0, 0, w, h).data,
    });
  }
  return textures.get(map);
}
function vertices(g) {
  if (!cache.has(g)) {
    const p = g.attributes.position,
      co = g.attributes.color,
      n = g.attributes.normal;
    const data = new Float32Array(p.count * 6);
    for (let i = 0; i < p.count; i++) {
      data[i * 6] = n.getX(i);
      data[i * 6 + 1] = n.getY(i);
      data[i * 6 + 2] = n.getZ(i);
      data[i * 6 + 3] = co ? Math.pow(co.getX(i), 0.4545) * 255 : 255;
      data[i * 6 + 4] = co ? Math.pow(co.getY(i), 0.4545) * 255 : 255;
      data[i * 6 + 5] = co ? Math.pow(co.getZ(i), 0.4545) * 255 : 255;
    }
    cache.set(g, { data, ver: co?.version });
  }
  if (cache.get(g).ver !== g.attributes.color?.version) {
    cache.delete(g);
    return vertices(g);
  }
  return cache.get(g).data;
}
export class Soft {
  constructor(canvas) {
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.shadowMap = {};
  }
  setPixelRatio() {}
  setSize(w, h, world = false) {
    this.world = world;
    this.viewport = [w, h];
    this.allocate(false);
  }
  get needsRefine() {
    return this.moving && performance.now() - this.changed >= 160;
  }
  allocate(moving) {
    const [w, h] = this.viewport;
    this.moving = moving;
    this.key = null;
    let r = Math.min(
      this.world ? (moving ? 0.77 : 2) : moving ? 1.12 : 2.1,
      Math.sqrt((moving ? 405000 : 2980000) / w / h),
    );
    this.w = this.ctx.canvas.width = Math.round(w * r);
    this.h = this.ctx.canvas.height = Math.round(h * r);
    this.im = this.ctx.createImageData(this.w, this.h);
    this.rgb = new Uint32Array(this.im.data.buffer);
    this.z = new Float32Array(this.w * this.h);
    this.layer = moving
      ? null
      : {
          color: new Uint32Array(this.rgb.length),
          depth: new Float32Array(this.z.length),
        };
  }
  render(scene, cam) {
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    const pv = new Matrix4().multiplyMatrices(
      cam.projectionMatrix,
      cam.matrixWorldInverse,
    );
    const fr = new Frustum().setFromProjectionMatrix(pv);
    // Static depth and colour are reused while only the avatar is animated.
    // Compare projection too: a zoom or resize must invalidate the whole layer.
    const stamp = pv.elements.map((e) => Math.round(e * 2000)).join(",");
    const now = performance.now();
    if (this.last && stamp !== this.last) this.changed = now;
    this.last = stamp;
    const moving = now - this.changed < 160;
    if (moving !== this.moving) this.allocate(moving);
    const { w, h, z, rgb, layer } = this;
    const filtered = this.world && !moving;
    const lamp = scene.children.find((o) => o.isPointLight),
      glow = lamp?.intensity > 0;
    const key = stamp + ":" + glow;
    const reuse = layer && this.key === key;
    if (reuse) {
      z.set(layer.depth);
      rgb.set(layer.color);
    } else {
      z.fill(0);
      rgb.fill(0);
    }
    const base = [],
      decals = [],
      dynamic = [],
      overlays = [];
    scene.traverseVisible((m) => {
      if (!m.isMesh) return;
      const live =
        m.material.userData.character || m.name === "Mug" || m.parent === scene;
      if ((reuse && !live) || !fr.intersectsObject(m)) return;
      const list = live
        ? m.material.transparent
          ? overlays
          : dynamic
        : m.material.transparent
          ? decals
          : base;
      list.push(m);
    });
    let tex, opacity, cutout, smooth;
    function tri(a, b, c) {
      let az = 1 / a[2],
        bz = 1 / b[2],
        cz = 1 / c[2],
        ax = (a[0] * az + 1) * w * 0.5,
        ay = (1 - a[1] * az) * h * 0.5,
        bx = (b[0] * bz + 1) * w * 0.5,
        by = (1 - b[1] * bz) * h * 0.5,
        cx = (c[0] * cz + 1) * w * 0.5,
        cy = (1 - c[1] * cz) * h * 0.5;
      let area = (by - ay) * (cx - ax) - (bx - ax) * (cy - ay);
      if (area <= 0.005) return;
      const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        r = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx))),
        u = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        d = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
      if (r < l || d < u) return;
      const stepA = (cy - by) / area,
        stepB = (ay - cy) / area,
        dyA = (bx - cx) / area,
        dyB = (cx - ax) / area;
      let cr = 0,
        cg = 0,
        cb = 0;
      for (let y = u; y <= d; y++) {
        let A = (l - cx) * stepA + (y - cy) * dyA,
          B = (l - cx) * stepB + (y - cy) * dyB;
        for (
          let i = l + y * w, end = r + y * w;
          i <= end;
          i++, A += stepA, B += stepB
        ) {
          let C = 1 - A - B;
          if (A < -0.000001 || B < -0.000001 || C < -0.000001) continue;
          let v = A * az + B * bz + C * cz;
          if (v <= z[i]) continue;
          if (smooth) {
            cr = clamp(A * a[5] + B * b[5] + C * c[5]) | 0;
            cg = clamp(A * a[6] + B * b[6] + C * c[6]) | 0;
            cb = clamp(A * a[7] + B * b[7] + C * c[7]) | 0;
            if (opacity === 1) {
              z[i] = v;
              rgb[i] = 0xff000000 | (cb << 16) | (cg << 8) | cr;
              continue;
            }
          }
          let alpha = opacity;
          if (tex) {
            let X = (A * a[3] * az + B * b[3] * bz + C * c[3] * cz) / v,
              Y = (A * a[4] * az + B * b[4] * bz + C * c[4] * cz) / v;
            // Bilinear texel reconstruction on the settled world fixes the
            // broken diagonal grout and signage that nearest sampling leaves
            // behind. Use the inexpensive path while moving / in the studio.
            if (filtered) {
              const tx = Math.min(tex.w - 1, Math.max(0, X * tex.w - 0.5)),
                ty = Math.min(tex.h - 1, Math.max(0, (1 - Y) * tex.h - 0.5)),
                ix = tx | 0,
                iy = ty | 0,
                fx = tx - ix,
                fy = ty - iy,
                i0 = 4 * (iy * tex.w + ix),
                i1 = i0 + (ix === tex.w - 1 ? 0 : 4),
                down = iy === tex.h - 1 ? 0 : 4 * tex.w,
                i2 = i0 + down,
                i3 = i1 + down,
                a = (1 - fx) * (1 - fy),
                b = fx * (1 - fy),
                c = (1 - fx) * fy,
                d = fx * fy,
                data = tex.bytes;
              alpha *=
                (data[i0 + 3] * a +
                  data[i1 + 3] * b +
                  data[i2 + 3] * c +
                  data[i3 + 3] * d) /
                255;
              if (alpha < cutout || alpha === 0) continue;
              cr = data[i0] * a + data[i1] * b + data[i2] * c + data[i3] * d;
              cg =
                data[i0 + 1] * a +
                data[i1 + 1] * b +
                data[i2 + 1] * c +
                data[i3 + 1] * d;
              cb =
                data[i0 + 2] * a +
                data[i1 + 2] * b +
                data[i2 + 2] * c +
                data[i3 + 2] * d;
            } else {
              let t =
                4 *
                (Math.min(tex.w - 1, Math.max(0, (X * tex.w) | 0)) +
                  Math.min(tex.h - 1, Math.max(0, ((1 - Y) * tex.h) | 0)) *
                    tex.w);
              alpha *= tex.bytes[t + 3] / 255;
              if (alpha < cutout || alpha === 0) continue;
              cr = tex.bytes[t];
              cg = tex.bytes[t + 1];
              cb = tex.bytes[t + 2];
            }
          }
          if (alpha >= 0.999) {
            rgb[i] = 0xff000000 | (cb << 16) | (cg << 8) | cr;
            z[i] = v;
          } else {
            const q = rgb[i];
            rgb[i] =
              0xff000000 |
              (((q & 255) * (1 - alpha) + cr * alpha) | 0) |
              ((((q >> 8) & 255) * (1 - alpha) + cg * alpha) << 8) |
              ((((q >> 16) & 255) * (1 - alpha) + cb * alpha) << 16);
          }
        }
      }
    }
    function clip(a, b, c) {
      const ps = [];
      for (let [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (p[2] >= 0.06) ps.push(p);
        if (p[2] >= 0.06 !== q[2] >= 0.06) {
          const t = (0.06 - p[2]) / (q[2] - p[2]);
          ps.push([
            p[0] + t * (q[0] - p[0]),
            p[1] + t * (q[1] - p[1]),
            0.06,
            p[3] + t * (q[3] - p[3]),
            p[4] + t * (q[4] - p[4]),
            p[5] + t * (q[5] - p[5]),
            p[6] + t * (q[6] - p[6]),
            p[7] + t * (q[7] - p[7]),
          ]);
        }
      }
      if (ps.length >= 3) tri(ps[0], ps[1], ps[2]);
      if (ps.length === 4) tri(ps[0], ps[2], ps[3]);
    }
    const a = new Float64Array(8),
      b = new Float64Array(8),
      c = new Float64Array(8);
    const pass = (objects) => {
      for (const o of objects) {
        const g = o.geometry,
          v = g.attributes.position.array,
          ix = g.index?.array,
          uv = g.attributes.uv?.array,
          col = vertices(g),
          mat = o.material;
        tex = source(mat.map);
        smooth = !tex;
        opacity = mat.opacity;
        cutout = mat.alphaTest;
        let m = new Matrix4().multiplyMatrices(pv, o.matrixWorld).elements;
        let norm = new Matrix3().getNormalMatrix(o.matrixWorld).elements;
        let tones;
        const data = cache.get(g);
        const hero = mat.userData.character;
        const skin = o.name === "Head";
        const hair = o.name === "Hair";
        const glass = o.name === "Frames" || o.name === "Eyes";
        const lightKey = glow ? 1 : 0;
        if (smooth && !hero && data.shaded === lightKey && o.name !== "Mug") {
          tones = data.tones;
        } else if (smooth) {
          const nm = new Matrix3().getNormalMatrix(
            new Matrix4().multiplyMatrices(
              cam.matrixWorldInverse,
              o.matrixWorld,
            ),
          ).elements;
          tones = data.tones ??= new Float32Array(v.length);
          const scale = glow
            ? hero
              ? 0.86
              : o.parent.position.distanceTo(lamp.position) < 2.4
                ? 1.26
                : 0.73
            : 1;
          const color = mat.color;
          for (let k = 0; k < v.length; k += 3) {
            const j = 2 * k,
              u = col[j],
              d = col[j + 1],
              f = col[j + 2];
            let x = norm[0] * u + norm[3] * d + norm[6] * f,
              y = norm[1] * u + norm[4] * d + norm[7] * f,
              zz = norm[2] * u + norm[5] * d + norm[8] * f;
            const inv = 1 / Math.sqrt(x * x + y * y + zz * zz || 1);
            x *= inv;
            y *= inv;
            zz *= inv;
            const sky = Math.max(0, -0.39 * x + 0.69 * y - 0.59 * zz);
            const cool = Math.max(0, 0.82 * x + 0.27 * y - 0.42 * zz);
            const key = Math.max(0, -0.72 * x + 0.51 * y + 0.45 * zz);
            if (!hero) {
              const tone =
                (0.717 + 0.113 * y + 0.307 * sky + 0.19 * key + 0.138 * cool) *
                scale;
              tones[k] = col[j + 3] * tone * 1.04 * color.r;
              tones[k + 1] = col[j + 4] * tone * color.g;
              tones[k + 2] =
                col[j + 5] * (tone + 0.077 * cool - 0.081 * sky) * color.b;
              continue;
            }
            const Z = inv * (nm[2] * u + nm[5] * d + nm[8] * f),
              X = inv * (nm[0] * u + nm[3] * d + nm[6] * f);
            const rim0 = 1 - Math.min(1, Math.abs(Z));
            const rim =
              rim0 *
              rim0 *
              rim0 *
              Math.min(1, Math.max(0, y + 0.71)) *
              (glass ? 0.27 : hair ? 0.88 : 0.71);
            const tone =
              (0.653 +
                0.095 * y +
                0.345 * key +
                0.183 * cool +
                0.067 * Z +
                0.139 * sky) *
              scale;
            let H = Math.min(1, Math.max(0, -0.52 * X + 0.35 * y + 0.77 * Z));
            H *= H;
            H *= H;
            H *= H;
            H *= H;
            // Wrap the key onto the far cheek. Use a narrower sheen on the
            // combed hair and leave the small iris highlights in the mesh.
            const spec = hair
              ? H * H * 41 + H * 13
              : H * (skin ? 19 : glass ? 7 : 11);
            if (skin) {
              const wrap = Math.max(0, 0.68 - key) * 0.11;
              tones[k] =
                col[j + 3] * (0.87 * tone + 0.176 + wrap) + rim * 123 + spec;
              tones[k + 1] =
                col[j + 4] * (0.88 * tone + 0.129 + wrap * 0.24) +
                rim * 89 +
                spec * 0.84;
              tones[k + 2] =
                col[j + 5] *
                  (0.83 * tone + 0.171 + 0.113 * cool - 0.041 * key) +
                rim * 102 +
                spec * 0.8;
              continue;
            }
            const edge = Math.max(0, Math.min(1, 0.5 - 0.73 * X));
            tones[k] = col[j + 3] * tone * 1.04 + rim * (63 + edge * 99) + spec;
            tones[k + 1] = col[j + 4] * tone + rim * 108 + spec * 0.89;
            tones[k + 2] =
              col[j + 5] * (tone + 0.103 * cool - 0.056 * key) +
              rim * (145 - edge * 64) +
              spec * 0.82;
          }
          data.shaded = lightKey;
        }
        // Transform each indexed vertex only once, even on dense curved meshes.
        const projected = (data.projected ??= new Float32Array(v.length));
        for (let i = 0; i < v.length; i += 3) {
          const x = v[i],
            y = v[i + 1],
            z = v[i + 2];
          projected[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
          projected[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          projected[i + 2] = m[3] * x + m[7] * y + m[11] * z + m[15];
        }
        const face = (p, k) => {
          if (smooth) {
            p[5] = tones[k * 3];
            p[6] = tones[k * 3 + 1];
            p[7] = tones[k * 3 + 2];
          }
          p[0] = projected[k * 3];
          p[1] = projected[k * 3 + 1];
          p[2] = projected[k * 3 + 2];
          if (tex) {
            p[3] = uv[2 * k];
            p[4] = uv[2 * k + 1];
          }
        };
        const len = ix ? ix.length : v.length / 3;
        for (let i = 0; i < len; i += 3) {
          const ia = ix ? ix[i] : i,
            ib = ix ? ix[i + 1] : i + 1,
            ic = ix ? ix[i + 2] : i + 2;
          face(a, ia);
          face(b, ib);
          face(c, ic);
          if (a[2] < 0.06 && b[2] < 0.06 && c[2] < 0.06) continue;
          if (a[2] < 0.06 || b[2] < 0.06 || c[2] < 0.06) clip(a, b, c);
          else tri(a, b, c);
        }
      }
    };
    if (!reuse) {
      pass(base);
      pass(decals);
      if (layer) {
        layer.color.set(rgb);
        layer.depth.set(z);
        this.key = key;
      }
    }
    pass(dynamic);
    pass(overlays);
    this.ctx.putImageData(this.im, 0, 0);
  }
}
