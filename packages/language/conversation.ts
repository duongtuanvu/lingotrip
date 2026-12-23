export type ConversationLine = {
  zh: string;
  pinyin?: string;
  vi: string;
};

export type ConversationChoice = ConversationLine & {
  id: string;
  next: string;
  feedbackVi: string;
};

export type ConversationNode = {
  npc: ConversationLine;
} & (
  | { promptVi: string; choices: readonly ConversationChoice[] }
  | { outcome: "complete" | "retry"; titleVi: string; summaryVi: string }
);

export type Conversation = {
  id: string;
  title: string;
  contextVi: string;
  start: string;
  nodes: Readonly<Record<string, ConversationNode>>;
};

const slug = /^[a-z][a-z0-9-]*$/u;

/** Authored scenarios must have finite, reachable paths with explicit outcomes. */
export function validateConversation(scenario: Conversation): string[] {
  const errors: string[] = [];
  const visited = new Set<string>();
  const active = new Set<string>();
  let complete = false;
  function visit(id: string) {
    if (active.has(id)) {
      errors.push("Cycle at " + id);
      return;
    }
    if (!slug.test(id) || !Object.hasOwn(scenario.nodes, id)) {
      errors.push("Unknown node " + id);
      return;
    }
    if (visited.has(id)) return;
    visited.add(id);
    active.add(id);
    const node = scenario.nodes[id];
    if (!node.npc.zh.trim() || !node.npc.vi.trim())
      errors.push("Missing NPC line at " + id);
    if ("choices" in node) {
      if (!node.promptVi.trim() || node.choices.length < 2)
        errors.push("Missing choices or prompt at " + id);
      const choices = new Set<string>();
      const lines = new Set<string>();
      for (const choice of node.choices) {
        if (!slug.test(choice.id) || choices.has(choice.id))
          errors.push("Invalid choice at " + id + "/" + choice.id);
        if (!choice.zh.trim() || !choice.vi.trim() || !choice.feedbackVi.trim())
          errors.push("Incomplete choice at " + id + "/" + choice.id);
        if (lines.has(choice.zh)) errors.push("Repeated choice at " + id);
        choices.add(choice.id);
        lines.add(choice.zh);
        visit(choice.next);
      }
    } else {
      if (!node.titleVi.trim() || !node.summaryVi.trim())
        errors.push("Missing outcome at " + id);
      if (node.outcome === "complete") complete = true;
    }
    active.delete(id);
  }
  visit(scenario.start);
  if (!complete) errors.push("No successful route");
  for (const id of Object.keys(scenario.nodes))
    if (!visited.has(id)) errors.push("Unreachable node " + id);
  return errors;
}

export function nextConversationTurn(
  scenario: Conversation,
  nodeId: string,
  choiceId: string,
): ConversationChoice | undefined {
  if (!Object.hasOwn(scenario.nodes, nodeId)) return;
  const node = scenario.nodes[nodeId];
  if (!("choices" in node)) return;
  return node.choices.find((choice) => choice.id === choiceId);
}
