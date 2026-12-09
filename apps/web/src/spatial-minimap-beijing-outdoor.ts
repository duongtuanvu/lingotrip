import type { World } from "../../../packages/core/world.ts";
import { beihaiPark, usesLayeredBeihai } from "./beihai-park.ts";
import { dongchengStreet, usesLayeredDongcheng } from "./dongcheng-street.ts";
import { hutongLane, usesLayeredHutong } from "./hutong-lane.ts";
import { palaceCourtyard, usesLayeredPalace } from "./palace-courtyard.ts";

/** Use the same world transformations and URL fallbacks as Phaser. */
export function selectBeijingOutdoorMiniMapWorld(
  base: World,
  search: string,
): World | undefined {
  if (usesLayeredDongcheng(base.id, search)) return dongchengStreet(base);
  if (usesLayeredHutong(base.id, search)) return hutongLane(base);
  if (usesLayeredBeihai(base.id, search)) return beihaiPark(base);
  if (usesLayeredPalace(base.id, search)) return palaceCourtyard(base);
}
