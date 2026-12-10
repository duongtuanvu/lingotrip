import { useState } from "react";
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
import "./life-wardrobe.css";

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
  look,
  hair,
  outfit,
  onHairChange,
  onOutfitChange,
}: {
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
        <div className="life-wardrobe-frame">
          {unavailable ? (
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
        <div className="life-wardrobe-options">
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
        {failed
          ? "Không tải được ảnh của bộ đồ này. Lựa chọn của bạn vẫn được giữ."
          : "Đây là hình xem trước. Nhân vật khi di chuyển vẫn dùng tạo hình cơ bản."}
      </p>
    </fieldset>
  );
}
