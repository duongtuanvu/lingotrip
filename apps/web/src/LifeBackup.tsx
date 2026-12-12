import { useRef, useState } from "react";
import {
  lifeDestinations,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import {
  lifeCharacterStorageKey,
  loadLifeCharacter,
} from "./life-character-save.ts";
import {
  archiveUnreadableProfile,
  exportLife,
  importLife,
  maxBackupBytes,
} from "./life-backup.ts";
import { lifeEntryHref } from "./life-entry.ts";

export function LifeBackup({ destination }: { destination: LifeDestination }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [profile] = useState(() => {
    try {
      const state = loadLifeCharacter(destination, window.localStorage).state;
      return {
        state,
        raw:
          state === "invalid"
            ? window.localStorage.getItem(lifeCharacterStorageKey(destination))
            : null,
      };
    } catch {
      return { state: "unavailable", raw: null };
    }
  });
  function download() {
    try {
      const text = exportLife(destination, window.localStorage);
      const url = URL.createObjectURL(
        new Blob([text], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "lingotrip-life-" + destination + ".json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setMessage(
        "Không thể xuất bản lưu. Hãy kiểm tra dữ liệu của nhân vật trên thiết bị này.",
      );
    }
  }
  async function restore() {
    const selected = file.current?.files?.[0];
    if (!selected || selected.size > maxBackupBytes) {
      setMessage("Chọn tệp JSON không quá 2 MB.");
      return;
    }
    setBusy(true);
    try {
      const result = await importLife(
        await selected.text(),
        destination,
        window.localStorage,
        navigator.locks,
      );
      if (result === "occupied")
        setMessage(
          "Thiết bị này đã có tiến độ tại điểm đến đã chọn. Dữ liệu cũ được giữ nguyên.",
        );
      else location.assign(lifeEntryHref(destination, "walk", true));
    } catch {
      setMessage(
        "Không thể nhập bản lưu. Kiểm tra điểm đến, tệp JSON và dung lượng trống.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function recover() {
    if (profile.raw === null) return;
    setBusy(true);
    try {
      if (
        await archiveUnreadableProfile(
          destination,
          profile.raw,
          window.localStorage,
          navigator.locks,
        )
      ) {
        location.assign(lifeEntryHref(destination, "create", true));
        return;
      }
      setMessage(
        "Hồ sơ đã thay đổi hoặc dùng phiên bản khác. Hãy tải lại trang và kiểm tra phiên bản game.",
      );
    } catch {
      setMessage("Không thể lưu bản cũ. Hãy kiểm tra dung lượng trống.");
    } finally {
      setBusy(false);
    }
  }
  if (profile.state === "unavailable")
    return <p>Trình duyệt không cho phép đọc bản lưu trên thiết bị.</p>;
  return (
    <details className="life-backup" open={profile.state === "invalid"}>
      <summary>
        {profile.state === "invalid"
          ? "Không đọc được hồ sơ. Xem cách khôi phục"
          : "Sao lưu và chuyển thiết bị"}{" "}
        · {lifeDestinations[destination].label}
      </summary>
      {profile.state === "invalid" ? (
        <>
          <p>
            Giữ một bản hồ sơ lỗi trên thiết bị và tạo lại nhân vật. Vị trí, ví
            và tiến độ cũ vẫn được giữ.
          </p>
          <button type="button" disabled={busy} onClick={recover}>
            Lưu riêng hồ sơ lỗi và tạo lại
          </button>
        </>
      ) : profile.state === "saved" ? (
        <>
          <p>
            Tệp chứa tên nhân vật, ghi chú và tiến độ Life đã lưu tại điểm đến
            này. Hãy giữ tệp riêng và chỉ nhập trên thiết bị chưa có tiến độ.
          </p>
          <button type="button" onClick={download}>
            Tải bản lưu Life
          </button>
        </>
      ) : (
        <>
          <p>
            Để chuyển thiết bị, hãy chọn bản lưu Life của bạn trước khi tạo nhân
            vật mới. Chỉ nhập tệp từ thiết bị bạn tin cậy.
          </p>
          <label>
            Chọn bản lưu Life
            <input
              type="file"
              accept=".json,application/json"
              disabled={busy}
              ref={file}
            />
          </label>
          <button type="button" disabled={busy} onClick={restore}>
            Nhập bản lưu và vào game
          </button>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </details>
  );
}
