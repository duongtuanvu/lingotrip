import { LifeCharacterCreator } from "./LifeCharacterCreator.tsx";
import { useEffect, useRef, useState } from "react";
import { worldById } from "../../../packages/core/content.ts";
import { experienceOwnsWorld } from "../../../packages/core/experiences.ts";
import { fresh, type Profile } from "../../../packages/core/profile.ts";
import {
  lifeDestinations,
  lifeRoles,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import { resolveLifeStart } from "../../../packages/core/life-start-scenario.ts";
import { loadLifeCharacter } from "./life-character-save.ts";
import { resolveLifeWalkArt } from "./life-walk-appearance.ts";
import { openLifeWalk, persistLifeWalk } from "./life-walk-save.ts";
import type { createGame } from "./scene.ts";
import "./life-walk.css";

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};

export function LifeWalk({ destination }: { destination: LifeDestination }) {
  const [character] = useState(() => loadLifeCharacter(destination, storage));
  const host = useRef<HTMLDivElement>(null);
  const [zone, setZone] = useState("");
  const [position, setPosition] = useState("");
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (character.state !== "saved" || !host.current) return;
    let currentGame: ReturnType<typeof createGame> | undefined;
    let active = true;
    const c = character.value.character;
    const start = resolveLifeStart(destination, c.beginning);
    const search = window.location.search;
    const walk = openLifeWalk(destination, search, storage);
    const initial = walk.saved ?? start;
    if (walk.readOnly)
      setError(
        "Không thể ghi lên bản lưu khu đi thử. Phiên này không ghi đè dữ liệu cũ.",
      );
    const base = fresh(initial.world);
    const current: Profile = {
      ...base,
      settings: {
        ...base.settings,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches,
      },
      name: c.name,
      avatar: c.look,
      position: initial.position,
    };
    const experience = lifeDestinations[destination].experience;
    function showPosition() {
      if (!active) return;
      setZone(current.world);
      setPosition(
        `${current.position.x.toFixed(2)},${current.position.y.toFixed(2)}`,
      );
    }
    function storePosition() {
      if (
        !walk.readOnly &&
        !persistLifeWalk(current, destination, search, storage) &&
        active
      )
        setError("Không lưu được vị trí khu đi thử.");
    }
    showPosition();
    void import("./scene.ts")
      .then(({ createGame }) => {
        if (!active || !host.current) return;
        currentGame = createGame(host.current, {
          experience,
          isolatedWalk: true,
          lifeAppearance: resolveLifeWalkArt(c.look, c.hair, c.outfit),
          get: () => current,
          move: (p, persist = true) => {
            current.position = p;
            showPosition();
            if (persist) storePosition();
          },
          visit: (world, p) => {
            if (!experienceOwnsWorld(experience, world)) return;
            current.world = world;
            current.position = p;
            if (active) {
              setReady(false);
              setHint("");
            }
            showPosition();
            storePosition();
          },
          open: (entity) => {
            if (active) setHint(entity.label ?? entity.id);
          },
          ready: (p) => {
            if (p) current.position = p;
            showPosition();
            if (active) setReady(true);
          },
          paused: () => !active,
          blocked: () => {
            if (active)
              setHint(
                "Bạn chưa thể đi tới điểm này. Hãy chọn một vị trí trên lối đi.",
              );
          },
        });
      })
      .catch(() => {
        if (active) setError("Không thể mở khu đi thử trên thiết bị này.");
      });
    return () => {
      active = false;
      currentGame?.destroy();
    };
  }, [character, destination]);

  if (character.state !== "saved")
    return (
      <main className="life-walk">
        <a href="/">Quay lại chuyến đi</a>
        <h1>Chưa có nhân vật để vào khu đi thử</h1>
        <p>Tạo và lưu nhân vật trong Studio trước.</p>
        <a href={`/?life=create&destination=${destination}`}>
          Mở Studio nhân vật
        </a>
      </main>
    );
  const c = character.value.character;
  const start = resolveLifeStart(destination, c.beginning);
  return (
    <main className="life-walk">
      <header className="life-walk-header">
        <div>
          <p>{lifeDestinations[destination].label} · Khu đi thử</p>
          <h1>{c.name}</h1>
          <p>
            {lifeRoles[c.role]} · {worldById.get(zone)?.title ?? start.title}
          </p>
        </div>
        <nav aria-label="Rời khu đi thử" className="life-walk-actions">
          <a href={`/?life=create&destination=${destination}`}>
            Chỉnh nhân vật
          </a>
          <a href="/">Quay lại chuyến đi</a>
        </nav>
      </header>
      <section
        className="stage life-walk-stage"
        aria-label="Khu đi thử Life"
        data-world={zone}
        data-position={position}
      >
        <div className="world" ref={host} />
        {!ready && !error && (
          <div className="loading" role="status">
            Đang mở khu đi thử…
          </div>
        )}
      </section>
      {error && <p role="alert">{error}</p>}
      {(!zone || zone === start.world) && <p>{start.intro}</p>}
      <p role="status">
        {hint ||
          "Bấm hoặc chạm vào lối đi để di chuyển. Vị trí khu đi thử được lưu riêng."}
      </p>
    </main>
  );
}

export function LifeStudio() {
  const destination =
    new URLSearchParams(location.search).get("destination") === "uk"
      ? "uk"
      : "china";
  return (
    <main className="life-walk life-studio">
      <header className="life-walk-header">
        <div>
          <p>LINGOTRIP · CUỘC SỐNG MỚI</p>
          <h1>Studio nhân vật</h1>
          <p>Tạo nhân vật riêng và đi thử ở Bắc Kinh hoặc London.</p>
        </div>
      </header>
      <section className="life-studio-card" aria-label="Tạo nhân vật">
        <LifeCharacterCreator
          destination={destination}
          name="Lữ khách"
          look="traveler-female"
          onBack={() => location.assign("/")}
        />
      </section>
    </main>
  );
}
