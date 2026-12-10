import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import { usesLayeredAirport } from "./airport-arrivals.ts";
import { usesLayeredBeihai } from "./beihai-park.ts";
import { usesLayeredConvenience } from "./convenience-interior.ts";
import { usesLayeredDongcheng } from "./dongcheng-street.ts";
import { usesLayeredHotel } from "./hotel-interior.ts";
import { usesLayeredHutong } from "./hutong-lane.ts";
import { usesLayeredMarket } from "./layered-market.ts";
import { usesLayeredLondonCafe } from "./london-cafe-interior.ts";
import { usesLayeredLondonTube } from "./london-tube-platform.ts";
import { usesMarketFloor } from "./market-floor-plan.ts";
import { usesLayeredPalace } from "./palace-courtyard.ts";
import { usesLayeredRestaurant } from "./restaurant-interior.ts";
import { usesLayeredStation } from "./station-platform.ts";
import { usesLayeredCourtyard } from "./tutorial-courtyard.ts";
import { usesLayeredTutorialStation } from "./tutorial-station.ts";

/** Keep Phaser preload and create on the same set of renderer decisions. */
export function sceneLayout(id: string, search: string) {
  const market = usesLayeredMarket(id, search);
  const locations = {
    restaurant: usesLayeredRestaurant(id, search),
    hotel: usesLayeredHotel(id, search),
    apartment: id === lifeHome.world,
    lifeCafeRoom: id === lifeCafe.world,
    lifeBistroRoom: id === lifeBistro.world,
    office: id === lifeOffice.world,
    factory: id === lifeFactory.world,
    hotelRoom: id === "hotel-guest-room",
    trainRoom: id === "dongzhimen-train-vestibule",
    station: usesLayeredStation(id, search),
    airport: usesLayeredAirport(id, search),
    londonCafe: usesLayeredLondonCafe(id, search),
    londonTube: usesLayeredLondonTube(id, search),
    hutong: usesLayeredHutong(id, search),
    beihai: usesLayeredBeihai(id, search),
    courtyard: usesLayeredCourtyard(id, search),
    convenience: usesLayeredConvenience(id, search),
    palace: usesLayeredPalace(id, search),
    starterStation: usesLayeredTutorialStation(id, search),
    dongcheng: usesLayeredDongcheng(id, search),
  };
  return {
    ...locations,
    market,
    layered: market || Object.values(locations).some(Boolean),
    polish: usesMarketFloor(id, search),
  };
}
