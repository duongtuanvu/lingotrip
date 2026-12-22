import { useRef, useState } from "react";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  completeLifeHotelTraining,
  getLifeHotelTrainingOffer,
  lifeHotelTrainingTarget,
} from "../../../packages/core/life-hotel-training.ts";
import {
  createLifeClock,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";
import { readLifeNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import type { LifeWalletEntry } from "../../../packages/core/life-wallet.ts";
import { hotelConversation } from "../../../packages/language/hotel-conversation.ts";
import { ConversationCard } from "./ConversationCard.tsx";
import { LifeHotelCheckoutWork } from "./LifeHotelCheckoutWork.tsx";
import { LifeHotelLateCheckout } from "./LifeHotelLateCheckout.tsx";
import { readHotelLateCheckout } from "./life-hotel-late-checkout.ts";
import { loadLifeClock, type LifeClockScope } from "./life-clock-storage.ts";
import { loadLifeWallet, writeLifeWallet } from "./life-wallet-storage.ts";

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};

const formatCny = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "CNY",
  currencyDisplay: "code",
});
const amount = (fen: number) => formatCny.format(fen / 100);

function readStartClock(scope: LifeClockScope) {
  const result = loadLifeClock(scope, storage);
  if (result.state === "saved") return result.clock;
  if (result.state === "empty") return createLifeClock(8 * 60);
}

export function hotelMemory(scope: LifeClockScope) {
  const wallet = loadLifeWallet(scope, storage);
  if (wallet.state !== "saved") return;
  return readLifeNpcMemory(
    { mode: "life", ...scope, npc: lifeHotelTrainingTarget.npc },
    wallet.inventory,
  );
}

type Wage = Extract<LifeWalletEntry, { kind: "wage" }>;

