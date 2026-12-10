import {
  officeShiftAvailability,
  officeShiftCompletion,
  officeShiftReports,
  officeShiftRequest,
  officeShiftRooms,
  officeShiftTargets,
  officeShiftTimes,
  type OfficeShiftAction,
  type OfficeShiftStage,
} from "../../../packages/core/life-office-shift.ts";

type Phrase = { zh: string; pinyin: string; vi: string };

function PhraseLines({
  phrase,
  reveal = true,
}: {
  phrase: Phrase;
  reveal?: boolean;
}) {
  return (
    <>
      <span lang="zh-CN">{phrase.zh}</span>
      <br />
      <span lang="zh-Latn">{phrase.pinyin}</span>
      {reveal && (
        <>
          <br />
          <span lang="vi">{phrase.vi}</span>
        </>
      )}
    </>
  );
}

export function LifeOfficeShiftPanel({
  at,
  stage,
  feedback,
  onAction,
  onClose,
  onConflict,
}: {
  at: typeof officeShiftTargets.board | typeof officeShiftTargets.coworker;
  stage: OfficeShiftStage;
  feedback?: string;
  onAction: (action: OfficeShiftAction) => void;
  onClose: () => void;
  onConflict: () => void;
}) {
  const isBoard = at === officeShiftTargets.board;
  const title = isBoard ? "Bảng lịch phòng họp" : "Lý Mai";
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      {isBoard ? (
        stage === "available" ? (
          <p>Bạn hãy gặp Lý Mai để biết cần đặt phòng cho cuộc họp nào.</p>
        ) : stage === "requested" ? (
          <button
            type="button"
            onClick={() => onAction({ at, type: "read-board" })}
          >
            Xem lịch phòng họp
          </button>
        ) : stage === "board-read" ? (
          <>
            <p>
              Lý Mai muốn dời cuộc họp sang 16:00. Bạn hãy chọn một phòng còn
              trống vào giờ đó.
            </p>
            <table>
              <caption>Lịch phòng họp hôm nay</caption>
              <thead>
                <tr>
                  <th scope="col">Phòng họp</th>
                  {officeShiftTimes.map((time) => (
                    <th key={time.id} scope="col">
                      <PhraseLines phrase={time} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {officeShiftRooms.map((room) => (
                  <tr key={room.id}>
                    <th scope="row">
                      <PhraseLines phrase={room} />
                    </th>
                    {officeShiftTimes.map((time) => {
                      const label =
                        officeShiftAvailability(room.id, time.id) ===
                        "available"
                          ? "Còn trống"
                          : "Đã có người đặt";
                      return (
                        <td key={time.id}>
                          <button
                            type="button"
                            aria-label={`Chọn phòng họp ${room.id} lúc ${time.id}: ${label.toLocaleLowerCase("vi")}`}
                            onClick={() =>
                              onAction({
                                at,
                                type: "book",
                                room: room.id,
                                time: time.id,
                              })
                            }
                          >
                            {label}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p>
            Phòng họp 302 đã được đặt cho khung giờ 16:00.
            {stage === "booked" && " Bạn hãy báo lại cho Lý Mai."}
          </p>
        )
      ) : stage === "available" ? (
        <>
          <p>
            <PhraseLines phrase={officeShiftRequest} />
          </p>
          <button
            type="button"
            onClick={() => onAction({ at, type: "receive" })}
          >
            Nhận yêu cầu dời cuộc họp
          </button>
        </>
      ) : stage === "booked" ? (
        <>
          <p>
            Bạn hãy chọn câu tiếng Trung báo đúng giờ họp mới và số phòng mà bạn
            đã đặt.
          </p>
          <ul>
            {[
              officeShiftReports[1],
              officeShiftReports[0],
              officeShiftReports[2],
            ].map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() =>
                    onAction({ at, type: "report", choice: option.id })
                  }
                >
                  <PhraseLines phrase={option} reveal={false} />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : stage === "completed" ? (
        <>
          <p>
            <PhraseLines phrase={officeShiftReports[0]} />
          </p>
          <p>
            <PhraseLines phrase={officeShiftCompletion} />
          </p>
          <button type="button" onClick={onConflict}>
            Xử lý trùng lịch phòng họp
          </button>
        </>
      ) : (
        <p>Bạn hãy đến bảng lịch để đặt một phòng họp còn trống lúc 16:00.</p>
      )}
      {feedback && <p role="status">{feedback}</p>}
      <button type="button" onClick={onClose}>
        Quay lại văn phòng
      </button>
    </section>
  );
}
