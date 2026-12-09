import {
  tutorialCourtyard,
  usesLayeredCourtyard,
} from "./tutorial-courtyard.ts";
import {
  tutorialStation,
  usesLayeredTutorialStation,
} from "./tutorial-station.ts";
import { beihaiPark, usesLayeredBeihai } from "./beihai-park.ts";
import { palaceCourtyard, usesLayeredPalace } from "./palace-courtyard.ts";
import { hutongLane, usesLayeredHutong } from "./hutong-lane.ts";
import { dongchengStreet, usesLayeredDongcheng } from "./dongcheng-street.ts";
import {
  londonTubePlatform,
  usesLayeredLondonTube,
} from "./london-tube-platform.ts";
import {
  londonCafeInterior,
  usesLayeredLondonCafe,
} from "./london-cafe-interior.ts";
import { airportArrivals, usesLayeredAirport } from "./airport-arrivals.ts";
import {
  convenienceInterior,
  usesLayeredConvenience,
} from "./convenience-interior.ts";
import {
  experiences,
  experienceOwnsWorld,
  experienceStorageKey,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import {
  fresh,
  readProfile,
  type Profile,
} from "../../../packages/core/profile.ts";
import {
  canStand,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { hotelInterior, usesLayeredHotel } from "./hotel-interior.ts";
import {
  restaurantInterior,
  usesLayeredRestaurant,
} from "./restaurant-interior.ts";
import { stationPlatform, usesLayeredStation } from "./station-platform.ts";
import { recoverMarketPosition } from "./market-navigation.ts";

const indoorNavigation = new WeakMap<World, World>();

export function browserSavePosition(world: World, point: Point, query: string) {
  if (world.id === "station") {
    if (
      !(
        point.x >= 0 &&
        point.y >= 0 &&
        point.x < world.width &&
        point.y < world.height
      )
    )
      return null;
    if (!usesLayeredTutorialStation(world.id, query))
      return canStand(world, point) ? point : { ...world.spawn };
    let layout = indoorNavigation.get(world);
    if (!layout) {
      layout = tutorialStation(world);
      indoorNavigation.set(world, layout);
    }
    return recoverMarketPosition(layout, point);
  }
  if (
    world.id !== "hotel" &&
    world.id !== "restaurant" &&
    world.id !== "dongzhimen" &&
    world.id !== "convenience" &&
    world.id !== "pek-arrivals" &&
    world.id !== "london-cafe" &&
    world.id !== "london-tube" &&
    world.id !== "hutong" &&
    world.id !== "dongcheng" &&
    world.id !== "beihai" &&
    world.id !== "palace" &&
    world.id !== "courtyard"
  )
    return canStand(world, point) ? point : null;
  // This is a renderer migration, not relaxed validation for synced profiles:
  // only valid in-bounds coordinates in migrated interiors use local recovery.
  if (
    !(
      point.x >= 0 &&
      point.y >= 0 &&
      point.x < world.width &&
      point.y < world.height
    )
  )
    return null;
  if (
    !usesLayeredHotel(world.id, query) &&
    !usesLayeredRestaurant(world.id, query) &&
    !usesLayeredStation(world.id, query) &&
    !usesLayeredConvenience(world.id, query) &&
    !usesLayeredAirport(world.id, query) &&
    !usesLayeredLondonCafe(world.id, query) &&
    !usesLayeredLondonTube(world.id, query) &&
    !usesLayeredHutong(world.id, query) &&
    !usesLayeredDongcheng(world.id, query) &&
    !usesLayeredBeihai(world.id, query) &&
    !usesLayeredPalace(world.id, query) &&
    !usesLayeredCourtyard(world.id, query)
  )
    return canStand(world, point) ? point : { ...world.spawn };
  let indoor = indoorNavigation.get(world);
  if (!indoor) {
    indoor =
      world.id === "hotel"
        ? hotelInterior(world)
        : world.id === "restaurant"
          ? restaurantInterior(world)
          : world.id === "dongzhimen"
            ? stationPlatform(world)
            : world.id === "convenience"
              ? convenienceInterior(world)
              : world.id === "pek-arrivals"
                ? airportArrivals(world)
                : world.id === "london-cafe"
                  ? londonCafeInterior(world)
                  : world.id === "hutong"
                    ? hutongLane(world)
                    : world.id === "dongcheng"
                      ? dongchengStreet(world)
                      : world.id === "beihai"
                        ? beihaiPark(world)
                        : world.id === "palace"
                          ? palaceCourtyard(world)
                          : world.id === "courtyard"
                            ? tutorialCourtyard(world)
                            : londonTubePlatform(world);
    indoorNavigation.set(world, indoor);
  }
  return recoverMarketPosition(indoor, point);
}
const profileKey = "lingotrip:profile:v1";
function store(
  mode: IDBTransactionMode,
  operation: (s: IDBObjectStore) => IDBRequest,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("lingotrip", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("progress");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("progress", mode),
        r = operation(tx.objectStore("progress"));
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export async function restore(
  id: ExperienceId = "beijing",
  query = typeof location === "undefined" ? "" : location.search,
) {
  const key = experienceStorageKey(profileKey, id);
  const scope = (input: unknown) => {
    const p = readProfile(input, (world, point) =>
      browserSavePosition(world, point, query),
    );
    return p && experienceOwnsWorld(id, p.world)
      ? {
          ...p,
          visited: p.visited.filter((world) => experienceOwnsWorld(id, world)),
        }
      : null;
  };
  let backup: Profile | null = null;
  let backupAt = 0;
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    backup = scope(raw?.profile ?? raw);
    backupAt = typeof raw?.at === "number" ? raw.at : 0;
  } catch {
    /* optional fallback */
  }
  try {
    const saved = (await store("readonly", (s) => s.get(key))) as
      | { profile?: Profile; at?: number }
      | undefined;
    const durable = scope(saved?.profile);
    if (durable && (!backup || (saved?.at ?? 0) > backupAt)) return durable;
  } catch {
    /* restricted context */
  }
  return backup ?? fresh(experiences[id].start);
}
export function persist(profile: Profile, id: ExperienceId = "beijing") {
  const key = experienceStorageKey(profileKey, id);
  if (!experienceOwnsWorld(id, profile.world)) return Promise.resolve(false);
  // Synchronous fallback also covers refreshes before an IDB transaction completes.
  const snapshot = { profile, at: Date.now() };
  let synchronous = false;
  try {
    localStorage.setItem(key, JSON.stringify(snapshot));
    synchronous = true;
  } catch {
    /* IDB still attempted */
  }
  return store("readwrite", (s) => s.put(snapshot, key)).then(
    () => true,
    () => synchronous,
  );
}
