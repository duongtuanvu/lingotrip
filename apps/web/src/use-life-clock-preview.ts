import { useLayoutEffect, useRef } from "react";
import {
  type LifeClock,
  advanceLifeClock,
  createLifeClock,
} from "../../../packages/core/life-clock.ts";
import type { LifeClockRate } from "../../../packages/core/life-clock-policy.ts";
import { createLifeClockDriver } from "./life-clock-driver.ts";
import {
  lifeClockStorageKey,
  loadLifeClock,
  savePassiveLifeClock,
  type LifeClockLoad,
  type LifeClockScope,
} from "./life-clock-storage.ts";

type ClockInput = Readonly<{
  scope: LifeClockScope;
  enabled: boolean;
  suspended: boolean;
  rate: LifeClockRate;
  epoch: { current: number };
  manualPending: { current: boolean };
  storage: Pick<Storage, "getItem" | "setItem">;
  onCommit: (record: LifeClockLoad) => void;
  onError: () => void;
  beforeAdvance: (clock: LifeClock, minutes: number) => boolean;
}>;

/** A short canonical clock write per earned minute. Lease is ephemeral and
 * separate from the write lock so manual waits and resting still work. */
export function useLifeClockPreview(input: ClockInput) {
  const {
    scope: { destination, world },
    enabled,
    suspended,
    rate,
    epoch,
    manualPending,
    storage,
  } = input;
  const callbacks = useRef({
    onCommit: input.onCommit,
    onError: input.onError,
    beforeAdvance: input.beforeAdvance,
  });
  useLayoutEffect(() => {
    callbacks.current = {
      onCommit: input.onCommit,
      onError: input.onError,
      beforeAdvance: input.beforeAdvance,
    };
  }, [input.onCommit, input.onError, input.beforeAdvance]);

  useLayoutEffect(() => {
    if (!enabled || suspended || destination !== "china") return;
    const locks = navigator.locks;
    const scope = { destination, world };
    const key = lifeClockStorageKey(scope);
    if (!locks || !key) return;
    let disposed = false;
    let inRequest = false;
    let leaseEnd: (() => void) | undefined;
    let epochAtSample = epoch.current;
    const foreground = () =>
      !disposed &&
      document.visibilityState === "visible" &&
      document.hasFocus();
    const eligible = () =>
      foreground() &&
      !!leaseEnd &&
      !manualPending.current &&
      epochAtSample === epoch.current;
    const driver = createLifeClockDriver({
      nowMs: () => performance.now(),
      isEligible: eligible,
      async commit(minutes, canCommit) {
        const current = loadLifeClock(scope, storage);
        if (current.state !== "saved" && current.state !== "empty") {
          callbacks.current.onError();
          return false;
        }
        const clock =
          current.state === "saved" ? current.clock : createLifeClock(480);
        if (clock.elapsedMinutes > Number.MAX_SAFE_INTEGER - minutes) {
          callbacks.current.onError();
          return false;
        }
        if (!canCommit() || !callbacks.current.beforeAdvance(clock, minutes))
          return false;
        const result = await savePassiveLifeClock(
          scope,
          advanceLifeClock(clock, minutes),
          current.state === "saved" ? clock.elapsedMinutes : null,
          storage,
          locks,
          canCommit,
        );
        if (result.state === "saved") {
          if (!disposed) callbacks.current.onCommit(result);
          return true;
        }
        if (
          !disposed &&
          (result.state === "unavailable" || result.state === "invalid")
        )
          callbacks.current.onError();
        if (!disposed && result.state === "changed")
          callbacks.current.onCommit(loadLifeClock(scope, storage));
        return false;
      },
    });
    function stop() {
      driver.invalidate();
      const release = leaseEnd;
      leaseEnd = undefined;
      release?.();
    }
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) driver.invalidate();
    }
    function tick() {
      if (!foreground()) {
        stop();
        return;
      }
      if (epoch.current !== epochAtSample) {
        epochAtSample = epoch.current;
        driver.invalidate();
      }
      if (manualPending.current) {
        driver.invalidate();
        return;
      }
      if (leaseEnd) {
        void driver.pulse(rate);
        return;
      }
      if (inRequest) return;
      inRequest = true;
      void locks
        .request(key + ":foreground", { ifAvailable: true }, async (lock) => {
          if (!lock || !foreground()) return;
          await new Promise<void>((resolve) => {
            leaseEnd = resolve;
          });
        })
        .catch(() => {
          if (!disposed) callbacks.current.onError();
        })
        .finally(() => {
          inRequest = false;
        });
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    window.addEventListener("storage", sync);
    tick();
    return () => {
      disposed = true;
      stop();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("storage", sync);
    };
  }, [
    destination,
    world,
    enabled,
    suspended,
    rate,
    epoch,
    manualPending,
    storage,
  ]);
}
