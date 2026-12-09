import { airportArrivals, usesLayeredAirport } from "./airport-arrivals.ts";
import {
  convenienceInterior,
  usesLayeredConvenience,
} from "./convenience-interior.ts";
import {
  restaurantInterior,
  usesLayeredRestaurant,
} from "./restaurant-interior.ts";
import type { World } from "../../../packages/core/world.ts";

/** Supply the exact live floor geometry to the existing spatial map model.
 * An unconverted map or explicit legacy rendering keeps the caller's fallback. */
export function selectSpatialBeijingInteriorMiniMapWorld(
  world: World,
  search: string,
): World | undefined {
  if (usesLayeredAirport(world.id, search)) return airportArrivals(world);
  if (usesLayeredRestaurant(world.id, search)) return restaurantInterior(world);
  if (usesLayeredConvenience(world.id, search))
    return convenienceInterior(world);
}
