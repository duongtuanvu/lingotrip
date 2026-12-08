import { useEffect, useRef, useState } from "react";
import type { Avatar } from "../../../packages/core/profile.ts";
import { getChibi, palaceArt } from "./chibi-art.ts";
import "./palace-view.css";

const arrows = {
  ArrowUp: "w",
  ArrowLeft: "a",
  ArrowDown: "s",
  ArrowRight: "d",
} as const;
const controls = [
  ["w", "Tiến", "↑"],
  ["a", "Trái", "←"],
  ["s", "Lùi", "↓"],
  ["d", "Phải", "→"],
] as const;

export default function PalaceView({
  avatar,
  reduced,
}: {
  avatar: Avatar;
  reduced: boolean;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const keys = useRef(new Set<string>());
  const position = useRef({ x: 50, y: 94 });
  const speed = useRef({ x: 0, y: 0 });
  const [back, setBack] = useState(false);
  const [broken, setBroken] = useState(false);
  const art = getChibi(avatar);

  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    let id = 0;
    let last = 0;
    let phase = 0;
    function tick(time: number) {
      if (!node) return;
      const dt = last ? Math.min(0.043, (time - last) / 1000) : 0;
      last = time;
      const x = Number(keys.current.has("d")) - Number(keys.current.has("a"));
      const y = Number(keys.current.has("s")) - Number(keys.current.has("w"));
      const p = position.current,
        v = speed.current;
      const smooth = 1 - Math.exp(-dt * 13);
      v.x += (x * 21 - v.x) * smooth;
      v.y += (y * 10 - v.y) * smooth;
      if (Math.abs(v.x) + Math.abs(v.y) > 0.12) {
        p.x = Math.max(24, Math.min(76, p.x + v.x * dt));
        p.y = Math.max(77, Math.min(95, p.y + v.y * dt));
        phase += dt * 12;
        node.style.setProperty("--actor-x", p.x.toFixed(2) + "%");
        node.style.setProperty("--actor-y", p.y.toFixed(2) + "%");
        node.style.setProperty(
          "--actor-h",
          (24 + (p.y - 77) * 1.23).toFixed(2) + "%",
        );
        node.style.setProperty(
          "--actor-bob",
          (reduced
            ? 0
            : Math.sin(phase) *
              Math.min(2.3, (Math.abs(v.x) + Math.abs(v.y)) / 8)
          ).toFixed(2) + "px",
        );
        node.dataset.walkX = p.x.toFixed(2);
        node.dataset.walkY = p.y.toFixed(2);
      } else if (phase) {
        phase = 0;
        node.style.setProperty("--actor-bob", "0px");
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    const release = () => keys.current.clear();
    window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("blur", release);
      release();
    };
  }, [reduced]);

  return (
    <div
      className="palace-view"
      role="region"
      aria-label="Cảnh chibi ở Cố Cung"
      tabIndex={0}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) keys.current.clear();
      }}
      onKeyDown={(e) => {
        const k = arrows[e.key as keyof typeof arrows] ?? e.key.toLowerCase();
        if (!controls.some(([key]) => key === k)) return;
        e.preventDefault();
        e.stopPropagation();
        if (art && (k === "w" || k === "s")) setBack(k === "w");
        keys.current.add(k);
      }}
      onKeyUp={(e) => {
        keys.current.delete(
          arrows[e.key as keyof typeof arrows] ?? e.key.toLowerCase(),
        );
      }}
    >
      <div
        ref={scene}
        className="palace-view-stage"
        data-walk-x="50.00"
        data-walk-y="94.00"
      >
        <img
          className="palace-view-bg"
          src={palaceArt}
          alt=""
          onError={() => setBroken(true)}
        />
        <div className="palace-view-shadow" />
        <img
          className="palace-view-actor"
          src={art ? (back ? art.back : art.front) : "/art/" + avatar + ".svg"}
          alt={art ? "Nhân vật " + art.label : "Lữ khách"}
        />
        {art && (
          <button
            type="button"
            className="palace-view-angle"
            onClick={() => setBack((v) => !v)}
          >
            {back ? "Xem chính diện" : "Góc sau vai"}
          </button>
        )}
        <div className="palace-view-pad" aria-label="Di chuyển trong sân">
          {controls.map(([key, label, arrow]) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                if (art && (key === "w" || key === "s")) setBack(key === "w");
                keys.current.add(key);
              }}
              onPointerUp={() => keys.current.delete(key)}
              onPointerCancel={() => keys.current.delete(key)}
              onLostPointerCapture={() => keys.current.delete(key)}
              onClick={(e) => {
                if (e.detail !== 0) return;
                if (art && (key === "w" || key === "s")) setBack(key === "w");
                keys.current.add(key);
                window.setTimeout(() => keys.current.delete(key), 180);
              }}
            >
              {arrow}
            </button>
          ))}
        </div>
      </div>
      {broken && <p role="status">Không tải được hình sân Cố Cung.</p>}
    </div>
  );
}
