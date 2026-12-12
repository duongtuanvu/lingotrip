import type {
  LifeCharacter,
  LifeDestination,
} from "../../../packages/core/life-character.ts";
import { lifeEntryCapability } from "./life-entry.ts";

// Resolve once per route and role. The map, shopping and save layers must use the same catalog.
export function resolveLifeFeatures(
  destination: LifeDestination,
  savedRole: LifeCharacter["role"] | undefined,
  standard: boolean,
  search: string,
) {
  const query = new URLSearchParams(search);
  const previewClock =
    destination === "china" &&
    lifeEntryCapability(query, "life-clock", standard);
  const storyPreview =
    previewClock &&
    lifeEntryCapability(query, "life-story", standard) &&
    (savedRole === "logistics" || savedRole === "office");
  const bistroRoomPreview =
    destination === "china" && query.get("life-bistro") === "preview";
  const cafeRoomPreview =
    destination === "china" && query.get("life-cafe") === "preview";
  const cafeEveningPreview =
    cafeRoomPreview && query.get("life-cafe-evening") === "preview";
  const companionPreview =
    destination === "china" &&
    query.get("life-restaurant-companion") === "preview";
  const objectAction = (key: string) =>
    destination === "china" &&
    (query.get(key) ?? (standard ? "preview" : null)) === "preview";
  const diningPreview =
    companionPreview || objectAction("life-restaurant-dining");
  const splitPreview =
    companionPreview && query.get("life-restaurant-split") === "preview";
  const supportingHomePreview = storyPreview && savedRole === "logistics";
  const marketFoodMode =
    query.get("life-market-food") ??
    (supportingHomePreview ? "mixed-preview" : null);
  const mixedFoodPreview =
    destination === "china" && marketFoodMode === "mixed-preview";
  const marketFoodPreview =
    mixedFoodPreview ||
    (destination === "china" && marketFoodMode === "preview");
  const homeMealPreview =
    destination === "china" &&
    (query.get("life-home-meal") ??
      (supportingHomePreview ? "preview" : null)) === "preview";
  const homeCleaningPreview = objectAction("life-home-cleaning");
  const homeWardrobePreview = objectAction("life-home-wardrobe");
  const homeCarePreview =
    destination === "china" && query.get("life-home-care") === "preview";
  const homeLaundryPreview =
    destination === "china" && query.get("life-home-laundry") === "preview";
  const homeRepairPreview =
    destination === "china" && query.get("life-home-repair") === "preview";
  const homeDecorPreview =
    destination === "china" && query.get("life-home-decor") === "preview";
  const friendshipPreview =
    previewClock &&
    (query.get("life-friendship") ??
      (storyPreview && savedRole === "logistics" ? "preview" : null)) ===
      "preview";
  const weeklyPayPreview =
    previewClock && query.get("life-weekly-pay") === "preview";
  const renewalPreview =
    previewClock && query.get("life-apartment-renewal") === "preview";
  const savingsPreview =
    previewClock && query.get("life-savings") === "preview";
  const officeFriendshipPreview =
    previewClock &&
    (query.get("life-office-friendship") ??
      (storyPreview && savedRole === "office" ? "preview" : null)) ===
      "preview";
  const officeStoryReviewPreview = storyPreview && savedRole === "office";
  const badmintonPreview =
    previewClock &&
    destination === "china" &&
    query.get("life-badminton") === "preview";
  const phoneReady = previewClock && query.get("life-phone") === "preview";
  const checkinPreview =
    phoneReady && query.get("life-home-checkin") === "preview";
  const studentOrientation =
    destination === "china" &&
    savedRole === "student" &&
    query.get("student-orientation") === "1";
  return {
    previewClock,
    storyPreview,
    bistroRoomPreview,
    cafeRoomPreview,
    cafeEveningPreview,
    companionPreview,
    diningPreview,
    splitPreview,
    mixedFoodPreview,
    marketFoodPreview,
    homeMealPreview,
    homeCleaningPreview,
    homeWardrobePreview,
    homeCarePreview,
    homeLaundryPreview,
    homeRepairPreview,
    homeDecorPreview,
    friendshipPreview,
    weeklyPayPreview,
    renewalPreview,
    savingsPreview,
    officeFriendshipPreview,
    officeStoryReviewPreview,
    badmintonPreview,
    phoneReady,
    checkinPreview,
    studentOrientation,
  };
}
