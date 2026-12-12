import { lazy, Suspense } from "react";
import { LifeWardrobePreview } from "./LifeWardrobePreview.tsx";
import { lifeEntryHref } from "./life-entry.ts";
import {
  isLifeHairForLook,
  defaultLifeHair,
} from "../../../packages/core/life-wardrobe.ts";
import { useRef, useState } from "react";
import {
  lifeBeginnings,
  lifeDestinations,
  lifeGoals,
  lifeLooks,
  lifeRolesFor,
  type LifeCharacter,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import {
  loadLifeCharacter,
  saveLifeCharacterAcrossTabs,
} from "./life-character-save.ts";
import "./life-character.css";

const LifeBackup = lazy(() =>
  import("./LifeBackup.tsx").then(({ LifeBackup }) => ({
    default: LifeBackup,
  })),
);
const portraits = {
  "traveler-female": "/art/chibi/female-front.webp",
  "traveler-male": "/art/chibi/male-front.webp",
} as const;

function open(
  destination: LifeDestination,
  name: string,
  look: LifeCharacter["look"],
) {
  const current = loadLifeCharacter(destination, {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  });
  if (current.state === "saved")
    return {
      character: current.value.character,
      revision: current.value.revision,
    };
  const character: LifeCharacter = {
    name,
    look,
    destination,
    role: "logistics",
    beginning: "arrival",
    goal: "independence",
  };
  return { character, revision: 0 };
}

function Options({ values }: { values: Readonly<Record<string, string>> }) {
  return Object.entries(values).map(([id, label]) => (
    <option key={id} value={id}>
      {label}
    </option>
  ));
}

export function LifeCharacterCreator({
  destination,
  name,
  look,
  onBack,
  standard = false,
}: {
  destination: LifeDestination;
  name: string;
  look: LifeCharacter["look"];
  onBack: () => void;
  standard?: boolean;
}) {
  const [draft, setDraft] = useState(() => open(destination, name, look));
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const c = draft.character;
  function update<K extends keyof LifeCharacter>(
    key: K,
    value: LifeCharacter[K],
  ) {
    setFeedback(undefined);
    setDraft((prev) => ({
      ...prev,
      character: { ...prev.character, [key]: value },
    }));
  }
  return (
    <form
      className="life-creator"
      aria-busy={saving}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setSaving(true);
        setFeedback(undefined);
        const result = await saveLifeCharacterAcrossTabs(
          c,
          draft.revision,
          {
            getItem: (key) => window.localStorage.getItem(key),
            setItem: (key, value) => window.localStorage.setItem(key, value),
          },
          window.navigator.locks,
        );
        pending.current = false;
        setSaving(false);
        if (result.state === "saved") {
          setDraft({
            character: result.value.character,
            revision: result.value.revision,
          });
          setFeedback({
            error: false,
            text: "Đã lưu nhân vật trên thiết bị này.",
          });
        } else {
          setFeedback({
            error: true,
            text:
              result.state === "changed"
                ? "Hồ sơ vừa thay đổi ở nơi khác. Hãy mở lại màn hình để tải bản mới."
                : result.state === "unavailable"
                  ? "Trình duyệt không cho lưu hồ sơ trên thiết bị này."
                  : "Không thể lưu hồ sơ. Hãy kiểm tra tên và các lựa chọn.",
          });
        }
      }}
    >
      <div className="life-creator-fields" inert={saving}>
        <p>
          Chọn nhân vật và câu chuyện khởi đầu. Hồ sơ này được lưu riêng, không
          đổi nhân vật hay tiến độ chuyến đi hiện tại.
        </p>
        <label>
          Nơi sinh sống
          <select
            value={c.destination}
            onChange={(e) => {
              setDraft(
                open(e.currentTarget.value as LifeDestination, name, look),
              );
              setFeedback(undefined);
            }}
          >
            <Options
              values={Object.fromEntries(
                Object.entries(lifeDestinations).map(([id, place]) => [
                  id,
                  place.label,
                ]),
              )}
            />
          </select>
        </label>
        <div className="life-creator-body">
          <fieldset>
            <legend>Ngoại hình</legend>
            <div className="life-looks">
              {Object.entries(lifeLooks).map(([id, label]) => (
                <label key={id}>
                  <img
                    src={portraits[id as LifeCharacter["look"]]}
                    alt=""
                    width="84"
                    height="100"
                  />
                  <span>
                    <input
                      type="radio"
                      name="look"
                      checked={id === c.look}
                      onChange={() => {
                        const next = id as LifeCharacter["look"];
                        setFeedback(undefined);
                        setDraft((prev) => ({
                          ...prev,
                          character: {
                            ...prev.character,
                            look: next,
                            hair: isLifeHairForLook(next, prev.character.hair)
                              ? prev.character.hair
                              : defaultLifeHair(next),
                          },
                        }));
                      }}
                    />
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="life-creator-details">
            <label>
              Tên hiển thị
              <input
                required
                minLength={2}
                maxLength={28}
                value={c.name}
                onChange={(e) => update("name", e.currentTarget.value)}
              />
            </label>
            <label>
              Nghề nghiệp
              <select
                value={c.role}
                onChange={(e) =>
                  update("role", e.currentTarget.value as LifeCharacter["role"])
                }
              >
                <Options values={lifeRolesFor(c.destination)} />
              </select>
            </label>
            <label>
              Hoàn cảnh khởi đầu
              <select
                value={c.beginning}
                onChange={(e) =>
                  update(
                    "beginning",
                    e.currentTarget.value as LifeCharacter["beginning"],
                  )
                }
              >
                <Options values={lifeBeginnings} />
              </select>
            </label>
            <label>
              Mục tiêu
              <select
                value={c.goal}
                onChange={(e) =>
                  update("goal", e.currentTarget.value as LifeCharacter["goal"])
                }
              >
                <Options values={lifeGoals} />
              </select>
            </label>
          </div>
        </div>
        <LifeWardrobePreview
          look={c.look}
          hair={c.hair}
          outfit={c.outfit}
          onHairChange={(hair) => update("hair", hair)}
          onOutfitChange={(outfit) => update("outfit", outfit)}
        />
        <div className="life-creator-actions">
          {draft.revision > 0 && (
            <a
              className="life-preview-link"
              href={lifeEntryHref(c.destination, "walk", standard)}
            >
              {standard ? "Vào LingoTrip Life" : "Đi thử với nhân vật đã lưu"}
            </a>
          )}
          <button type="button" onClick={onBack}>
            {standard ? "Chơi chế độ Du lịch" : "Quay lại hồ sơ chuyến đi"}
          </button>
          <button type="submit" className="primary">
            {saving ? "Đang lưu…" : "Lưu nhân vật mới"}
          </button>
        </div>
      </div>
      {standard && (
        <Suspense fallback={null}>
          <LifeBackup
            key={c.destination + "-" + draft.revision}
            destination={c.destination}
          />
        </Suspense>
      )}
      {feedback && (
        <p role={feedback.error ? "alert" : "status"}>{feedback.text}</p>
      )}
    </form>
  );
}
