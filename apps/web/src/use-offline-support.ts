import { useEffect, useState } from "react";

/** This reports the app's active controller, not the availability of any lesson. */
export function useOfflineSupport(): boolean {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let workers: ServiceWorkerContainer;
    try {
      workers = navigator.serviceWorker;
    } catch {
      // Some browser contexts deny access even when the interface exists.
      return;
    }
    if (!workers) return;
    const expected = new URL("/sw.js", window.location.origin).href;
    let controller: ServiceWorker | null = null;
    const update = () => {
      setSupported(
        controller?.state === "activated" && controller.scriptURL === expected,
      );
    };
    const sync = () => {
      controller?.removeEventListener("statechange", update);
      controller = workers.controller;
      controller?.addEventListener("statechange", update);
      update();
    };
    workers.addEventListener("controllerchange", sync);
    sync();
    return () => {
      workers.removeEventListener("controllerchange", sync);
      controller?.removeEventListener("statechange", update);
    };
  }, []);
  return supported;
}
