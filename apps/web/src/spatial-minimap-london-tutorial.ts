import type { World } from "../../../packages/core/world.ts";
import { londonCafeInterior } from "./london-cafe-interior.ts";
import { londonTubePlatform } from "./london-tube-platform.ts";
import { sceneLayout } from "./scene-layout.ts";
import { tutorialCourtyard } from "./tutorial-courtyard.ts";
import { tutorialStation } from "./tutorial-station.ts";

/** Reuse the same feature flags and physical geometry as the active Phaser scene. */
export function selectLondonTutorialMiniMapWorld(
  world: World,
  search: string,
): World | undefined {
  const layout = sceneLayout(world.id, search);
  if (layout.londonTube) return londonTubePlatform(world);
  if (layout.londonCafe) return londonCafeInterior(world);
  if (layout.courtyard) return tutorialCourtyard(world);
  if (layout.starterStation) return tutorialStation(world);
}
