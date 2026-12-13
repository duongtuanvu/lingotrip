import { useState } from "react";
import { getChibi } from "./chibi-art.ts";
import { worldById } from "../../../packages/core/content.ts";
import type { Profile } from "../../../packages/core/profile.ts";
import type { Point } from "../../../packages/core/world.ts";
export function ClayPortrait({
  look,
  className = "",
}: {
  look: string;
  className?: string;
}) {
  const asset = getChibi(look);
  if (asset)
    return (
      <img
        className={"chibi-portrait " + className}
        src={
          look === "traveler-male" || look === "traveler-female"
            ? `/art/career/student-${look.slice(9)}.webp`
            : asset.front
        }
        alt=""
      />
    );
  const index = ["player", "player-moss", "player-dusk", "npc"].indexOf(look);
  return index < 0 ? (
    <img className={className} src={"/art/" + look + ".svg"} alt="" />
  ) : (
    <span
      aria-hidden="true"
      className={"clay-portrait " + className}
      style={{
        backgroundPosition:
          (index % 2 ? "100%" : "0") + " " + (index > 1 ? "100%" : "0"),
      }}
    />
  );
}

export function DialogPortrait({ url, look }: { url?: string; look: string }) {
  const [failed, setFailed] = useState(false);
  return url && !failed ? (
    <img
      className="dialog-avatar market-cast-portrait"
      src={url}
      alt=""
      onError={() => setFailed(true)}
    />
  ) : (
    <ClayPortrait className="dialog-avatar" look={look} />
  );
}

export function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, string> = {
    chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 6v2h10v-2H7Z",
    compass: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2 6-6 2 2-6 6-2Z",
    profile:
      "M20 21H4v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2ZM12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z",
    journal: "M4 19V5a2 2 0 0 1 2-2h13v17H7a3 3 0 0 0-3 1m3-5h12M8 7h7m-7 4h5",
    stamp:
      "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 5a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm1 7h6",
    bag: "M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
    quest: "M7 3h10v18l-5-3-5 3V3Zm3 6h4m-4 4h4",
    settings: "M5 6h14M5 12h14M5 18h14M9 4v4m6 2v4M9 16v4",
    full: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
    close: "m6 6 12 12M18 6 6 18",
    pin: "M19 9c0 5-7 10-7 10S5 14 5 9a7 7 0 0 1 14 0Zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
    arrow: "M4 12h15m-5-5 5 5-5 5",
    check: "m4 12 5 5L20 6",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.compass} />
    </svg>
  );
}

export function MiniMap({ profile }: { profile: Profile }) {
  const w = worldById.get(profile.world)!;
  const dot = (p: Point) => ({
    x: (p.x / w.width) * 100,
    y: (p.y / w.height) * 62,
  });
  const here = dot(profile.position);
  return (
    <svg className="mini" viewBox="-4 -4 108 70" aria-hidden="true">
      <rect
        x="0"
        y="0"
        width="100"
        height="62"
        rx="8"
        fill="#223846"
        stroke="#7fb5ac"
        strokeWidth="1.5"
      />
      {w.entities
        .filter((e) => e.label)
        .map((e) => {
          const p = dot(e);
          const fill =
            e.kind === "npc"
              ? "#ffcf78"
              : e.kind === "portal"
                ? "#7cc4ff"
                : "#5eead4";
          return <circle key={e.id} cx={p.x} cy={p.y} r="2.5" fill={fill} />;
        })}
      <circle cx={here.x} cy={here.y} r="6" fill="#f6c478" opacity=".28" />
      <circle
        cx={here.x}
        cy={here.y}
        r="3.5"
        fill="#fff8e8"
        stroke="#1c6e63"
        strokeWidth="1.2"
      />
    </svg>
  );
}
