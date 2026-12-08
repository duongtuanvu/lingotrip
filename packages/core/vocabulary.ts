import seed from "../../content/learning/legacy-seed.json" with { type: "json" };
import beijing from "../../content/learning/beijing-vocabulary.json" with { type: "json" };

import hotel from "../../content/learning/hotel-phrases.json" with { type: "json" };
export const hotelPhrases = hotel;
import transit from "../../content/learning/transit-phrases.json" with { type: "json" };
export const transitPhrases = transit;
import dining from "../../content/learning/dining-phrases.json" with { type: "json" };
export const diningPhrases = dining;
import scenic from "../../content/learning/scenic-phrases.json" with { type: "json" };
export const scenicPhrases = scenic;
import service from "../../content/learning/travel-service-phrases.json" with { type: "json" };
export const travelServicePhrases = service;
import daily from "../../content/learning/daily-phrases.json" with { type: "json" };
export const dailyPhrases = daily;
import journey from "../../content/learning/journey-phrases.json" with { type: "json" };
export const journeyPhrases = journey;
import publicWords from "../../content/learning/public-phrases.json" with { type: "json" };
export const publicPhrases = publicWords;
import facilities from "../../content/learning/facilities-phrases.json" with { type: "json" };
export const facilitiesPhrases = facilities;
import finalTravel from "../../content/learning/final-travel-phrases.json" with { type: "json" };
export const finalTravelPhrases = finalTravel;
const worldWords = [
  ...beijing,
  ...hotel,
  ...transit,
  ...dining,
  ...scenic,
  ...service,
  ...daily,
  ...journey,
  ...publicWords,
  ...facilities,
  ...finalTravel,
];

export type Word = {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  type: string;
  topic: string;
  level: "Cơ bản" | "Mở rộng";
  example: string;
  translation: string;
};
export const vocabulary: readonly Word[] = [
  ...seed.map(
    (word): Word => ({
      ...word,
      level: word.level === "Mở rộng" ? "Mở rộng" : "Cơ bản",
    }),
  ),
  ...worldWords.map((word): Word => ({ ...word, level: "Cơ bản" })),
];
export type Entry = {
  id: string;
  seen: number;
  saved: boolean;
  reviews: number;
  mastered: boolean;
  lastSeen: number;
};
export const wordsById = new Map<string, Word>(
  vocabulary.map((word) => [word.id, word]),
);
const firstWords: Record<string, string> = {
  "pek-arrivals/bags-info": "luggage",
  "pek-arrivals/zhang": "passport",
  "dongzhimen/metro-sign": "metro",
  "dongzhimen/he": "ticket",
  "dongcheng/placard": "street",
  "hutong/yard-sign": "hutong",
  "hotel/front-desk": "hotel",
  "restaurant/menu": "menu",
  "market/produce-sign": "produce",
  "convenience/labels": "beverage",
  "beihai/lake-info": "park",
  "palace/museum-guide": "museum",
};

// Preserve the default card and saved IDs from earlier trips.
const grouped = new Map<string, string[]>(
  Object.entries(firstWords).map(([point, id]) => [point, [id]]),
);
for (const { point, id } of worldWords) {
  const ids = grouped.get(point);
  if (ids) ids.push(id);
  else grouped.set(point, [id]);
}
export const wordsByPoint: ReadonlyMap<string, readonly string[]> = grouped;
export { normalizeWordSearch } from "../language/search.ts";
