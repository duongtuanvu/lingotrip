import { useLayoutEffect, useRef, useState } from "react";
import {
  lifeRoles,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";
import {
  inspectLifeCareerSwitch,
  saveLifeCareerSwitch,
  type LifeCareerSwitchView,
} from "./life-career-switch.ts";
import type { LifeRecord } from "./life-character-save.ts";

type Offer = Extract<LifeCareerSwitchView, { state: "ready" }>;
const messages = {
  locked: "Bạn chưa thể đổi nghề ở đây.",
  "unfinished-shift": "Bạn còn ca logistics chưa bàn giao.",
  unpaid: "Bạn còn tiền công logistics chưa lĩnh.",
  invalid: "Không thể kiểm tra hồ sơ đổi nghề. Tiến độ chưa thay đổi.",
  unavailable: "Hiện chưa thể lưu nghề mới. Bạn hãy thử lại sau.",
  changed: "Hồ sơ hoặc ca làm đã thay đổi. Bạn hãy mở lại để kiểm tra.",
} as const;

export function LifeStoryCareerSwitch({
  character,
  world,
  storage,
  enabled,
  canApply,
  onSwitched,
}: {
  character: LifeCharacter;
  world: string;
  storage: Pick<Storage, "getItem" | "setItem">;
  enabled: boolean;
  canApply: () => boolean;
  onSwitched: (record: LifeRecord) => void;
}) {
  const [offer, setOffer] = useState<Offer>();
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const epoch = useRef(0);
  const inFlight = useRef(false);
  const guard = useRef(canApply);
  const { destination, role } = character;

  useLayoutEffect(() => {
    guard.current = canApply;
  }, [canApply]);
  useLayoutEffect(() => {
    epoch.current++;
    inFlight.current = false;
    setOffer(undefined);
    setStatus("");
    setSaving(false);
    return () => {
      epoch.current++;
    };
  }, [destination, role, world, enabled, storage]);

  if (
    !enabled ||
    destination !== "china" ||
    world !== "dongcheng" ||
    (role !== "office" && role !== "logistics")
  )
    return null;

  const scope = { destination, world, storyPreview: true, fromRole: role };
  const open = () => {
    if (!guard.current() || inFlight.current) return;
    const view = inspectLifeCareerSwitch(scope, storage);
    if (view.state === "ready") {
      const saved = view.record.character;
      if (
        saved.name !== character.name ||
        saved.beginning !== character.beginning ||
        saved.look !== character.look
      ) {
        setStatus(messages.changed);
        return;
      }
    }
    setOffer(view.state === "ready" ? view : undefined);
    setStatus(view.state === "ready" ? "" : messages[view.state]);
  };
  const cancel = () => {
    epoch.current++;
    inFlight.current = false;
    setOffer(undefined);
    setSaving(false);
    setStatus("");
  };
  const confirm = async () => {
    if (!offer || inFlight.current || !guard.current()) return;
    const currentEpoch = ++epoch.current;
    const stillCurrent = () =>
      epoch.current === currentEpoch && inFlight.current && guard.current();
    inFlight.current = true;
    setSaving(true);
    const result = await saveLifeCareerSwitch(
      scope,
      offer.record.revision,
      offer.target,
      storage,
      navigator.locks,
      stillCurrent,
    );
    if (epoch.current !== currentEpoch) return;
    const current = stillCurrent();
    inFlight.current = false;
    setSaving(false);
    if (!current) return;
    setOffer(undefined);
    if (result.state === "saved") onSwitched(result.value);
    else setStatus(messages[result.state]);
  };

  return (
    <>
      {offer ? (
        <div className="life-story-edit" aria-busy={saving}>
          <p>Nghề hiện tại: {lifeRoles[offer.record.character.role]}.</p>
          <p>Nghề mới: {lifeRoles[offer.target]}.</p>
          <p>
            Bạn vẫn ở vị trí hiện tại. Ví, thời gian và tiến độ của các nghề
            trước vẫn được giữ nguyên.
          </p>
          <div className="life-story-edit-actions">
            <button
              type="button"
              disabled={saving}
              onClick={() => void confirm()}
            >
              Xác nhận đổi nghề
            </button>
            <button type="button" onClick={cancel}>
              Hủy đổi nghề
            </button>
          </div>
        </div>
      ) : (
        <button className="life-story-edit-button" type="button" onClick={open}>
          Đổi nghề
        </button>
      )}
      {status && <p role="status">{status}</p>}
    </>
  );
}
