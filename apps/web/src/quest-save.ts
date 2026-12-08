import {
  freshQuests,
  readQuests,
  type QuestProgress,
} from "../../../packages/language/quests.ts";

export const questKey = "lingotrip:quests:v1";

export function loadQuests(): QuestProgress {
  try {
    return readQuests(JSON.parse(localStorage.getItem(questKey) ?? "null"));
  } catch {
    return freshQuests();
  }
}

export function saveQuests(progress: QuestProgress): boolean {
  try {
    localStorage.setItem(questKey, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