export function LifeHotelTraining({
  scope,
  role,
  onWalletChanged,
}: {
  scope: LifeClockScope;
  role: LifeCharacter["role"];
  onWalletChanged: () => void;
}) {
  const context = {
    mode: "life",
    destination: scope.destination,
    world: scope.world,
    npc: lifeHotelTrainingTarget.npc,
    role,
  };
  const [clock, setClock] = useState(() => readStartClock(scope));
  const [accepted, setAccepted] = useState<LifeClock>();
  const [receipt, setReceipt] = useState<Wage>();
  const [memory, setMemory] = useState(() => hotelMemory(scope));
  const [checkout, setCheckout] = useState(false);
  const [lateCheckout, setLateCheckout] = useState(false);
  const [needsWallet, setNeedsWallet] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const offer = getLifeHotelTrainingOffer(context, clock);
  const [alreadyPaid, setAlreadyPaid] = useState(() => {
    const snapshot = loadLifeWallet(scope, storage);
    return Boolean(
      offer &&
        snapshot.state === "saved" &&
        snapshot.inventory.applied.includes(`life-wage-${offer.shiftId}`),
    );
  });

  function accept() {
    const current = readStartClock(scope);
    setClock(current);
    const activeOffer = getLifeHotelTrainingOffer(context, current);
    if (!activeOffer) {
      setNotice("Ca thực hành không còn mở ở giờ hiện tại.");
      return;
    }
    const snapshot = loadLifeWallet(scope, storage);
    if (
      snapshot.state === "saved" &&
      snapshot.inventory.applied.includes(`life-wage-${activeOffer.shiftId}`)
    ) {
      setAlreadyPaid(true);
      return;
    }
    setAccepted(current);
    setNotice("");
  }

  function finish(choiceIds: readonly string[]) {
    const eligible = completeLifeHotelTraining(context, accepted, choiceIds);
    if (!eligible) return;
    if (!finished) {
      setReceipt(eligible);
      setNeedsWallet(loadLifeWallet(scope, storage).state === "empty");
    }
    return "Bạn đã hoàn thành buổi thực hành.";
  }

  async function openWallet() {
    if (!receipt || finished || !needsWallet || pending.current) return;
    pending.current = true;
    setClaiming(true);
    try {
      const result = await writeLifeWallet(
        scope,
        { kind: "initialize" },
        storage,
        navigator.locks,
      );
      // Another tab may have opened the same wallet while this one waited.
      if (
        result.state === "saved" ||
        (result.state === "changed" &&
          loadLifeWallet(scope, storage).state === "saved")
      ) {
        setNeedsWallet(false);
        setNotice("Ví Life đã sẵn sàng. Bạn có thể nhận tiền công.");
        onWalletChanged();
      } else {
        setNotice("Không mở được ví Life. Tiền công chưa được ghi.");
      }
    } finally {
      pending.current = false;
      setClaiming(false);
    }
  }

  async function claim() {
    if (!receipt || finished || pending.current) return;
    const snapshot = loadLifeWallet(scope, storage);
    if (snapshot.state !== "saved") {
      setNeedsWallet(snapshot.state === "empty");
      setNotice(
        snapshot.state === "empty"
          ? "Hãy mở ví Life ngay tại đây để nhận tiền công."
          : "Không đọc được ví Life. Tiền công chưa được ghi.",
      );
      return;
    }
    pending.current = true;
    setClaiming(true);
    setNotice("");
    try {
      const result = await writeLifeWallet(
        scope,
        {
          kind: "transact",
          expectedRevision: snapshot.revision,
          entry: receipt,
        },
        storage,
        navigator.locks,
      );
      if (result.state === "saved") {
        setFinished(true);
        setMemory(hotelMemory(scope));
        setNotice(`Đã nhận ${amount(receipt.amountFen)} vào ví Life.`);
        onWalletChanged();
      } else if (result.state === "rejected" && result.reason === "duplicate") {
        setFinished(true);
        setMemory(hotelMemory(scope));
        setNotice("Bạn đã nhận tiền công cho ca này.");
        onWalletChanged();
      } else if (result.state === "changed") {
        setNotice(
          "Ví Life vừa thay đổi. Hãy bấm nhận lại để dùng số dư mới nhất.",
        );
      } else {
        setNotice("Không thể ghi tiền công vào ví Life. Bạn có thể thử lại.");
      }
    } finally {
      pending.current = false;
      setClaiming(false);
    }
  }

  if (lateCheckout)
    return (
      <LifeHotelLateCheckout
        scope={{ ...scope, role }}
        storage={storage}
        at="wang"
      />
    );

  const lateCheckoutView = readHotelLateCheckout({ ...scope, role }, storage);
  if (checkout)
    return (
      <LifeHotelCheckoutWork
        scope={{ ...scope, role }}
        storage={storage}
        close={() => setCheckout(false)}
      />
    );

  return (
    <section aria-label="Thực hành tại quầy lễ tân">
      {memory && (
        <aside aria-label="Vương Lệ nhớ buổi thực hành">
          <p>
            <strong>Vương Lệ:</strong> Tôi nhớ bạn đã hoàn thành buổi thực hành
            ở quầy lễ tân. Khi nào rảnh, bạn có thể quay lại luyện thêm.
          </p>
        </aside>
      )}
      {memory && role === "hospitality" && (!accepted || finished) && (
        <button type="button" onClick={() => setCheckout(true)}>
          Làm ca trả phòng
        </button>
      )}
      {lateCheckoutView.state === "ready" && (!accepted || finished) && (
        <button type="button" onClick={() => setLateCheckout(true)}>
          Xử lý yêu cầu trả phòng muộn
        </button>
      )}
      {!accepted && alreadyPaid && <p>Bạn đã nhận tiền công cho ca này.</p>}
      {!accepted && offer && !alreadyPaid && (
        <>
          <p>
            Lễ tân Vương đang hướng dẫn bạn làm quen với ca làm. Trong bài tập,
            bạn đóng vai khách đến nhận phòng để luyện cách trao đổi bằng tiếng
            Trung.
          </p>
          <p>
            Bạn có thể nhận {amount(offer.amountFen)} tiền công trong game sau
            khi hoàn thành bài tập.
          </p>
          <button type="button" onClick={accept}>
            Nhận ca thực hành
          </button>
        </>
      )}
      {!accepted && !offer && (
        <p>
          {role !== "hospitality"
            ? "Ca thực hành này dành cho nhân viên dịch vụ."
            : !clock
              ? "Không đọc được đồng hồ Life để xác nhận giờ thực hành."
              : "Hiện không có ca thực hành. Hãy xem lịch Life để biết giờ ca tiếp theo."}
        </p>
      )}
      {accepted && (
        <ConversationCard
          scenario={hotelConversation}
          rankStop={{ world: scope.world, npc: lifeHotelTrainingTarget.npc }}
          npcLabel="Lễ tân Vương"
          onComplete={finish}
        />
      )}
      {receipt && !finished && (
        <>
          {needsWallet && <p>Mở ví Life để nhận tiền công của ca này.</p>}
          <button
            type="button"
            disabled={claiming}
            onClick={() => void (needsWallet ? openWallet() : claim())}
          >
            {needsWallet ? "Mở ví Life" : "Nhận tiền công"}
          </button>
        </>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
