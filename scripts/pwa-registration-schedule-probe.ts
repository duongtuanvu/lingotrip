type Mode = "baseline" | "after-draw";
type Reason = "baseline" | "first-draw" | "timeout";
type Register = ServiceWorkerContainer["register"];
type Surface = {
  canvas: {
    isConnected: boolean;
    dataset: { scene?: string; renderer?: string };
  };
};
type Draw = (this: Surface, ...args: unknown[]) => unknown;
type ProbeConfig = { mode: Mode; fallbackMs: number; world: string };
type Timing = { ms: number; epochMs: number };
type Attempt = {
  requested: Timing;
  started?: Timing & { reason: Reason };
  fulfilled?: Timing;
  rejected?: Timing & { name: string };
};
type Trace = {
  firstDraw?: Timing & { method: string; controlled: boolean };
  attempts: Attempt[];
};
type Scope = {
  navigator: {
    serviceWorker: {
      register: Register;
      controller?: unknown;
    };
  };
  location: { href: string; origin: string };
  URL: typeof URL;
  Date: Pick<DateConstructor, "now">;
  performance: Pick<Performance, "now">;
  setTimeout: (fn: () => void, delay: number) => unknown;
  clearTimeout: (id: unknown) => void;
  CanvasRenderingContext2D: { prototype: Record<string, Draw> };
  ltPwaSchedule?: Trace;
};

/**
 * Self-contained function for Playwright's browser init script; no application
 * source imports or prefetch state changes. The second argument is for pure
 * fake-clock tests only; the browser uses globalThis.
 */
export function installRegistrationProbe(
  config: ProbeConfig,
  scope: Scope = globalThis as unknown as Scope,
) {
  const trace: Trace = { attempts: [] };
  scope.ltPwaSchedule = trace;
  const serviceWorker = scope.navigator.serviceWorker;
  const originalRegister = serviceWorker.register;
  const clock = (): Timing => ({
    ms: scope.performance.now(),
    epochMs: scope.Date.now(),
  });
  let timeout: unknown;
  let fallbackSet = false;
  let opened: Reason | undefined;
  const pending: ((reason: Reason) => void)[] = [];
  const release = (reason: Reason) => {
    if (opened) return;
    opened = reason;
    if (fallbackSet) scope.clearTimeout(timeout);
    fallbackSet = false;
    for (const run of pending.splice(0)) run(reason);
  };

  serviceWorker.register = function (
    this: ServiceWorkerContainer,
    ...args: Parameters<Register>
  ) {
    try {
      const url = new scope.URL(String(args[0]), scope.location.href);
      if (
        url.origin !== scope.location.origin ||
        url.pathname !== "/sw.js" ||
        url.search ||
        url.hash
      )
        return originalRegister.apply(this, args);
    } catch {
      // The native API still handles malformed URLs.
      return originalRegister.apply(this, args);
    }
    const attempt: Attempt = { requested: clock() };
    trace.attempts.push(attempt);
    const forward = (reason: Reason) => {
      attempt.started = { ...clock(), reason };
      const error = (failure: unknown) => {
        attempt.rejected = {
          ...clock(),
          name: failure instanceof Error ? failure.name : "Unknown",
        };
        throw failure;
      };
      let promise: ReturnType<Register>;
      try {
        promise = originalRegister.apply(this, args);
      } catch (failure) {
        return Promise.reject(failure).catch(error);
      }
      return promise.then((registration) => {
        attempt.fulfilled = clock();
        return registration;
      }, error);
    };
    if (config.mode === "baseline") return forward("baseline");
    if (opened) return forward(opened);
    return new Promise<ServiceWorkerRegistration>((resolve, reject) => {
      pending.push((reason) => void forward(reason).then(resolve, reject));
      if (!fallbackSet) {
        fallbackSet = true;
        timeout = scope.setTimeout(() => release("timeout"), config.fallbackMs);
      }
    });
  };

  const prototype = scope.CanvasRenderingContext2D.prototype;
  const methods = ["drawImage", "fill", "fillRect", "stroke", "strokeRect"];
  const originals = methods.map((method) => prototype[method]);
  for (const [index, method] of methods.entries()) {
    const original = originals[index];
    if (typeof original !== "function") continue;
    prototype[method] = function (this: Surface, ...args: unknown[]) {
      const result = original.apply(this, args);
      if (
        !trace.firstDraw &&
        this.canvas.isConnected &&
        this.canvas.dataset.scene === config.world &&
        this.canvas.dataset.renderer === "layered"
      ) {
        trace.firstDraw = {
          ...clock(),
          method,
          controlled: !!serviceWorker.controller,
        };
        for (const [i, name] of methods.entries()) {
          if (typeof originals[i] === "function")
            prototype[name] = originals[i];
        }
        release("first-draw");
      }
      return result;
    };
  }
  return trace;
}

/** The loopback harness dispatches only the Service Worker script through this gate. */
export function createWorkerScriptHold() {
  let held = true;
  let first = false;
  let observedFirst!: () => void;
  const firstRequest = new Promise<void>((resolve) => {
    observedFirst = resolve;
  });
  const waiting: (() => void)[] = [];
  return {
    firstRequest,
    dispatch(send: () => void) {
      if (!first) {
        first = true;
        observedFirst();
      }
      if (held) waiting.push(send);
      else send();
    },
    release() {
      if (!held) return;
      held = false;
      for (const send of waiting.splice(0)) send();
    },
  };
}
