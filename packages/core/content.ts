import stationTrainRoom from "../../content/worlds/beijing/dongzhimen-train-vestibule.json" with { type: "json" };
import hotelGuestRoom from "../../content/worlds/beijing/hotel-guest-room.json" with { type: "json" };
import londonTube from "../../content/worlds/london/london-tube.json" with { type: "json" };
import londonCafe from "../../content/worlds/london/london-cafe.json" with { type: "json" };
import area0 from "../../content/worlds/beijing/pek-arrivals.json" with { type: "json" };
import area1 from "../../content/worlds/beijing/dongzhimen.json" with { type: "json" };
import area2 from "../../content/worlds/beijing/dongcheng.json" with { type: "json" };
import area3 from "../../content/worlds/beijing/hutong.json" with { type: "json" };
import area4 from "../../content/worlds/beijing/hotel.json" with { type: "json" };
import area5 from "../../content/worlds/beijing/restaurant.json" with { type: "json" };
import area6 from "../../content/worlds/beijing/market.json" with { type: "json" };
import area7 from "../../content/worlds/beijing/convenience.json" with { type: "json" };
import area8 from "../../content/worlds/beijing/beihai.json" with { type: "json" };
import area9 from "../../content/worlds/beijing/palace.json" with { type: "json" };
import courtyard from "../../content/worlds/courtyard.json" with { type: "json" };
import station from "../../content/worlds/station.json" with { type: "json" };
import { loadWorld, validateWorlds } from "./world.ts";
export const chinaWorlds = [
  area0,
  area1,
  area2,
  area3,
  area4,
  area5,
  area6,
  area7,
  area8,
  area9,
].map(loadWorld);
// Side interiors are not additional main-route destinations.
const beijingInteriorWorlds = [hotelGuestRoom, stationTrainRoom].map(loadWorld);
export const londonWorlds = [londonTube, londonCafe].map(loadWorld);
export const isBeijingWorld = (id: string) =>
  chinaWorlds.some((w) => w.id === id) ||
  beijingInteriorWorlds.some((w) => w.id === id);
export const journeyStart = chinaWorlds[0];
export const worlds = [
  loadWorld(courtyard),
  loadWorld(station),
  ...chinaWorlds,
  ...londonWorlds,
  ...beijingInteriorWorlds,
];
validateWorlds(worlds);
export const worldById = new Map(worlds.map((w) => [w.id, w]));
