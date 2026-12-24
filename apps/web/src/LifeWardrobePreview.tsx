import { useEffect, useRef, useState } from "react";
import {
  isLifeHairForLook,
  isLifeOutfit,
  lifeHairChoices,
  lifeOutfits,
  lifeWardrobeChoices,
  type LifeHair,
  type LifeOutfit,
  type LifeWardrobeLook,
} from "../../../packages/core/life-wardrobe.ts";
import { lifeWardrobeArt } from "./life-wardrobe-art.ts";
import "./life-wardrobe.css";
import {
  lifeRoles,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";

const previewViews = {
  front: { label: "Chân dung", row: -1 },
  "game-front": { label: "Chính diện", row: 0 },
  "front-diagonal": { label: "Chéo trước", row: 1 },
  side: { label: "Nhìn ngang", row: 2 },
  "rear-diagonal": { label: "Chéo sau", row: 3 },
  back: { label: "Nhìn từ sau", row: 4 },
} as const;
type PreviewView = keyof typeof previewViews;

const bases = {
  "traveler-female": "female",
  "traveler-male": "male",
} as const;

export function lifeWardrobePortrait(
  look: LifeWardrobeLook,
  hair?: LifeHair,
  outfit?: LifeOutfit,
) {
  const choice = lifeWardrobeChoices(look, hair, outfit);
  return `/art/life-wardrobe/${bases[look]}-${choice.hair}-${choice.outfit}.webp`;
}

export function LifeWardrobePreview({
  role,
  look,
  hair,
  outfit,
  onHairChange,
  onOutfitChange,
}: {
  role: LifeCharacter["role"];
  look: LifeWardrobeLook;
  hair?: LifeHair;
  outfit?: LifeOutfit;
  onHairChange: (value: LifeHair) => void;
  onOutfitChange: (value: LifeOutfit) => void;
}) {
  const choice = lifeWardrobeChoices(look, hair, outfit);
  const src = lifeWardrobePortrait(look, hair, outfit);
  const baseSrc = `/art/chibi/${bases[look]}-front.webp`;
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [view, setView] = useState<PreviewView>("game-front");
  const { label: angleLabel, row } = previewViews[view];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState("");
  const selection = [look, role, choice.hair, choice.outfit, row].join("/");
  useEffect(() => {
    let active = true;
    void import("./avatar/actor.js")
      .then((m) => m.loadActor())
      .then((draw) => {
        if (!active) return;
        const ctx = canvas.current?.getContext("2d");
        if (!ctx) return;
        draw(
          ctx,
          look,
          role,
          choice.hair,
          choice.outfit,
          row < 0 ? -0.32 : (row * Math.PI) / 4,
          -1,
          row < 0 ? "portrait" : row === 0 ? "hello" : "studio",
        );
        setLoaded(selection);
      })
      .catch(() => {
        if (active) setLoaded("");
      });
    return () => {
      active = false;
    };
  }, [look, role, choice.hair, choice.outfit, row, selection]);
  const atlas = lifeWardrobeArt(look, hair, outfit);
  const atlasFailed = row >= 0 && failedSources.has(atlas.url);
  const showingAtlas = row >= 0 && !atlasFailed;
  const failed = failedSources.has(src);
  const visibleSrc = failed ? baseSrc : src;
  const unavailable = failedSources.has(visibleSrc);
  const hairstyle = lifeHairChoices[look].find(({ id }) => id === choice.hair);
  const alt = failed
    ? "Ảnh xem trước cơ bản"
    : `${hairstyle?.label}, ${lifeOutfits[choice.outfit].toLowerCase()}`;
  return (
    <fieldset className="life-wardrobe">
      <legend>Tóc và trang phục</legend>
      <div className="life-wardrobe-view">
        <div className="life-wardrobe-frame" data-view={view}>
          <canvas
            ref={canvas}
            hidden={loaded !== selection}
            data-career-preview={loaded}
            role="img"
            aria-label={lifeRoles[role] + " · " + angleLabel}
            width={408}
            height={456}
          />
          <div className="wardrobe-backup" hidden={loaded === selection}>
            {showingAtlas ? (
              <div
                className="life-wardrobe-sprite"
                role="img"
                aria-label={`${angleLabel}: ${hairstyle?.label}, ${lifeOutfits[choice.outfit].toLowerCase()}`}
                data-wardrobe-atlas={`${bases[look]}-${choice.hair}-${choice.outfit}`}
                data-wardrobe-row={row}
                style={{
                  aspectRatio: `${atlas.frameWidth} / ${atlas.frameHeight}`,
                }}
              >
                <img
                  src={atlas.url}
                  alt=""
                  width={atlas.frameWidth * atlas.framesPerRow}
                  height={atlas.frameHeight * atlas.rows}
                  decoding="async"
                  style={{
                    inlineSize: `${atlas.framesPerRow * 100}%`,
                    insetBlockStart: `${-100 * row}%`,
                  }}
                  onLoad={({ currentTarget: image }) => {
                    if (
                      image.naturalWidth !==
                        atlas.frameWidth * atlas.framesPerRow ||
                      image.naturalHeight !== atlas.frameHeight * atlas.rows
                    )
                      setFailedSources(
                        (previous) => new Set([...previous, atlas.url]),
                      );
                  }}
                  onError={() =>
                    setFailedSources(
                      (previous) => new Set([...previous, atlas.url]),
                    )
                  }
                />
              </div>
            ) : unavailable ? (
              <span className="life-wardrobe-placeholder">
                Không có ảnh xem trước
              </span>
            ) : (
              <img
                key={visibleSrc}
                src={visibleSrc}
                alt={alt}
                width={272}
                height={304}
                decoding="async"
                onError={() =>
                  setFailedSources(
                    (previous) => new Set([...previous, visibleSrc]),
                  )
                }
              />
            )}
          </div>
        </div>
        <div className="life-wardrobe-options">
          <strong>{lifeRoles[role]}</strong>
          <label>
            Góc xem nhân vật
            <select
              value={view}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (Object.hasOwn(previewViews, value))
                  setView(value as PreviewView);
              }}
            >
              {Object.entries(previewViews).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Kiểu tóc
            <select
              value={choice.hair}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isLifeHairForLook(look, value)) onHairChange(value);
              }}
            >
              {lifeHairChoices[look].map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trang phục
            <select
              value={choice.outfit}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isLifeOutfit(value)) onOutfitChange(value);
              }}
            >
              {Object.entries(lifeOutfits).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="life-wardrobe-note">
        {atlasFailed
          ? "Chưa tải được góc xem này. Bạn vẫn có thể lưu bộ đồ đã chọn."
          : failed && !showingAtlas
            ? "Không tải được chân dung. Lựa chọn của bạn vẫn được giữ."
            : "Đồng phục và phụ kiện đi theo nghề. Đổi góc xem để kiểm tra toàn thân."}
      </p>
    </fieldset>
  );
}
