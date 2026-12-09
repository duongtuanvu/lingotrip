import { chinaWorlds, isBeijingWorld, londonWorlds } from "./content.ts";

export const experiences = {
  beijing: {
    id: "beijing",
    locale: "zh-Hans-CN",
    title: "Tiếng Trung · Bắc Kinh",
    region: "Bắc Kinh",
    language: "tiếng Trung",
    start: "pek-arrivals",
    worlds: chinaWorlds,
    intro: "Khám phá Bắc Kinh ngày nay, từ sân bay đến phố xá.",
  },
  london: {
    id: "london",
    locale: "en-GB",
    title: "Tiếng Anh · London",
    region: "London",
    language: "tiếng Anh",
    start: "london-tube",
    worlds: londonWorlds,
    intro: "Luyện tiếng Anh tại một ga tàu điện và quán cà phê ở London.",
  },
} as const;

export type ExperienceId = keyof typeof experiences;
export type Experience = (typeof experiences)[ExperienceId];
export const experienceList = Object.values(experiences);

export function experienceId(value: unknown): ExperienceId {
  return value === "london" ? "london" : "beijing";
}
export function experienceOwnsWorld(id: ExperienceId, world: string) {
  return id === "beijing"
    ? isBeijingWorld(world) || world === "courtyard" || world === "station"
    : experiences.london.worlds.some((candidate) => candidate.id === world);
}

export function experienceStorageKey(legacy: string, id: ExperienceId) {
  return id === "beijing" ? legacy : legacy + ":" + id;
}
