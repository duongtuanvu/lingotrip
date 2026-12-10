import {
  openLifeRainCard,
  readLifeRainCardContext,
  restoreLifeRainCardJournal,
  signalLifeRainCard,
} from "../../../packages/core/life-rain-route-card.ts";
import type { Point } from "../../../packages/core/world.ts";

export const lifeRainCardSessionKey =
  "lingotrip:life:event:v1:china:dongcheng-route-card";
type Live = Parameters<typeof readLifeRainCardContext>[0];
type IO = Pick<Storage, "getItem" | "setItem">;
type CardAction = Parameters<typeof signalLifeRainCard>[3];
export type LifeRainCardIntent =
  | { kind: "prepare" }
  | { kind: "receipt"; id: string }
  | { kind: "interact"; action: CardAction };

type RecordV1 = Readonly<{
  version: 1;
  instance: string;
  snapshot: unknown;
  tick: number;
  finishedAt?: number;
}>;
function persisted(io: IO): RecordV1 | null | undefined {
  const raw = io.getItem(lifeRainCardSessionKey);
  if (raw === null) return null;
  try {
    const data = JSON.parse(raw) as Partial<RecordV1> | null;
    if (
      !data ||
      data.version !== 1 ||
      !/^rain-card-[1-9]\d*-[0-3]$/.test(data.instance ?? "") ||
      !Number.isSafeInteger(data.tick) ||
      data.tick! < 0 ||
      !data.snapshot ||
      (data.finishedAt !== undefined &&
        (!Number.isSafeInteger(data.finishedAt) ||
          data.finishedAt < 0 ||
          data.finishedAt > data.tick!))
    )
      return;
    const checked = restoreLifeRainCardJournal(data.snapshot);
    if (!checked || checked.snapshot().instance !== data.instance) return;
    return data as RecordV1;
  } catch {
    return;
  }
}

export async function commitLifeRainCardSession(
  intent: LifeRainCardIntent,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  getLive: () => { live: Live; player?: Point } | undefined,
) {
  if (!locks) return { state: "unavailable" } as const;
  try {
    return await locks.request(lifeRainCardSessionKey, () => {
      // Read the live clock, actor and player inside the lock, not at click time.
      const view = getLive();
      if (!view) return { state: "unavailable" } as const;
      const previous = persisted(io);
      if (previous === undefined) return { state: "invalid-save" } as const;
      const live = { ...view.live, previousFinish: previous?.finishedAt };
      const current = readLifeRainCardContext(live);
      if (!current || (previous && previous.tick > current.context.tick))
        return { state: "unavailable" } as const;

      const same = previous?.instance === current.instance;
      if (intent.kind !== "prepare" && !same)
        return { state: "stale" } as const;
      const active = openLifeRainCard(
        live,
        same ? previous.snapshot : undefined,
      );
      if (!active)
        return { state: same ? "invalid-save" : "unavailable" } as const;
      const { run, context, instance } = active;

      if (
        intent.kind === "interact" &&
        !signalLifeRainCard(run, live, view.player, intent.action)
      )
        return { state: "rejected" } as const;
      if (intent.kind === "receipt" && !run.accept(intent))
        return { state: "rejected" } as const;
      for (let step = 0; step < 8 && run.view().status === "running"; step++)
        if (!run.accept({ kind: "advance", context })) break;
      const phase = run.view();
      const ended =
        phase.outcome === "cancelled" || phase.outcome === "completed";
      if (ended && phase.status !== "cleanup") run.accept({ kind: "cleanup" });
      const finishedAt =
        ended && same
          ? (previous.finishedAt ?? context.tick)
          : previous?.finishedAt;
      if (!(same && intent.kind === "prepare")) {
        io.setItem(
          lifeRainCardSessionKey,
          JSON.stringify({
            version: 1,
            instance,
            snapshot: run.snapshot(),
            tick: context.tick,
            ...(finishedAt !== undefined ? { finishedAt } : {}),
          } satisfies RecordV1),
        );
      }
      return { state: "active", instance, view: run.view() } as const;
    });
  } catch {
    return { state: "unavailable" } as const;
  }
}
