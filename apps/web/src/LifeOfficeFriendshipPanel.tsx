import {
  lifeOfficeFriendshipCopy as copy,
  lifeOfficeFriendshipFolders,
  type LifeOfficeFriendshipFolderId,
} from "./life-office-friendship-copy.ts";
import type { LifeOfficeFriendshipAvailable } from "./life-office-friendship.ts";

export type OfficeFriendshipChoice =
  | { type: "accept" | "decline" | "deliver" }
  | { type: "prepare"; folderId: LifeOfficeFriendshipFolderId };
function OfficeLine({
  zh,
  pinyin,
  vi,
}: {
  zh: string;
  pinyin: string;
  vi: string;
}) {
  return (
    <p>
      <span lang="zh-Hans">{zh}</span> <span lang="zh-Latn">({pinyin})</span>
      <br />
      {vi}
    </p>
  );
}
export function LifeOfficeFriendshipPanel({
  state,
  atCabinet,
  busy,
  wrong,
  fresh,
  notice,
  act,
  onWork,
  onClose,
}: {
  state: LifeOfficeFriendshipAvailable["state"];
  atCabinet: boolean;
  busy: boolean;
  wrong: boolean;
  fresh: boolean;
  notice?: string;
  act: (choice: OfficeFriendshipChoice) => void;
  onWork: () => void;
  onClose: () => void;
}) {
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Giúp Lý Mai ở văn phòng"
      aria-busy={busy}
    >
      <h2>{atCabinet ? "Tủ hồ sơ" : "Giúp Lý Mai ở văn phòng"}</h2>
      {notice && <p role="status">{notice}</p>}
      {state === "offered" && !atCabinet && (
        <>
          <OfficeLine {...copy.request} />
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ type: "accept" })}
          >
            Giúp Lý Mai
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ type: "decline" })}
          >
            Để lúc khác
          </button>
        </>
      )}
      {state === "declined" && <OfficeLine {...copy.deferred} />}
      {state === "offered" && atCabinet && (
        <p>Bạn hãy hỏi Lý Mai nếu muốn giúp lấy hồ sơ.</p>
      )}
      {state === "accepted" &&
        (atCabinet ? (
          <>
            <p>Chọn đúng tập hồ sơ Lý Mai vừa nhờ bạn lấy.</p>
            {wrong && (
              <div role="status">
                <OfficeLine {...copy.missingFolder} />
              </div>
            )}
            {lifeOfficeFriendshipFolders.map((folder) => (
              <div key={folder.id}>
                <span lang="zh-Hans">{folder.zh}</span>{" "}
                <span lang="zh-Latn">({folder.pinyin})</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act({ type: "prepare", folderId: folder.id })}
                >
                  {folder.vi}
                </button>
              </div>
            ))}
          </>
        ) : (
          <OfficeLine {...copy.accept} />
        ))}
      {state === "ready" &&
        (atCabinet ? (
          <p>Bạn đã cầm tập biên bản. Hãy mang đến chỗ Lý Mai.</p>
        ) : (
          <>
            <OfficeLine {...copy.handoff} />
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ type: "deliver" })}
            >
              Trao hồ sơ
            </button>
          </>
        ))}
      {state === "completed" && (
        <OfficeLine {...(fresh ? copy.thanks : copy.memory)} />
      )}
      {!atCabinet && (
        <button type="button" disabled={busy} onClick={onWork}>
          Xem công việc
        </button>
      )}
      <button type="button" onClick={onClose}>
        Đóng
      </button>
    </section>
  );
}
