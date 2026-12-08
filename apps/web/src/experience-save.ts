import {
  experienceId,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
const selection = "lingotrip:experience:v1";
export function loadExperience(): ExperienceId {
  try {
    return experienceId(localStorage.getItem(selection));
  } catch {
    return "beijing";
  }
}
export function saveExperience(value: ExperienceId) {
  try {
    localStorage.setItem(selection, value);
  } catch {
    // The active session can still switch when storage is disabled.
  }
}
