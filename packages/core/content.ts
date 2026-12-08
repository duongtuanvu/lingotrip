import courtyard from "../../content/worlds/courtyard.json" with { type: "json" };
import station from "../../content/worlds/station.json" with { type: "json" };
import { loadWorld, validateWorlds } from "./world.ts";
export const worlds = [loadWorld(courtyard), loadWorld(station)];
validateWorlds(worlds);
export const worldById = new Map(worlds.map((w) => [w.id, w]));
