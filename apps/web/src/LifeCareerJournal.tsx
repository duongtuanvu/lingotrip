import { useEffect, useState } from "react";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import { readLifeCareerJournal } from "./life-career-journal.ts";

const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
};
const labels = {
  "not-started": "Chưa ghi nhận",
  available: "Có thể bắt đầu",
  "in-progress": "Đang thực hiện",
  completed: "Đã hoàn thành",
} as const;

export function LifeCareerJournal({
  destination,
  role,
  refreshToken,
  showEmpty = false,
}: Pick<LifeCharacter, "destination" | "role"> & {
  refreshToken?: number;
  showEmpty?: boolean;
}) {
  const load = () =>
    readLifeCareerJournal({ destination, role }, browserStorage);
  const [snapshot, setRecord] = useState(() => ({
    destination,
    role,
    record: load(),
  }));
  const { record } = snapshot;
  useEffect(() => {
    const refresh = () =>
      setRecord({
        destination,
        role,
        record: readLifeCareerJournal({ destination, role }, browserStorage),
      });
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith("lingotrip:life:"))
        refresh();
    };
    refresh();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", refresh);
    };
  }, [destination, role, refreshToken]);
  if (snapshot.destination !== destination || snapshot.role !== role)
    return null;
  if (record.state === "hidden")
    return showEmpty ? (
      <p>Nơi này chưa có nhật ký nghề cho nhân vật của bạn.</p>
    ) : null;
  return (
    <section aria-label="Nhật ký nghề Life">
      <details
        onToggle={(event) =>
          event.currentTarget.open &&
          setRecord({ destination, role, record: load() })
        }
      >
        <summary>Nhật ký nghề</summary>
        <p>
          <strong>{record.title}</strong>
        </p>
        {record.state === "unavailable" ? (
          <p role="status">
            Không đọc được nhật ký nghề. Dữ liệu cũ được giữ nguyên.
          </p>
        ) : (
          <>
            <p>{labels[record.state]}</p>
            <p>{record.detail}</p>
            {record.day !== undefined && (
              <p>Ngày nhận yêu cầu: {record.day}.</p>
            )}
            {record.next && <p>{record.next}</p>}
          </>
        )}
      </details>
    </section>
  );
}
