export type RankStop = { world: string; npc: string; quest?: string | null };
export type RankRun = {
  id: string;
  scenario: string;
  node: string;
  step: number;
  state: "active" | "complete" | "retry";
  choices?: { id: string }[];
  awardedXp?: number;
};
export type Standing = { alias: string; position: number; xp: number };
export class RankRequestError extends Error {
  constructor(
    readonly status: number,
    reason: string,
  ) {
    super(reason);
  }
}
type RequestOptions = { signal?: AbortSignal; value?: unknown };
async function request<T>(
  path: string,
  { value, signal }: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = window.setTimeout(abort, 4000);
  signal?.addEventListener("abort", abort, { once: true });
  try {
    if (signal?.aborted) controller.abort();
    const response = await fetch("/api/v1/" + path, {
      method: value === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      ...(value === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(value),
          }),
    });
    if (!response.headers.get("Content-Type")?.includes("application/json"))
      throw new Error("Unavailable");
    const payload = (await response.json()) as {
      data: T;
      error?: { code?: string };
    };
    if (!response.ok)
      throw new RankRequestError(
        response.status,
        payload.error?.code ?? "Unavailable",
      );
    return payload.data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export async function signedInForRank(signal?: AbortSignal) {
  if (!navigator.onLine) return false;
  const s = await request<{ enabled: boolean; user: { id: string } | null }>(
    "auth/session",
    { signal },
  );
  return s.enabled === true && typeof s.user?.id === "string";
}
export function enrollWorldQuest(quest: string, signal?: AbortSignal) {
  return request<{ step: number }>("rank/world/quests", {
    value: { quest },
    signal,
  });
}
export async function beginRank(stop: RankStop, signal: AbortSignal) {
  // Enrollment has no XP of its own. Never send a local progress count or a backlog.
  if (stop.quest) await enrollWorldQuest(stop.quest, signal);
  return request<RankRun>("rank/world/dialogues", {
    value: { world: stop.world, npc: stop.npc },
    signal,
  });
}
export function answerRank(run: RankRun, choice: string, signal: AbortSignal) {
  return request<RankRun>(
    "rank/world/dialogues/" + encodeURIComponent(run.id) + "/answers",
    { value: { step: run.step, choice }, signal },
  );
}
export function getWorldBoard(period: "week" | "all", signal: AbortSignal) {
  return request<{ rows: Standing[]; own: Standing | null }>(
    "rank/leaderboard?period=" + period,
    { signal },
  );
}

export type OfficeRankRun = {
  nonce: string;
  stage: import("../../../packages/core/life-office-shift.ts").OfficeShiftStage;
  awardedXp?: number;
  correct?: boolean;
  feedback?: string;
};
const officePath = "rank/world/office-shift";
export const readOfficeRank = (signal: AbortSignal) =>
  request<OfficeRankRun | null>(officePath, { signal });
export const startOfficeRank = (at: string, signal: AbortSignal) =>
  request<OfficeRankRun>(officePath, { value: { at }, signal });
export const recordOfficeRank = (
  nonce: string,
  action: import("../../../packages/core/life-office-shift.ts").OfficeShiftAction,
  signal: AbortSignal,
) =>
  request<OfficeRankRun>(officePath + "/actions", {
    value: { nonce, action },
    signal,
  });
