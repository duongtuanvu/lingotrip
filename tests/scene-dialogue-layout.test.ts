import assert from "node:assert/strict";
import { test } from "node:test";
import {
  usesCompactSceneDialogue,
  type SceneDialogueLayout,
} from "../apps/web/src/scene-dialogue-layout.ts";

const ordinary: SceneDialogueLayout = {
  worldId: "hotel",
  modernHud: true,
  layeredScene: true,
  entityKind: "object",
  overlaidPanel: null,
  existingSceneDock: false,
  learningPending: false,
  conversationOrSample: false,
  specialActivity: false,
  vocabularyCount: 0,
  exerciseCount: 0,
  sectionCount: 1,
  plainText:
    "Bạn hãy quay lại sân ga và đi theo biển chỉ dẫn để đến lối chuyển tuyến.",
};
const compact = (overrides: Partial<SceneDialogueLayout> = {}) =>
  usesCompactSceneDialogue({ ...ordinary, ...overrides });

test("ordinary labels and simple NPCs dock only in supported layered locations", () => {
  for (const worldId of [
    "hotel",
    "hotel-guest-room",
    "dongzhimen",
    "dongzhimen-train-vestibule",
  ]) {
    assert(compact({ worldId }), worldId);
    assert(compact({ worldId, entityKind: "npc" }), worldId);
  }
  assert(compact({ vocabularyCount: 1, plainText: "" }));
  for (const worldId of [
    "market",
    "restaurant",
    "station",
    "london-tube",
    "hotel-annex",
  ]) {
    assert(!compact({ worldId }), worldId);
  }
});

test("legacy presentation, existing docks, and non-dialogue surfaces do not change", () => {
  for (const overrides of [
    { modernHud: false },
    { layeredScene: false },
    { existingSceneDock: true },
    { entityKind: undefined },
    { entityKind: "portal" },
    { entityKind: "building" },
    { overlaidPanel: "bag" },
    { overlaidPanel: "settings" },
    { overlaidPanel: "practice" },
    { overlaidPanel: "nearby" },
  ])
    assert(!compact(overrides), JSON.stringify(overrides));
});

test("structured, pending and longer interactions keep the existing full dialog", () => {
  for (const overrides of [
    { conversationOrSample: true },
    { learningPending: true },
    { specialActivity: true },
    { exerciseCount: 1 },
    { vocabularyCount: 2 },
    { sectionCount: 2 },
    { plainText: "x".repeat(161) },
  ])
    assert(!compact(overrides), JSON.stringify(overrides));
  assert(compact({ plainText: "  " + "x".repeat(160) + "  " }));
});
