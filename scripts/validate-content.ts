import { access } from "node:fs/promises";
import { worlds } from "../packages/core/content.ts";
for (const world of worlds)
  console.log(
    world.id,
    world.width + "×" + world.height,
    world.entities.length + " objects",
  );

for (const world of worlds)
  for (const entity of world.entities)
    await access(
      "apps/web/public/art/" + (entity.look || entity.kind) + ".svg",
    );
