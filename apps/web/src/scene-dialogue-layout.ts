export type SceneDialogueLayout = Readonly<{
  worldId: string;
  modernHud: boolean;
  /** Derived from the actual selected scene renderer, not a world-ID list. */
  layeredScene: boolean;
  entityKind: string | undefined;
  overlaidPanel: string | null;
  existingSceneDock: boolean;
  learningPending: boolean;
  /** Branching conversation or published transcript, even on another tab. */
  conversationOrSample: boolean;
  /** Side activity, quiz prompt, or a nonstandard interaction flow. */
  specialActivity: boolean;
  vocabularyCount: number;
  exerciseCount: number;
  sectionCount: number;
  /** Visible local words or hints, not an ID or unpublished lesson text. */
  plainText: string;
}>;

/** Presentation only. The caller retains the same native dialog, focus,
 * close/cancel handling, and world pause policy for either layout. */
export function usesCompactSceneDialogue(input: SceneDialogueLayout): boolean {
  return (
    input.modernHud &&
    input.layeredScene &&
    // The market retains its dedicated vocabulary/conversation layouts.
    input.worldId !== "market" &&
    (input.entityKind === "object" || input.entityKind === "npc") &&
    input.overlaidPanel === null &&
    !input.existingSceneDock &&
    !input.learningPending &&
    !input.conversationOrSample &&
    !input.specialActivity &&
    (input.vocabularyCount === 0 || input.vocabularyCount === 1) &&
    input.exerciseCount === 0 &&
    (input.sectionCount === 0 || input.sectionCount === 1) &&
    input.plainText.trim().length <= 160
  );
}
