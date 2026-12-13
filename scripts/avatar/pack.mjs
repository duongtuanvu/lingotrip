import { Buffer } from "node:buffer";
import process from "node:process";
// The avatar and the apartment prototype share the Blender source.
// Include only the character meshes in the game's offline asset.
import fs from "node:fs";
import { gzipSync } from "node:zlib";
const glb = fs.readFileSync(process.argv[2]);
const start = 20 + glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, start));
const end = json.nodes.findIndex((n) => n.name === "Sofa");
if (end < 1 || json.nodes.some((n, i) => n.mesh !== i))
  throw Error("Unexpected Blender node order");
json.nodes.length = json.meshes.length = json.scenes[0].nodes.length = end;
const access = json.meshes.flatMap((m) =>
  m.primitives.flatMap((p) => [...Object.values(p.attributes), p.indices]),
);
json.accessors.length = Math.max(...access) + 1;
json.bufferViews.length =
  Math.max(...json.accessors.map((a) => a.bufferView)) + 1;
const length = (json.buffers[0].byteLength =
  Math.ceil(
    Math.max(
      ...json.bufferViews.map((b) => (b.byteOffset || 0) + b.byteLength),
    ) / 4,
  ) * 4);
const bin = glb.subarray(start + 8, start + 8 + length);
const txt = Buffer.from(JSON.stringify(json));
const data = Buffer.alloc(Math.ceil(txt.length / 4) * 4, 32);
txt.copy(data);
const header = Buffer.from(glb.subarray(0, 20));
header.writeUInt32LE(28 + length + data.length, 8);
header.writeUInt32LE(data.length, 12);
const chunk = Buffer.from(glb.subarray(start, start + 8));
chunk.writeUInt32LE(length);
fs.writeFileSync(
  "apps/web/public/art/career/avatar.bin",
  gzipSync(Buffer.concat([header, data, chunk, bin]), { level: 9 }),
);
