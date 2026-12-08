import { worlds } from "../packages/core/content.ts";
for (const world of worlds)
  console.log(
    world.id,
    world.width + "×" + world.height,
    world.entities.length + " objects",
  );
