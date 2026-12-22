import { restaurantWorkTargets } from "./life-restaurant-work.ts";
import { retailTargets } from "./life-retail.ts";
import { lifeOfficeWorld } from "./life-office-world.ts";
import { lifeFactoryWorld } from "./life-factory-world.ts";
import { lifeWorldById } from "./life-worlds.ts";
import type { LifeCharacter, LifeDestination } from "./life-character.ts";
import type { Point } from "./world.ts";

export type LifeStartScenario = {
  world: string;
  position: Point;
  title: string;
  intro: string;
};

const scenarios = {
  china: {
    arrival: {
      world: "pek-arrivals",
      title: "Đến Bắc Kinh",
      intro:
        "Bạn vừa đến Bắc Kinh. Hãy quan sát khu vực đến và tìm đường ra phố.",
    },
    settling: {
      world: "hotel",
      title: "Làm quen với chỗ ở tại Bắc Kinh",
      intro:
        "Bạn đang ở sảnh khách sạn. Hãy đi về phía quầy lễ tân để làm quen với khu vực này.",
    },
  },
  uk: {
    arrival: {
      world: "london-tube",
      title: "Đến London",
      intro:
        "Bạn vừa đến London. Hãy đọc biển chỉ dẫn trong ga và tìm lối ra phố.",
    },
    settling: {
      world: "london-cafe",
      title: "Làm quen với khu phố ở London",
      intro:
        "Bạn đang ở quán cà phê trong khu phố. Hãy đi tới quầy phục vụ để làm quen với không gian.",
    },
  },
} as const satisfies Record<
  LifeDestination,
  Record<LifeCharacter["beginning"], Omit<LifeStartScenario, "position">>
>;

/** Resolve a fresh start only; restoring a live position is handled by the save layer. */
export function resolveLifeStart(
  destination: LifeDestination,
  beginning: LifeCharacter["beginning"],
  role?: LifeCharacter["role"],
): LifeStartScenario {
  if (destination === "china" && beginning === "settling" && role === "office")
    return {
      world: lifeOfficeWorld.id,
      position: { ...lifeOfficeWorld.spawn },
      title: "Ngày đầu tại văn phòng Đông Thành",
      intro:
        "Bạn đang ở văn phòng. Hãy gặp Lý Mai để nhận yêu cầu đổi lịch họp.",
    };
  if (destination === "china" && beginning === "settling" && role === "factory")
    return {
      world: lifeFactoryWorld.id,
      position: { ...lifeFactoryWorld.spawn },
      title: "Ca đầu tại phòng kiểm tra nhãn",
      intro:
        "Bạn đang ở phòng thực hành. Hãy gặp quản ca Lâm để nhận yêu cầu kiểm tra nhãn.",
    };
  const scenario =
    destination === "china" && beginning === "settling" && role === "retail"
      ? {
          world: retailTargets.world,
          title: "Ca đầu tại cửa hàng tiện lợi Bắc Kinh",
          intro:
            "Bạn đang ở cửa hàng tiện lợi. Hãy gặp Kiều Tân để nhận yêu cầu chuẩn bị hàng.",
        }
      : destination === "china" &&
          beginning === "settling" &&
          role === "restaurant"
        ? {
            world: restaurantWorkTargets.world,
            title: "Ca đầu tại nhà hàng Bắc Kinh",
            intro:
              "Bạn đang ở nhà hàng. Hãy gặp Cao Giai để nhận phiếu gọi món.",
          }
        : scenarios[destination][beginning];
  // In the hotel the logistics shift is at the market, not reception.
  // Describe the workplace, rather than promising that a shift is open.
  const intro =
    destination === "china" && beginning === "settling" && role === "logistics"
      ? "Bạn đang ở sảnh khách sạn. Nơi làm việc của bạn là quầy Tôn Mỹ ở chợ địa phương."
      : scenario.intro;
  const world = lifeWorldById(destination, scenario.world);
  if (!world) throw new Error(`Missing Life start world: ${scenario.world}`);
  return { ...scenario, intro, position: { ...world.spawn } };
}
