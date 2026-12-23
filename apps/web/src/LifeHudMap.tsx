import { useId, useMemo, useRef, useState } from "react";
import { lifeWorldById } from "../../../packages/core/life-worlds.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { beihaiBadmintonCourt } from "./life-beihai-badminton-court.ts";
import { lifeApartmentLayout } from "./life-apartment.ts";
import { lifeBistroInterior } from "./life-bistro-interior.ts";
import { lifeCafeInterior } from "./life-cafe-interior.ts";
import { factoryLayout } from "./life-factory-layout.ts";
import { officeLayout } from "./life-office-layout.ts";
import { dongchengStreet } from "./dongcheng-street.ts";
import { hutongLane } from "./hutong-lane.ts";
import { restaurantInterior } from "./restaurant-interior.ts";
import { marketFloor, designMarketFloor } from "./market-floor-plan.ts";
import { MarketMiniMap } from "./MarketMiniMap.tsx";
import { marketNavigation } from "./market-navigation.ts";
import { sceneLayout } from "./scene-layout.ts";
import { SpatialInteriorMiniMap } from "./SpatialInteriorMiniMap.tsx";
import { selectSpatialInteriorMiniMapWorld } from "./spatial-interior-minimap.ts";
import { selectSpatialBeijingInteriorMiniMapWorld } from "./spatial-minimap-beijing-interiors.ts";
import { selectBeijingOutdoorMiniMapWorld } from "./spatial-minimap-beijing-outdoor.ts";
import { selectLondonTutorialMiniMapWorld } from "./spatial-minimap-london-tutorial.ts";
import "./life-hud-map.css";

type LayoutOptions = {
  mixedFood?: boolean;
  homeCare?: boolean;
  homeLaundry?: boolean;
  cafeRoom?: boolean;
  bistroRoom?: boolean;
  badminton?: boolean;
  restaurantDining?: boolean;
};

function lifeMapWorld(
  world: World,
  search: string,
  options: LayoutOptions,
): World | undefined {
  const layout = sceneLayout(world.id, search);
  if (layout.apartment)
    return lifeApartmentLayout(world, options.homeCare, options.homeLaundry);
  if (layout.lifeCafeRoom) return lifeCafeInterior(world);
  if (layout.lifeBistroRoom) return lifeBistroInterior(world);
  if (layout.office) return officeLayout(world);
  if (layout.factory) return factoryLayout(world);
  if (layout.dongcheng) return dongchengStreet(world, true);
  if (layout.hutong)
    return hutongLane(world, options.cafeRoom, options.bistroRoom);
  if (layout.restaurant)
    return restaurantInterior(world, options.restaurantDining);
  if (layout.market && !layout.polish) return marketNavigation(world);
  const outdoor = selectBeijingOutdoorMiniMapWorld(world, search);
  if (outdoor && layout.beihai && options.badminton)
    return beihaiBadmintonCourt(outdoor);
  return (
    selectSpatialInteriorMiniMapWorld(world, search) ??
    selectSpatialBeijingInteriorMiniMapWorld(world, search) ??
    outdoor ??
    selectLondonTutorialMiniMapWorld(world, search)
  );
}

function positionPoint(
  position: string,
  world: Pick<World, "width" | "height"> | undefined,
) {
  const fields = position.split(",");
  if (fields.length !== 2 || !fields.every((field) => field.trim())) return;
  const [x, y] = fields.map(Number);
  if (
    !world ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    x < 0 ||
    y < 0 ||
    x > world.width ||
    y > world.height
  )
    return;
  return { x, y } satisfies Point;
}

export function LifeHudMap({
  worldId,
  position,
  objective,
  disabled,
  onOpenChange,
  mixedFood,
  homeCare,
  homeLaundry,
  cafeRoom,
  bistroRoom,
  badminton,
  restaurantDining,
}: LayoutOptions & {
  worldId: string;
  position: string;
  objective?: string;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [expanded, setExpanded] = useState(false);
  const base = lifeWorldById("china", worldId) ?? lifeWorldById("uk", worldId);
  const search = window.location.search;
  const floorMarket =
    base?.id === "market" && sceneLayout(base.id, search).polish;
  const world = useMemo(
    () =>
      base && !floorMarket
        ? lifeMapWorld(base, search, {
            homeCare,
            homeLaundry,
            cafeRoom,
            bistroRoom,
            badminton,
            restaurantDining,
          })
        : undefined,
    [
      base,
      floorMarket,
      search,
      homeCare,
      homeLaundry,
      cafeRoom,
      bistroRoom,
      badminton,
      restaurantDining,
    ],
  );

  const point = positionPoint(
    position,
    floorMarket ? marketFloor : (world ?? base),
  );
  const title = base?.title;
  // The layout need not be rebuilt while the player walks or advances the shift.
  const objectiveWorld = useMemo(
    () =>
      floorMarket && base ? designMarketFloor(base, search, mixedFood) : world,
    [floorMarket, base, search, mixedFood, world],
  );
  const targetLabel =
    objective &&
    objectiveWorld?.entities.find((entity) => entity.id === objective)?.label;
  const hasMap = floorMarket || !!world?.navigation?.walkable.length;
  const drawMap = () =>
    floorMarket ? (
      <MarketMiniMap
        mixedFood={mixedFood}
        position={point}
        marker={null}
        objective={objective}
        dynamic={[]}
      />
    ) : world && hasMap ? (
      <SpatialInteriorMiniMap
        world={world}
        position={point}
        objective={objective}
      />
    ) : null;

  return (
    <div className="life-hud-map">
      <button
        type="button"
        ref={trigger}
        className="life-hud-map-button"
        aria-label={title ? `Bản đồ: ${title}` : "Bản đồ"}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        disabled={disabled || !title}
        onClick={() => {
          if (!dialog.current || dialog.current.open) return;
          dialog.current.showModal();
          setExpanded(true);
          onOpenChange?.(true);
        }}
      >
        <span>Bản đồ</span>
        {hasMap ? drawMap() : <small>{title ?? "Đang mở khu vực"}</small>}
      </button>
      <dialog
        ref={dialog}
        className="life-hud-map-dialog"
        aria-labelledby={titleId}
        onClose={() => {
          setExpanded(false);
          onOpenChange?.(false);
          requestAnimationFrame(() =>
            trigger.current?.focus({ preventScroll: true }),
          );
        }}
      >
        <div className="life-hud-map-dialog-content">
          <header>
            <h2 id={titleId}>{title ? `Bản đồ: ${title}` : "Bản đồ"}</h2>
            <button type="button" onClick={() => dialog.current?.close()}>
              Đóng
            </button>
          </header>
          {hasMap ? (
            <>
              {expanded && drawMap()}
              <ul className="life-hud-map-legend">
                {targetLabel && (
                  <li>
                    <i data-key="objective" /> Mục tiêu: {targetLabel}
                  </li>
                )}
                <li>
                  <i data-key="player" /> Vị trí của bạn
                </li>
                <li>
                  <i data-key="portal" /> Lối đi sang khu vực khác
                </li>
                <li>
                  <i data-key="npc" /> Điểm gặp nhân vật
                </li>
              </ul>
            </>
          ) : (
            <p>Khu vực này chưa có sơ đồ mặt bằng.</p>
          )}
        </div>
      </dialog>
    </div>
  );
}
