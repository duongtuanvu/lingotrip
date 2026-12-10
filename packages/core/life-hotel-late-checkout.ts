export const lateCheckoutTargets = {
  world: "hotel",
  host: "wang",
  policy: "guest-services",
} as const;

export const lateCheckoutPolicy = {
  standard: "12:00",
  latest: "14:00",
  requested: "15:00",
} as const;

export type LateCheckoutStage =
  | "available"
  | "requested"
  | "policy-read"
  | "completed";
export type LateCheckoutAction =
  | { at: typeof lateCheckoutTargets.host; type: "receive" }
  | { at: typeof lateCheckoutTargets.policy; type: "read-policy" }
  | {
      at: typeof lateCheckoutTargets.host;
      type: "answer";
      choice: "allow-15" | "limit-14";
    };

export function nextLateCheckoutStage(
  stage: LateCheckoutStage,
  action: LateCheckoutAction,
) {
  if (
    stage === "available" &&
    action.at === lateCheckoutTargets.host &&
    action.type === "receive"
  )
    return { state: "saved", stage: "requested" } as const;
  if (
    stage === "requested" &&
    action.at === lateCheckoutTargets.policy &&
    action.type === "read-policy"
  )
    return { state: "saved", stage: "policy-read" } as const;
  if (
    stage === "policy-read" &&
    action.at === lateCheckoutTargets.host &&
    action.type === "answer"
  ) {
    if (action.choice === "allow-15") return { state: "wrong" } as const;
    if (action.choice === "limit-14")
      return { state: "saved", stage: "completed" } as const;
  }
  return { state: "changed" } as const;
}
