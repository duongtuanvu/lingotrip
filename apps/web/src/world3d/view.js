import * as T from "three";
import { worldRasterSize } from "./raster-size.ts";
import { Soft } from "../avatar/soft.js";
import { kit } from "./kit.js";
import { buildShell } from "./architecture.js";
import { fixture } from "./fixtures.js";
import { person, models, copy, uniform } from "./cast.js";

const U = 1.56,
  clamp = T.MathUtils.clamp;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const ground = new T.Plane(v(0, 1, 0), 0);
const inside = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export async function openWorld(canvas, world, style, controls) {
  const [master, low] = await Promise.all([
    models("avatar"),
    models("scenery"),
  ]);
  if (controls.stopped()) return;
  const surface = document.createElement("canvas"),
    gl = surface.getContext("webgl2", { antialias: true });
  const renderer = gl
    ? new T.WebGLRenderer({ canvas: surface, context: gl, antialias: true })
    : new Soft(surface);
  const ctx = canvas.getContext("2d"),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.06, 130);
  const K = kit(),
    { W, D, sides, out } = buildShell(scene, world, K, U);
  scene.background = new T.Color(0xb8e3f4);
  scene.fog = new T.FogExp2(0xffefd8, out ? 0.029 : 0.016);
  if (gl) {
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.045;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  }
  const sun = new T.DirectionalLight(0xffe4bd, 2.57);
  sun.position.set(W / 2 - 7, 14, D / 2 - 9);
  sun.target.position.set(W / 2, 0, D / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  let edge = Math.max(W, D) * 0.69;
  Object.assign(sun.shadow.camera, {
    left: -edge,
    right: edge,
    top: edge,
    bottom: -edge,
    near: 0.1,
    far: 52,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.016;
  const fill = new T.DirectionalLight(0xffefdc, 1.58),
    rim = new T.DirectionalLight(0xb1d7ff, 1.42);
  fill.position.set(-4, 3, 3);
  rim.position.set(4, 2, -5);
  const lamp = new T.PointLight(0xffb342, 0, 6, 1.55);
  scene.add(
    sun,
    sun.target,
    fill,
    rim,
    lamp,
    new T.HemisphereLight(0xfffbff, 0xffdac8, 1.65),
  );
  let hero = person(master, style, true);
  scene.add(hero.root);
  const feet = K.shadow(scene, 0, 0, 1.18, 0.78, 0.73);
  const objects = new Map(),
    picks = [],
    ray = new T.Raycaster();
  function add(e) {
    const actor =
      e.kind === "npc" ? person(low, uniform(e.id, world.id)) : null;
    const root =
      actor?.root ?? fixture(K, scene, world, e, U, (name) => copy(low, name));
    if (actor) {
      scene.add(root);
      root.position.set(e.x * U, 0, e.y * U);
      K.shadow(root, 0, 0, 1.07, 0.82, 0.68);
      if (world.id === "market" && e.y > 12) root.rotation.y = Math.PI;
    }
    if (e.id === "guest-room-lamp")
      lamp.position.set(root.position.x, 1.86, root.position.z);
    const box = new T.Box3().setFromObject(root);
    const obj = {
      root,
      e,
      actor,
      height: actor ? 2.18 : Math.max(0.55, box.max.y),
      box,
    };
    root.userData.entity = e.id;
    objects.set(e.id, obj);
    if (e.label || e.kind === "npc") picks.push(obj);
  }
  for (const e of world.entities) add(e);
  const data = canvas.dataset;
  let yaw =
    world.id === "market"
      ? -0.84
      : world.id === "beijing-life-apartment"
        ? -0.16
        : 0.08;
  let pitch = out ? 0.44 : 0.36,
    zoom = 1,
    phase = 0,
    facing = Math.PI,
    prior,
    stamp = "",
    focusId,
    seatId;
  let w = 0,
    h = 0,
    labels = [],
    dirty = true,
    backingW = 0,
    backingH = 0,
    lastChange = 0,
    refined = false;
  const frame = document.createElement("canvas"),
    snapshot = frame.getContext("2d");
  function project(p) {
    const t = p.clone().project(camera);
    return {
      x: ((t.x + 1) * w) / 2,
      y: ((1 - t.y) * h) / 2,
      visible: t.z < 1 && t.z > 0,
    };
  }
  function hit(p) {
    for (const l of labels)
      if (Math.abs(p.x - l.x) < l.r && Math.abs(p.y - l.y) < 17)
        return { id: l.id };
    ray.setFromCamera({ x: (p.x / w) * 2 - 1, y: 1 - (p.y / h) * 2 }, camera);
    const list = picks
      .filter((o) => o.root.visible && ray.ray.intersectsBox(o.box))
      .map((o) => o.root);
    const picked = ray
      .intersectObjects(list, true)
      .find((i) => !i.object.material.transparent);
    if (picked) {
      let o = picked.object;
      while (o && !o.userData.entity) o = o.parent;
      if (o) return { id: o.userData.entity };
    }
    const pos = ray.ray.intersectPlane(ground, v());
    return pos ? { point: { x: pos.x / U, y: pos.z / U } } : {};
  }
  function labelLayer(state) {
    labels = [];
    snapshot.save();
    snapshot.scale(frame.width / w, frame.height / h);
    snapshot.font = "bold 13px system-ui,sans-serif";
    snapshot.textAlign = "center";
    snapshot.textBaseline = "middle";
    const order = [];
    for (const o of picks) {
      if (!o.root.visible || o.e.id === state.seat) continue;
      const a = o.root.position,
        dist = a.distanceTo(hero.root.position);
      const target = o.e.id === state.quest,
        chosen = focusId === o.e.id,
        exit = o.e.kind === "portal",
        npc = !!o.actor;
      const top = project(v(a.x, o.height + 0.16, a.z));
      if (
        !top.visible ||
        top.x < 10 ||
        top.y < 12 ||
        top.y > h - 15 ||
        top.x > w - 10
      )
        continue;
      order.push({
        ...top,
        dist,
        target,
        chosen,
        exit,
        npc,
        o,
        score: dist - (chosen ? 90 : target ? 70 : exit ? 6 : npc ? 3 : 0),
      });
    }
    order.sort((a, b) => a.score - b.score);
    for (let { x, y, o, chosen, target, npc, exit, dist } of order) {
      const full =
        chosen || target || ((npc || exit) && dist < 11 && labels.length < 3);
      if (!full && dist > (npc || exit ? 16 : 11)) continue;
      let title = full
        ? (o.e.label || o.e.id).slice(0, 29)
        : exit
          ? "↗"
          : npc
            ? "…"
            : "";
      const r = title
        ? Math.min(
            w * 0.38,
            Math.max(12, snapshot.measureText(title).width / 2 + 12),
          )
        : 6;
      x = clamp(x, r + 4, w - r - 4);
      y = Math.max(y, 18);
      if (
        labels.some(
          (l) => Math.abs(l.x - x) < l.r + r + 5 && Math.abs(l.y - y) < 32,
        )
      )
        continue;
      const ink = target
        ? "#b74d21"
        : exit
          ? "#136b66"
          : npc
            ? "#34496c"
            : "#805022";
      snapshot.shadowColor = "#39211342";
      snapshot.shadowBlur = 6;
      snapshot.shadowOffsetY = 2;
      snapshot.fillStyle = full ? ink : "#fffaf1";
      snapshot.beginPath();
      snapshot.roundRect(
        x - r,
        y - (title ? 13 : 6),
        r * 2,
        title ? 26 : 12,
        14,
      );
      snapshot.fill();
      snapshot.shadowBlur = 0;
      snapshot.shadowOffsetY = 0;
      snapshot.fillStyle = full ? "#fffaf0" : ink;
      if (title) snapshot.fillText(title, x, y, 2 * r - 9);
      else {
        snapshot.beginPath();
        snapshot.arc(x, y, 3, 0, Math.PI * 2);
        snapshot.fill();
      }
      labels.push({ x, y, id: o.e.id, r: Math.max(r, 13) });
    }
    snapshot.restore();
    data.worldHits = JSON.stringify(
      Object.fromEntries(
        labels.map((l) => [l.id, [Math.round(l.x), Math.round(l.y)]]),
      ),
    );
  }
  function paint(state) {
    const { point, seat, jump = 0, eat = false, extra = [], quiet } = state;
    if (state.female !== undefined && style.female !== state.female) {
      hero.root.removeFromParent();
      free(hero.root);
      style = { ...style, female: state.female };
      hero = person(master, style, true);
      scene.add(hero.root);
      dirty = true;
    }
    let changed = false;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (
      rect.width !== w ||
      rect.height !== h ||
      (controls.composite &&
        (canvas.width !== backingW || canvas.height !== backingH))
    ) {
      w = rect.width;
      h = rect.height;
      camera.aspect = w / h;
      camera.fov = w < h ? 64 : 48;
      camera.updateProjectionMatrix();
      backingW = controls.composite
        ? canvas.width
        : Math.round(w * (devicePixelRatio || 1));
      backingH = controls.composite
        ? canvas.height
        : Math.round(h * (devicePixelRatio || 1));
      const {
        frame: [fw, fh],
      } = worldRasterSize(w, h, backingW, backingH, false);
      frame.width = fw;
      frame.height = fh;
      if (!controls.composite) {
        canvas.width = fw;
        canvas.height = fh;
      }
      if (!gl) renderer.setSize(w, h, true);
      dirty = true;
    }
    const moved = prior ? inside(point, prior) : 0;
    if (moved > 0.00001) {
      phase += moved * 6.9;
      facing = Math.atan2(point.x - prior.x, point.y - prior.y);
    }
    prior = { ...point };
    const walk = moved > 0.00001 && !quiet && !seat;
    const chair = objects.get(seat);
    if (seatId !== seat) {
      seatId = seat;
      if (chair) {
        yaw = chair.root.rotation.y + 0.46;
        pitch = 0.32;
      }
      dirty = true;
    }
    const signature = [
      point.x,
      point.y,
      state.gesture,
      seat,
      jump,
      eat,
      walk,
      state.lit,
      state.quest,
      state.zoom,
      focusId,
      state.weather,
      state.light,
      state.goal?.x,
      state.goal?.y,
    ].join("/");
    for (const e of extra) {
      if (!objects.has(e.id)) {
        add(e);
        changed = true;
      }
    }

    for (const [id, o] of objects) {
      const e =
        extra.find((x) => x.id === id) ??
        world.entities.find((t) => t.id === id);
      const enabled = !!e && !state.hidden?.includes(id);
      if (o.disabled !== !enabled) {
        changed = true;
      }
      o.disabled = !enabled;
      if (!e) continue;
      if (!o.actor) continue;
      const dx = e.x * U - o.root.position.x,
        dz = e.y * U - o.root.position.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.0001) {
        o.root.position.set(e.x * U, 0, e.y * U);
        o.box.translate(v(dx, 0, dz));
        changed = true;
        o.actor?.pose(
          Math.atan2(dx, dz),
          e.x * 6 + e.y * 5,
          !quiet,
          false,
          0,
          false,
        );
      }
    }
    const invalid = dirty || changed || signature !== stamp;
    if (invalid) lastChange = performance.now();
    const rest = performance.now() - lastChange >= 220;
    // Repaint once when the camera settles. Otherwise the cached frame can
    // retain the motion-resolution image indefinitely, even while stationary.
    const settle = gl ? rest !== refined : renderer.needsRefine;
    if (!controls.composite && !invalid && !settle) return;
    if (invalid || settle) {
      if (gl) {
        const {
          scene: [sw, sh],
        } = worldRasterSize(w, h, backingW, backingH, rest);
        if (surface.width !== sw || surface.height !== sh)
          renderer.setSize(sw, sh, false);
        refined = rest;
      }
      if (!gl && (dirty || changed)) renderer.key = null;
      if (gl && gl.isContextLost()) throw Error("Lost 3D context");
      dirty = false;
      stamp = signature;
      const center = hero.root.position;
      if (chair) {
        const a = chair.root.rotation.y;
        center
          .copy(chair.root.position)
          .add(v(Math.sin(a) * 0.105, 0, Math.cos(a) * 0.105));
        facing = a;
      } else center.set(point.x * U, 0, point.y * U);
      hero.pose(facing, phase, walk, !!chair, jump, eat, state.gesture);
      feet.position.set(center.x, 0.027, center.z);
      feet.visible = !chair;
      const radius =
        ((chair ? 5.8 : w < h ? 8.48 : 7.24) * zoom) / (state.zoom || 1);
      const aim = center.clone();
      aim.y = chair ? 1.04 : 1.36;
      camera.position
        .copy(aim)
        .add(
          v(
            Math.sin(yaw) * Math.cos(pitch),
            Math.sin(pitch),
            Math.cos(yaw) * Math.cos(pitch),
          ).multiplyScalar(radius),
        );
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const { x, z } = camera.position;
      sides[0].visible = z > 0.3;
      sides[1].visible = x > 0.3;
      sides[2].visible = x < W - 0.3;
      sides[3].visible = z < D - 0.3;
      // Cut away objects in the eye-to-player corridor, never the active seat.
      const sight = new T.Ray(
        camera.position,
        aim.clone().sub(camera.position).normalize(),
      );
      for (const o of objects.values()) {
        const cross = sight.intersectBox(o.box, v());
        o.root.visible =
          !o.disabled &&
          (o === chair ||
            !cross ||
            cross.distanceTo(camera.position) >= radius - 0.43);
      }
      lamp.intensity = state.lit ? 6 : 0;
      const dusk = state.light === "night" || state.light === "evening";
      sun.intensity = dusk ? 1.05 : state.weather === "rain" ? 1.46 : 2.57;

      renderer.render(scene, camera);
      snapshot.imageSmoothingQuality = "high";
      snapshot.drawImage(surface, 0, 0, frame.width, frame.height);
      labelLayer(state);
      if (state.goal) {
        const t = project(v(state.goal.x * U, 0.038, state.goal.y * U));
        if (t.visible) {
          snapshot.save();
          snapshot.scale(frame.width / w, frame.height / h);
          snapshot.strokeStyle = "#fff3bb";
          snapshot.lineWidth = 3;
          snapshot.beginPath();
          snapshot.ellipse(t.x, t.y, 14, 6, 0, 0, 7);
          snapshot.stroke();
          snapshot.restore();
        }
      }
      data.world3d = world.id;
      data.worldRenderer = gl ? "webgl2" : "software";
      data.worldMeshes = String(objects.size);
      data.worldYaw = yaw.toFixed(3);
      data.careerModel =
        (style.female ? "traveler-female-" : "traveler-male-") + style.role;
      data.careerAction = chair
        ? eat
          ? "eat"
          : "sit"
        : jump
          ? "jump"
          : walk
            ? "walk"
            : "idle";
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  // Use native pointers so a drag never triggers the item under the first finger.
  const fingers = new Map(),
    controller = new AbortController();
  function on(event, fn) {
    canvas.addEventListener(event, fn, {
      signal: controller.signal,
      passive: false,
    });
  }
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const span = () => inside(...[...fingers.values()].map((f) => f.p));
  on("pointerdown", (e) => {
    if (e.button !== 0 || fingers.size >= 2) return;
    const p = pos(e);
    fingers.set(e.pointerId, { start: p, p, drag: false });
    canvas.setPointerCapture(e.pointerId);
    if (fingers.size === 2) for (const f of fingers.values()) f.drag = true;
  });
  on("pointermove", (e) => {
    const f = fingers.get(e.pointerId),
      p = pos(e);
    if (controls.paused() && fingers.size === 0) return;
    if (!f) {
      if (e.pointerType === "mouse" && w) {
        focusId = hit(p).id;
        canvas.style.cursor = focusId ? "pointer" : "grab";
      }
      return;
    }
    if (fingers.size === 2) {
      const prev = span();
      f.p = p;
      zoom = clamp((zoom * prev) / Math.max(1, span()), 0.58, 1.72);
      dirty = true;
      return;
    }
    if (inside(f.start, p) > 6) f.drag = true;
    if (f.drag) {
      yaw -= (p.x - f.p.x) * 0.0068;
      pitch = clamp(pitch + (p.y - f.p.y) * 0.004, 0.12, 1.13);
      dirty = true;
    }
    f.p = p;
  });
  on("pointerup", (e) => {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (!f || f.drag || controls.paused() || !w) return;
    const result = hit(pos(e));
    focusId = result.id;
    if (result.id) controls.select(result.id);
    else if (result.point) controls.walk(result.point);
  });
  for (const t of ["pointercancel", "lostpointercapture"])
    on(t, (e) => fingers.delete(e.pointerId));
  on("wheel", (e) => {
    if (controls.paused() || e.ctrlKey) return;
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.58, 1.72);
    dirty = true;
  });
  function free(group) {
    const shared = new Set(
      [...Object.values(low), ...Object.values(master)].map((x) => x.geometry),
    );
    group.traverse((o) => {
      if (!o.isMesh) return;
      if (!shared.has(o.geometry)) o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    });
  }
  const previous = canvas.style.touchAction;
  canvas.style.touchAction = "none";
  return {
    paint,
    direction: (x, y) => ({
      x: x * Math.cos(yaw) + y * Math.sin(yaw),
      y: -x * Math.sin(yaw) + y * Math.cos(yaw),
    }),
    dispose() {
      controller.abort();
      canvas.style.touchAction = previous;
      canvas.style.cursor = "";
      for (const key of [
        "world3d",
        "worldRenderer",
        "worldHits",
        "worldMeshes",
        "worldYaw",
        "careerModel",
        "careerAction",
      ])
        delete data[key];
      free(scene);
      sun.shadow.dispose();
      renderer.dispose?.();
      renderer.forceContextLoss?.();
    },
  };
}
