import {
  isLifeHairForLook,
  isLifeOutfit,
  type LifeHair,
  type LifeOutfit,
} from "./life-wardrobe.ts";
import { experiences } from "./experiences.ts";
import { cleanName } from "./profile.ts";

export const lifeDestinations = {
  china: { label: "Trung Quốc · Bắc Kinh", experience: "beijing" },
  uk: { label: "Vương quốc Anh · London", experience: "london" },
} as const;
export const lifeRoles = {
  logistics: "Nhân viên logistics",
  hospitality: "Nhân viên dịch vụ",
  student: "Sinh viên",
  retail: "Nhân viên cửa hàng tiện lợi",
  restaurant: "Nhân viên nhà hàng",
  office: "Nhân viên văn phòng",
  factory: "Nhân viên nhà máy",
} as const;
const londonLifeRoles = {
  logistics: lifeRoles.logistics,
  hospitality: lifeRoles.hospitality,
  student: lifeRoles.student,
} as const;
export const lifeRolesFor = (destination: LifeDestination) =>
  destination === "china" ? lifeRoles : londonLifeRoles;

export const lifeBeginnings = {
  arrival: "Vừa đến thành phố",
  settling: "Đang ổn định chỗ ở",
} as const;
export const lifeGoals = {
  independence: "Tự tin sinh hoạt và đi lại",
  career: "Giao tiếp tốt ở nơi làm việc",
  friends: "Kết bạn và làm quen với thành phố",
} as const;
export const lifeLooks = {
  "traveler-female": "Chibi nữ",
  "traveler-male": "Chibi nam",
} as const;

export type LifeDestination = keyof typeof lifeDestinations;
export type LifeCharacter = {
  name: string;
  look: keyof typeof lifeLooks;
  destination: LifeDestination;
  role: keyof typeof lifeRoles;
  beginning: keyof typeof lifeBeginnings;
  goal: keyof typeof lifeGoals;
  hair?: LifeHair;
  outfit?: LifeOutfit;
};

function option<T extends object>(values: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(values, key);
}

export function readLifeCharacter(value: unknown): LifeCharacter | undefined {
  if (typeof value !== "object" || !value) return;
  const c = value as Record<string, unknown>;
  if (
    typeof c.name !== "string" ||
    c.name.length > 100 ||
    !option(lifeLooks, c.look) ||
    !option(lifeDestinations, c.destination) ||
    !option(lifeRoles, c.role) ||
    ((c.role === "retail" ||
      c.role === "restaurant" ||
      c.role === "office" ||
      c.role === "factory") &&
      c.destination !== "china") ||
    !option(lifeBeginnings, c.beginning) ||
    !option(lifeGoals, c.goal)
  )
    return;
  if (c.hair !== undefined && !isLifeHairForLook(c.look, c.hair)) return;
  if (c.outfit !== undefined && !isLifeOutfit(c.outfit)) return;
  const name = cleanName(c.name);
  if (!/^[\p{L}\p{N} .‘’'-]{2,28}$/u.test(name)) return;
  return {
    name,
    look: c.look,
    destination: c.destination,
    role: c.role,
    beginning: c.beginning,
    goal: c.goal,
    ...(c.hair === undefined ? {} : { hair: c.hair }),
    ...(c.outfit === undefined ? {} : { outfit: c.outfit }),
  };
}

export function lifeCharacterStart(destination: LifeDestination) {
  return experiences[lifeDestinations[destination].experience].start;
}
