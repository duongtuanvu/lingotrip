import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./life-action-dock.css";

export function LifeActionDock({
  children,
  returnTo,
  dismiss,
}: {
  children: ReactNode;
  returnTo: () => HTMLElement | null;
  dismiss: () => void;
}) {
  const dock = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(returnTo);
  useLayoutEffect(() => {
    const node = dock.current;
    if (!node) return;
    const place = () => {
      const r = returnFocus.current()?.getBoundingClientRect();
      node.dataset.edge =
        r && r.top + r.height / 2 > window.innerHeight * 0.52
          ? "top"
          : "bottom";
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    node.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
      if (node.contains(document.activeElement)) {
        returnFocus.current()?.focus({ preventScroll: true });
      }
    };
  }, []);
  return (
    <div
      className="life-action-dock"
      tabIndex={-1}
      ref={dock}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          !dock.current?.querySelector(
            '[aria-busy="true"], dialog[open], [role="dialog"]',
          )
        ) {
          event.preventDefault();
          dismiss();
        }
        if (
          event.key === "Escape" ||
          event.key.startsWith("Arrow") ||
          ["w", "a", "s", "d", " "].includes(event.key.toLowerCase())
        )
          event.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}
