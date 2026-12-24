import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Soft } from "./soft.js";
import { shade } from "./material.js";
import { chibiHip, dress, rig } from "./tailor.js";

// Keep a single renderer for the studio and the active map. No new WebGL
// contexts when a portal restarts Phaser or the player changes clothes.
let pending;
export function loadActor() {
  if (!pending)
    pending = load().catch((error) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
async function load() {
  const res = await fetch("/art/career/avatar.bin");
  if (!res.ok || !res.body) throw new Error("Avatar unavailable");
  const bytes = await new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const model = await new GLTFLoader().parseAsync(bytes, "");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    : new Soft(canvas);
  if (gl) {
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.04;
  }
  const scene = new T.Scene(),
    body = new T.Group();
  const p = Object.fromEntries(model.scene.children.map((o) => [o.name, o]));
  Object.values(p).forEach(shade);
  rig(p, body);
  scene.add(body, new T.HemisphereLight(0xfffbff, 0xffdac8, 1.65));
  for (const [color, intensity, x, y, z] of [
    [0xffe4bc, 2.54, -3.5, 7, -4.5],
    [0xffefdc, 1.58, -4, 3, 3],
    [0xb1d7ff, 1.42, 4, 2, -5],
  ]) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const camera = new T.PerspectiveCamera(20, 1, 0.01, 32);
  // Cache only the current uniform, limited to one walk cycle in eight directions.
  let selected = "",
    size = 0;
  const frames = new Map();
  return function draw(
    ctx,
    look,
    role,
    hair,
    outfit,
    angle,
    step = -1,
    action = "idle",
  ) {
    const key = [look, role, hair, outfit].join("/");
    if (selected !== key) {
      dress(p, role, look === "traveler-female", hair, outfit === "office");
      selected = key;
      frames.clear();
    }
    const w = ctx.canvas.width,
      h = ctx.canvas.height;
    const id = [w, h, angle, step, action].join("/");
    let frame = frames.get(id);
    if (!frame) {
      const seated = action === "sit" || action === "eat",
        jump = action === "jump";
      p.Pack.visible = role === "student" && !seated;
      p.Apron.rotation.x = seated ? -0.2 : 0;
      const phase = (step * Math.PI) / 4;
      const walk = step >= 0 && !seated && !jump;
      const swing = walk ? Math.sin(phase) * 0.51 : 0;
      body.rotation.y = angle;
      body.position.y = seated
        ? 0.505 - chibiHip
        : walk
          ? 0.035 * Math.sin(phase) ** 2
          : 0;
      for (const side of ["L", "R"]) {
        const dir = side === "L" ? 1 : -1;
        p["Leg" + side].rotation.set(
          seated ? -1.53 : jump ? -0.45 : dir * swing,
          -dir * 0.08,
          -dir * 0.035,
        );
        p["Shin" + side].rotation.x = seated
          ? 1.53
          : jump
            ? 0.8
            : walk
              ? Math.max(0, -dir * Math.cos(phase) * 0.55)
              : 0;
        p["Arm" + side].rotation.set(
          seated ? -0.27 : 0.1 - dir * swing * 0.82,
          0,
          jump ? -dir * 0.97 : 0,
        );
        p["Fore" + side].rotation.x = seated ? -0.81 : walk ? -0.55 : -0.32;
      }
      if (action === "eat") {
        p.ArmR.rotation.set(-0.81, -0.29, 0);
        p.ForeR.rotation.set(-1.68, 0, -0.37);
      }
      if (action === "hello") {
        p.ArmR.rotation.set(-0.2, 0, 1.78);
        p.ForeR.rotation.set(-0.1, 0, 1.12);
      } else if (action !== "eat")
        p.ForeR.rotation.set(p.ForeR.rotation.x, 0, 0);
      p.Head.rotation.z = action === "hello" ? 0.07 : 0;
      const close = action === "portrait",
        studio = action === "studio" || action === "hello" || close;
      const half = close ? 0.76 : 1.26;
      const center = close ? 1.44 : 1.13;
      camera.aspect = w / h;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(half / 8));
      camera.updateProjectionMatrix();
      camera.position.set(0, center + (studio ? 0.43 : 1.56), 8);
      camera.lookAt(0, center, 0);
      if (size !== h) {
        if (gl) renderer.setSize(w, h, false);
        else renderer.setSize(w / 2.1, h / 2.1);
        size = h;
      }
      renderer.render(scene, camera);
      frame = document.createElement("canvas");
      frame.width = w;
      frame.height = h;
      frame.getContext("2d").drawImage(canvas, 0, 0, w, h);
      if (frames.size >= 72) frames.delete(frames.keys().next().value);
      frames.set(id, frame);
    }
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(frame, 0, 0);
  };
}
