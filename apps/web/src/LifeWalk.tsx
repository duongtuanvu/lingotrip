import { resolveLifeFeatures } from "./life-features.ts";
import {
  lifeHomeDecorSlots,
  type LifeHomeDecorSlot,
} from "../../../packages/core/life-home-decor.ts";
import {
  homePlantPrice,
  readHomePlant,
} from "../../../packages/core/life-home-plant-ownership.ts";
import {
  homeLaundry,
  quoteHomeLaundry,
  type HomeLaundryQuote,
} from "../../../packages/core/life-apartment-laundry.ts";
import {
  homeCareActions,
  quoteHomeCare,
  type HomeCareAction,
  type HomeCareQuote,
} from "../../../packages/core/life-apartment-care.ts";
import {
  lifeOutfits,
  lifeWardrobeChoices,
  type LifeOutfit,
} from "../../../packages/core/life-wardrobe.ts";
import { readApartmentLease } from "../../../packages/core/life-apartment-lease.ts";
import { readLifeHomeMeal } from "../../../packages/core/life-home-meal.ts";
import { tomatoEggSupper } from "../../../packages/core/life-home-recipe.ts";
import {
  planLifeHomeCleaning,
  type HomeCleaningTerms,
} from "../../../packages/core/life-home-cleaning.ts";
import {
  homeSofaRepair,
  inspectHomeSofaRepair,
  type HomeSofaRepairQuote,
} from "../../../packages/core/life-home-sofa-repair.ts";
import { LifeActionDock } from "./LifeActionDock.tsx";
import { LifeHudMap } from "./LifeHudMap.tsx";
import { LifeHudQuest } from "./LifeHudQuest.tsx";
import { LifeHudTools, type LifeHudTool } from "./LifeHudTools.tsx";
import "./life-game-hud.css";
import { LifeHomeMealPanel } from "./LifeHomeMealPanel.tsx";
import { LifeStationDepartureSign } from "./LifeStationDepartureSign.tsx";
import { LifeTransitRecoveryPanel } from "./LifeTransitRecoveryPanel.tsx";
import {
  missedDepartureTargets,
  type MissedDepartureAction,
  type readMissedDeparture,
} from "../../../packages/core/life-transit-missed-departure.ts";
import {
  commitLifeTransitRecovery,
  lifeTransitRecoveryKey,
  viewLifeTransitRecovery,
} from "./life-transit-recovery-session.ts";
import type { LifeStationDeparture } from "../../../packages/core/life-station-departures.ts";
import { LifeConvenienceHoursSign } from "./LifeConvenienceHoursSign.tsx";
import type { LifePlaceHoursDisplay } from "../../../packages/core/life-place-hours.ts";
import {
  LifeAirportOverheard,
  type AirportConversationView,
} from "./LifeAirportOverheard.tsx";
import {
  findLifeShiftBoundary,
  type LifeShiftBoundary,
} from "../../../packages/core/life-shift-boundary.ts";
import { LifeNpcSchedulePanel } from "./LifeNpcSchedulePanel.tsx";
import {
  lifeNpcScheduleProfiles,
  readLifeNpcSchedule,
} from "../../../packages/core/life-npc-schedule.ts";
import { useLifeClockPreview } from "./use-life-clock-preview.ts";
import {
  readLifeDayPhase,
  type LifeClockRate,
} from "../../../packages/core/life-clock-policy.ts";
import { LifeCharacterCreator } from "./LifeCharacterCreator.tsx";
import { lifeEntryHref, travelEntryHref } from "./life-entry.ts";
import {
  useCallback,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { lifeHome, lifeWorldById } from "../../../packages/core/life-worlds.ts";
import { fresh, type Profile } from "../../../packages/core/profile.ts";
import {
  lifeDestinations,
  lifeRoles,
  type LifeDestination,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";
import {
  advanceLifeClock,
  createLifeClock,
  readLifeCalendar,
  type LifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  loadLifeClock,
  saveLifeClock,
  type LifeClockScope,
} from "./life-clock-storage.ts";
import { resolveLifeStart } from "../../../packages/core/life-start-scenario.ts";
import {
  lifeCharacterStorageKey,
  loadLifeCharacter,
} from "./life-character-save.ts";
import { resolveLifeWalkArt } from "./life-walk-appearance.ts";
import { openLifeWalk, persistLifeWalk } from "./life-walk-save.ts";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import { LifeBistroPanel, LifeCafePanel } from "./LifeCafePanel.tsx";
import { LifePhone } from "./LifePhone.tsx";
import { LifeStoryPlan } from "./LifeStoryPlan.tsx";
import { getLifeLogisticsShiftWait } from "../../../packages/core/life-logistics-shift-wait.ts";
import { LifeOfficeStoryReview } from "./LifeOfficeStoryReview.tsx";
import {
  commitOfficeStoryReview,
  inspectOfficeStoryReview,
  type OfficeStoryReviewView,
} from "./life-office-story-review-storage.ts";
import {
  officeStoryReviewTargets,
  type OfficeStoryAction,
} from "../../../packages/core/life-office-story-review.ts";

import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import {
  LifeOfficeFriendshipPanel,
  type OfficeFriendshipChoice,
} from "./LifeOfficeFriendshipPanel.tsx";
import { lifeOfficeFriendshipFixture } from "./life-office-friendship-copy.ts";
import {
  readLifeOfficeFriendship,
  writeLifeOfficeFriendship,
  type LifeOfficeFriendshipAvailable,
} from "./life-office-friendship.ts";
import type { LifeHomeCheckinPresence } from "./life-home-checkin.ts";
import {
  LifeSunBirthdayPanel,
  type SunBirthdayPanelAction,
  type SunBirthdayStage,
  type SunBirthdayTarget,
} from "./LifeSunBirthdayPanel.tsx";
import {
  lifeSunBirthday,
  readLifeSunBirthday,
  writeLifeSunBirthday,
} from "./life-sun-birthday.ts";
import { LifeBadmintonPanel } from "./LifeBadmintonPanel.tsx";
import { lifeBadmintonCourt } from "./life-beihai-badminton-court.ts";
import {
  isLifeBadmintonOpen,
  lifeBadmintonReturnSide,
  returnLifeBadminton,
  restLifeBadminton,
  startLifeBadminton,
  type LifeBadmintonSession,
} from "./life-beihai-badminton.ts";
import {
  loadLifeBistroVisit,
  writeLifeBistroVisit,
  type LifeBistroIntent,
  type LifeBistroTarget,
} from "./life-bistro-visit-storage.ts";
import {
  lifeBistroScope,
  isLifeBistroOpen,
  lifeBistroVisitStorageKey,
  type LifeBistroVisit,
  type LifeBistroVisitAction,
  type LifeBistroBill,
} from "./life-bistro-visit.ts";
import {
  loadLifeCafeVisit,
  writeLifeCafeVisit,
  type LifeCafeIntent,
  type LifeCafeTarget,
} from "./life-cafe-visit-storage.ts";
import {
  lifeCafeScope,
  isLifeCafeEveningOpen,
  lifeCafeVisitStorageKey,
  type LifeCafeVisit,
  type LifeCafeVisitAction,
  type LifeCafeBill,
} from "./life-cafe-visit.ts";
import type { createGame } from "./scene.ts";
import { LifeObjectCard } from "./LifeObjectCard.tsx";
import type { Entity } from "../../../packages/core/world.ts";
import { experiences } from "../../../packages/core/experiences.ts";
import {
  lifeRestaurantSplitKey,
  restaurantSplitCompanion,
  restaurantSplitLines,
  type LifeRestaurantSplit,
} from "./life-restaurant-split.ts";
import {
  readRestaurantSplitDecision,
  readRestaurantSplitOffer,
  readRestaurantSplitReceipt,
  writeRestaurantSplitDecision,
} from "./life-restaurant-split-storage.ts";
import { RestaurantMealDock } from "./RestaurantMealDock.tsx";
import { restaurantMealOverlay } from "./restaurant-meal-overlay.ts";
import {
  type RestaurantMealAction,
  type RestaurantMealBill,
} from "./restaurant-meal.ts";
import {
  lifeRestaurantDiningScope,
  lifeRestaurantDiningStorageKey,
  type LifeRestaurantVisit,
} from "./life-restaurant-dining.ts";
import {
  loadLifeRestaurantDining,
  writeLifeRestaurantDining,
  type LifeRestaurantDiningIntent,
} from "./life-restaurant-dining-storage.ts";
import {
  readRestaurantInvitation,
  restaurantInvitationKey,
} from "./life-restaurant-invitation-storage.ts";
import {
  answerLifeRestaurantCompanionDialogue,
  companionDinnerDialogue,
  showLifeRestaurantCompanionDialogue,
  type LifeRestaurantCompanionDialogueProof,
  type LifeRestaurantCompanionPresence,
} from "./life-restaurant-companion-memory.ts";
import {
  readRestaurantCompanionMemory,
  writeRestaurantCompanionMemory,
} from "./life-restaurant-companion-memory-storage.ts";
import type { PilotSeatId } from "./restaurant-seat.ts";
import {
  beihaiWeekend,
  type BeihaiWeekendAction,
} from "../../../packages/core/life-beihai-weekend.ts";
import { LifeBeihaiWeekendPanel } from "./LifeBeihaiWeekendPanel.tsx";
import {
  commitLifeBeihaiWeekend,
  inspectLifeBeihaiWeekend,
  lifeBeihaiWeekendStorageKey,
  type LifeBeihaiWeekendView,
} from "./life-beihai-weekend-session.ts";
import { lifeRainCard } from "../../../packages/core/life-rain-route-card.ts";
import { lifeRainRouteReading } from "../../../packages/language/life-rain-route-card.ts";
import {
  commitLifeRainCardSession,
  lifeRainCardSessionKey,
  type LifeRainCardIntent,
} from "./life-rain-card-session.ts";
import { LifeRainCardPanel } from "./LifeRainCardPanel.tsx";
import { lifeHotelTrainingTarget } from "../../../packages/core/life-hotel-training.ts";
import { readLifeSchedule } from "../../../packages/core/life-schedule.ts";
import { hotelMemory, LifeHotelTraining } from "./LifeHotelTraining.tsx";
import { LifeHotelLateCheckout } from "./LifeHotelLateCheckout.tsx";
import { readHotelLateCheckout } from "./life-hotel-late-checkout.ts";
import { lateCheckoutTargets } from "../../../packages/core/life-hotel-late-checkout.ts";
import { LifeSchedulePanel } from "./LifeSchedulePanel.tsx";
import { LifeWalletPanel } from "./LifeWalletPanel.tsx";
import type { LifeApartmentRenewalPresence } from "./life-wallet-storage.ts";
import {
  LifeLodgingPanel,
  type LifeLodgingPanelStatus,
} from "./LifeLodgingPanel.tsx";
import {
  inspectLifeStay,
  submitLifeStay,
  type LifeStayMode,
} from "./life-lodging-actions.ts";
import type {
  LifeLodgingOffer,
  LifeLodgingPlan,
} from "../../../packages/core/life-lodging.ts";
import {
  LifeWaterCheckout,
  type LifeWaterCheckoutStatus,
} from "./LifeWaterCheckout.tsx";
import {
  loadLifeWallet,
  writeLifeWallet,
  writeLifeHomeMeal,
  writeLifeHomeCleaning,
  writeLifeHomeSofaRepair,
  writeLifeHomeOutfit,
  writeLifeHomeCare,
  writeLifeHomeLaundry,
  writeLifeHomePlant,
  type LifeHomeMealPresence,
  type LifeFoodPaymentPresence,
} from "./life-wallet-storage.ts";
import { LifeMarketFoodPanel } from "./LifeMarketFoodPanel.tsx";
import { LifeMarketMixedPanel } from "./LifeMarketMixedPanel.tsx";
import {
  emptyLifeMarketMixedCart,
  advanceLifeMarketMixedCart,
  quoteLifeMarketMixedCart,
  atLifeMarketMixedStation,
  type LifeMarketMixedCart,
} from "./life-market-mixed-cart.ts";
import type { LifeFoodBasketV2Quote } from "../../../packages/core/life-food-basket-v2.ts";
import type { LifeFoodBasketV4Quote } from "../../../packages/core/life-food-basket-v4.ts";
import {
  readLifeFoodReceiptV4,
  type LifeFoodReceiptV4,
} from "../../../packages/core/life-food-purchase-v4.ts";
import type { LifeFoodBasketV3Quote } from "../../../packages/core/life-food-basket-v3.ts";
import {
  readLifeFoodReceiptV3,
  type LifeFoodReceiptV3,
} from "../../../packages/core/life-food-purchase-v3.ts";
import {
  readLifeFoodReceiptV2,
  type LifeFoodReceiptV2,
} from "../../../packages/core/life-food-purchase-v2.ts";
import {
  atLifeMarketFoodStation,
  advanceLifeMarketFoodCart,
  emptyLifeMarketFoodCart,
  quoteLifeMarketFoodCart,
  type LifeMarketFoodCart,
} from "./life-market-food-cart.ts";
import type { LifeFoodBasketQuote } from "../../../packages/core/life-food-basket.ts";
import {
  readLifeFoodReceipt,
  type LifeFoodReceipt,
} from "../../../packages/core/life-food-purchase.ts";

type BananaFoodTarget =
  | "fruit-crate"
  | "market-scale"
  | "packing-station"
  | "sun";
type MarketFoodTarget =
  | BananaFoodTarget
  | "vegetable-crate"
  | "dry-goods"
  | "aromatics"
  | "market-egg-tray"
  | "market-meat-case";
const marketFoodTargets = new Set<string>([
  "fruit-crate",
  "market-scale",
  "packing-station",
  "sun",
  "vegetable-crate",
  "dry-goods",
  "aromatics",
  "market-egg-tray",
  "market-meat-case",
]);
const foodShelfProduct = {
  "fruit-crate": "banana",
  "vegetable-crate": "tomato",
  "dry-goods": "rice",
  aromatics: "garlic",
  "market-egg-tray": "egg",
  "market-meat-case": "chicken-pack",
} as const;
type MarketFoodOptions =
  | {
      mixed: false;
      at: BananaFoodTarget;
      cart: LifeMarketFoodCart;
      quote?: LifeFoodBasketQuote;
      receipt?: LifeFoodReceipt;
    }
  | {
      mixed: true;
      at: MarketFoodTarget;
      cart: LifeMarketMixedCart;
      quote?:
        | LifeFoodBasketQuote
        | LifeFoodBasketV2Quote
        | LifeFoodBasketV3Quote
        | LifeFoodBasketV4Quote;
      receipt?:
        | LifeFoodReceipt
        | LifeFoodReceiptV2
        | LifeFoodReceiptV3
        | LifeFoodReceiptV4;
    };
function isBananaFoodTarget(
  target: MarketFoodTarget,
): target is BananaFoodTarget {
  return (
    target === "fruit-crate" ||
    target === "market-scale" ||
    target === "packing-station" ||
    target === "sun"
  );
}
function isFoodShelf(
  target: MarketFoodTarget,
): target is keyof typeof foodShelfProduct {
  return Object.hasOwn(foodShelfProduct, target);
}

import {
  getLifeWaterQuote,
  readLifeWaterReceipt,
  type LifeWaterQuote,
} from "../../../packages/core/life-water-purchase.ts";
import {
  acknowledgeHotelNote,
  findHotelNote,
  hotelNoteTarget,
} from "./life-hotel-note.ts";
import { usesLayeredDongcheng } from "./dongcheng-street.ts";
import {
  LifeApartmentPanel,
  type ApartmentPanelMode,
} from "./LifeApartmentPanel.tsx";
import {
  logisticsTargets,
  type LogisticsSpot,
  type LogisticsProduct,
} from "../../../packages/core/life-logistics-shift.ts";
import {
  loadMarketAppointment,
  marketAppointmentKey,
  type MarketMeetingPresence,
} from "./life-market-appointment-storage.ts";
import {
  readLifeWeather,
  type LifeWeatherCondition,
} from "../../../packages/core/life-weather.ts";
import { WorldAmbience } from "./WorldAmbience.tsx";
import { LifeLogisticsPanel } from "./LifeLogisticsPanel.tsx";
import type { LifeSunBirthdayPresence } from "./life-sun-birthday.ts";
import { LifeMarketUrgentPanel } from "./LifeMarketUrgentPanel.tsx";
import { marketUrgent } from "../../../packages/core/life-market-urgent.ts";
import {
  commitLifeMarketUrgent,
  inspectLifeMarketUrgent,
  lifeMarketUrgentKey,
  type MarketUrgentIntent,
  type MarketUrgentPanelView,
} from "./life-market-urgent-session.ts";
import {
  inspectLogistics,
  legacyLogisticsKey,
  logisticsKey,
} from "./life-logistics-storage.ts";
import {
  retailTargets,
  type RetailSpot,
} from "../../../packages/core/life-retail.ts";
import { LifeRetailRefusal } from "./LifeRetailRefusal.tsx";
import { readRetailRefusal } from "./life-retail-refusal-storage.ts";
import { LifeRetailPanel } from "./LifeRetailPanel.tsx";
import {
  restaurantWorkTargets,
  type RestaurantWorkSpot,
} from "../../../packages/core/life-restaurant-work.ts";
import { LifeRestaurantWorkPanel } from "./LifeRestaurantWorkPanel.tsx";
import { LifeStudentClassroomPanel } from "./LifeStudentClassroomPanel.tsx";
import { readStudentClassroom } from "./life-student-classroom-storage.ts";
import {
  studentClassroomTargets,
  type StudentClassroomAction,
} from "../../../packages/core/life-student-classroom.ts";
import { LifeStudentOrientation } from "./LifeStudentOrientation.tsx";
import {
  studentOrientationTargets,
  type StudentOrientationAction,
} from "../../../packages/core/life-student-orientation.ts";
import { LifeCareerJournal } from "./LifeCareerJournal.tsx";
import { LifeOfficeConflictPanel } from "./LifeOfficeConflictPanel.tsx";
import { readOfficeConflict } from "./life-office-conflict-storage.ts";
import { LifeOfficeShift } from "./LifeOfficeShift.tsx";
import { LifeFactoryQuarantine } from "./LifeFactoryQuarantine.tsx";
import {
  factoryQuarantineKey,
  readFactoryQuarantine,
} from "./life-factory-quarantine-storage.ts";
import {
  factoryQuarantineTargets,
  type FactoryQuarantineAction,
  type FactoryQuarantineRecord,
} from "../../../packages/core/life-factory-quarantine.ts";
import { LifeFactoryQuality } from "./LifeFactoryQuality.tsx";
import {
  factoryQualityTargets,
  type FactoryQualityAction,
} from "../../../packages/core/life-factory-quality.ts";
import {
  officeShiftTargets,
  type OfficeShiftAction,
} from "../../../packages/core/life-office-shift.ts";
import { LifeLogisticsDestinationPanel } from "./LifeLogisticsDestinationPanel.tsx";
import { inspectLogisticsDestination } from "./life-logistics-destination-storage.ts";
import {
  logisticsDestinationTargets,
  nearLogisticsDestinationCart,
  type LogisticsDestinationAction,
} from "../../../packages/core/life-logistics-destination.ts";
import "./life-walk.css";

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};

const waitMinutes = 15;
const weekdayLabel: Record<LifeCalendar["weekday"], string> = {
  monday: "Thứ hai",
  tuesday: "Thứ ba",
  wednesday: "Thứ tư",
  thursday: "Thứ năm",
  friday: "Thứ sáu",
  saturday: "Thứ bảy",
  sunday: "Chủ nhật",
};

function LifeWalkClock({
  scope,
  ready,
  role,
  refreshToken,
  onClockChanged,
  preview,
  suspended,
  inClockMenu,
  previewEpoch,
}: {
  scope: LifeClockScope;
  ready: boolean;
  refreshToken: number;
  onClockChanged: () => void;
  preview: boolean;
  suspended: boolean;
  inClockMenu: boolean;
  previewEpoch: { current: number };
  role: LifeCharacter["role"];
}) {
  const [record, setRecord] = useState(() => loadLifeClock(scope, storage));
  const { destination, world } = scope;
  useEffect(() => {
    const sync = () =>
      setRecord(loadLifeClock({ destination, world }, storage));
    sync();
    function changes(event: StorageEvent) {
      if (
        event.key === null ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        sync();
    }
    window.addEventListener("storage", changes);
    return () => window.removeEventListener("storage", changes);
  }, [destination, world, refreshToken]);
  const [waiting, setWaiting] = useState(false);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState<LifeClockRate>("normal");
  const [waitWarning, setWaitWarning] = useState<{
    expected: number | null;
    world: string;
    minutes: number;
    boundary: LifeShiftBoundary;
  }>();
  const [autoBoundary, setAutoBoundary] = useState<LifeShiftBoundary>();
  const allowAutomaticBoundary = useRef<number | undefined>(undefined);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const valid = record.state === "empty" || record.state === "saved";
  const locks = navigator.locks;
  const clock =
    record.state === "saved" ? record.clock : createLifeClock(8 * 60);
  const calendar = valid ? readLifeCalendar(clock) : undefined;
  const npcProfile = preview
    ? lifeNpcScheduleProfiles.find((npc) => npc.world === world)
    : undefined;
  const pad = (number: number) => String(number).padStart(2, "0");
  const problem =
    record.state === "invalid"
      ? "Không đọc được bản lưu đồng hồ. Dữ liệu cũ được giữ nguyên."
      : record.state === "unavailable" || !locks
        ? "Trình duyệt không thể lưu đồng hồ trên thiết bị này."
        : "";
  const canAdvance = (minutes: number) =>
    clock.elapsedMinutes <= Number.MAX_SAFE_INTEGER - minutes;
  const logisticsWait = preview && role === "logistics";
  const schedule =
    valid && (role === "hospitality" || (preview && role === "factory"))
      ? readLifeSchedule(role, clock)
      : undefined;
  const nextShift =
    logisticsWait && valid
      ? getLifeLogisticsShiftWait(clock)
      : schedule && schedule.dayStatus !== "active"
        ? schedule.minutesUntilNext
        : 0;
  const logisticsWaitBlocked =
    logisticsWait &&
    ((suspended && !inClockMenu) || running || Boolean(waitWarning));

  useLifeClockPreview({
    scope,
    enabled: preview && running && ready && valid,
    suspended,
    rate,
    epoch: previewEpoch,
    manualPending: pending,
    storage,
    onCommit: (result) => {
      setRecord(result);
      if (result.state === "saved") onClockChanged();
    },
    onError: () => setRunning(false),
    beforeAdvance: (current, minutes) => {
      const boundary = findLifeShiftBoundary(role, current, minutes);
      if (
        boundary?.kind !== "end" ||
        allowAutomaticBoundary.current === boundary.atElapsedMinutes
      )
        return true;
      previewEpoch.current++;
      setAutoBoundary(boundary);
      setRunning(false);
      return false;
    },
  });

  async function wait(minutes: number, confirmed = false) {
    if (!ready || !valid || !locks || pending.current || !canAdvance(minutes))
      return;
    const expected = record.state === "saved" ? clock.elapsedMinutes : null;
    if (confirmed) {
      if (
        !waitWarning ||
        waitWarning.expected !== expected ||
        waitWarning.world !== world ||
        waitWarning.minutes !== minutes
      ) {
        setWaitWarning(undefined);
        setNotice("Giờ hoặc khu vực đã đổi. Hãy chọn lại thời gian chờ.");
        return;
      }
      setWaitWarning(undefined);
    } else if (preview) {
      const boundary = findLifeShiftBoundary(role, clock, minutes);
      if (
        boundary &&
        (boundary.kind === "end" || boundary.skipsEntireSession)
      ) {
        previewEpoch.current++;
        setRunning(false);
        setWaitWarning({ expected, world, minutes, boundary });
        return;
      }
    }
    pending.current = true;
    previewEpoch.current++;
    setWaiting(true);
    setNotice("");
    try {
      const result = await saveLifeClock(
        scope,
        advanceLifeClock(clock, minutes),
        expected,
        storage,
        locks,
      );
      if (result.state === "changed") {
        setRecord(loadLifeClock(scope, storage));
        setNotice(
          "Đồng hồ đã thay đổi ở tab khác. Hãy thử lại nếu bạn vẫn muốn chờ.",
        );
      } else if (result.state === "unavailable") {
        setNotice("Không lưu được thời gian chờ. Đồng hồ chưa thay đổi.");
      } else {
        setRecord(result);
        if (result.state === "saved") {
          setAutoBoundary(undefined);
          onClockChanged();
        }
      }
    } finally {
      pending.current = false;
      setWaiting(false);
    }
  }

  return (
    <section className="life-walk-clock" aria-label="Đồng hồ trong game">
      <output aria-label="Thời gian trong game">
        {calendar
          ? `Tuần ${calendar.week} · Ngày ${calendar.day} · ${weekdayLabel[calendar.weekday]} · ${pad(calendar.hour)}:${pad(calendar.minute)}`
          : "Chưa đọc được giờ trong game."}
      </output>
      <button
        type="button"
        disabled={
          !ready || !valid || !locks || waiting || !canAdvance(waitMinutes)
        }
        onClick={() => void wait(waitMinutes)}
      >
        Chờ 15 phút
      </button>
      {nextShift > waitMinutes && (
        <button
          type="button"
          disabled={
            !ready ||
            !locks ||
            waiting ||
            logisticsWaitBlocked ||
            !canAdvance(nextShift)
          }
          onClick={() => {
            if (!logisticsWaitBlocked) void wait(nextShift);
          }}
        >
          Chờ đến ca làm tiếp theo
        </button>
      )}
      {preview && waitWarning && (
        <div role="group" aria-label="Chờ qua mốc ca">
          <p>
            {waitWarning.boundary.skipsEntireSession
              ? "Khoảng chờ này sẽ bỏ qua cả một ca."
              : "Khoảng chờ này sẽ làm kết thúc ca đang diễn ra."}
          </p>
          <button
            type="button"
            onClick={() => void wait(waitWarning.minutes, true)}
          >
            Xác nhận chờ
          </button>
          <button type="button" onClick={() => setWaitWarning(undefined)}>
            Không chờ
          </button>
        </div>
      )}
      {preview && (
        <div aria-label="Thử đồng hồ chạy khi chơi">
          <button
            type="button"
            disabled={!ready || !valid || !locks || Boolean(waitWarning)}
            onClick={() => {
              previewEpoch.current++;
              if (autoBoundary) {
                allowAutomaticBoundary.current = autoBoundary.atElapsedMinutes;
                setAutoBoundary(undefined);
              }
              setRunning((previous) => !previous);
            }}
          >
            {running
              ? "Tạm dừng đồng hồ"
              : autoBoundary
                ? "Chạy qua mốc ca"
                : "Chạy đồng hồ"}
          </button>
          <label>
            Tốc độ đồng hồ
            <select
              value={rate}
              onChange={(event) => {
                previewEpoch.current++;
                setRate(event.target.value as LifeClockRate);
              }}
            >
              <option value="slow">Chậm</option>
              <option value="normal">Thường</option>
              <option value="fast">Nhanh</option>
            </select>
          </label>
          {autoBoundary && (
            <p role="status">
              Đồng hồ đã dừng trước khi ca kết thúc. Bạn có thể xử lý nốt việc
              đang làm rồi chọn chạy qua mốc ca.
            </p>
          )}
          {running && suspended && <p>Đồng hồ tạm dừng trong lúc bạn đọc.</p>}
        </div>
      )}
      {(problem || notice) && <p role="status">{problem || notice}</p>}
      {valid && <LifeSchedulePanel role={role} clock={clock} />}
      {npcProfile && (
        <LifeNpcSchedulePanel
          scope={{ mode: "life", destination, world, npcId: npcProfile.npcId }}
          clock={valid ? clock : undefined}
        />
      )}
    </section>
  );
}

type HomeMealStep = (typeof tomatoEggSupper.steps)[number];
type HomeMealTarget = HomeMealStep["station"];
type HomeMealPanelView = {
  at: HomeMealTarget;
  cleaning?: { enabled: boolean; notice: string };
  step: HomeMealStep;
  canAct: boolean;
  notice: string;
  pending: boolean;
};

const lifeHudActions: readonly {
  kind: LifeHudTool;
  title: string;
  icon: string;
}[] = [
  {
    kind: "bag",
    title: "Túi đồ",
    icon: "M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
  },
  {
    kind: "journal",
    title: "Nhật ký",
    icon: "M4 19V5a2 2 0 0 1 2-2h13v17H7a3 3 0 0 0-3 1m3-5h12M8 7h7m-7 4h5",
  },
  {
    kind: "vocab",
    title: "Từ vựng",
    icon: "M3 4h18v13H9l-6 4V4Zm5 6h8m-6 3h6",
  },
  {
    kind: "wallet",
    title: "Ví",
    icon: "M4 7 17 3v4M4 7h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm17 5h-6v4h6m-4-2h.1",
  },
  { kind: "menu", title: "Menu", icon: "M5 6h14M5 12h14M5 18h14" },
];

export function LifeWalk({
  destination,
  standard = false,
}: {
  destination: LifeDestination;
  standard?: boolean;
}) {
  const [character, setCharacter] = useState(() =>
    loadLifeCharacter(destination, storage),
  );
  const savedRole =
    character.state === "saved" ? character.value.character.role : undefined;
  const routeSearch = window.location.search;
  const {
    previewClock,
    storyPreview,
    bistroRoomPreview,
    cafeRoomPreview,
    cafeEveningPreview,
    companionPreview,
    diningPreview,
    splitPreview,
    mixedFoodPreview,
    marketFoodPreview,
    homeMealPreview,
    homeCleaningPreview,
    homeWardrobePreview,
    homeCarePreview,
    homeLaundryPreview,
    homeRepairPreview,
    homeDecorPreview,
    friendshipPreview,
    weeklyPayPreview,
    renewalPreview,
    savingsPreview,
    officeFriendshipPreview,
    officeStoryReviewPreview,
    badmintonPreview,
    phoneReady,
    checkinPreview,
    studentOrientation,
  } = useMemo(
    () => resolveLifeFeatures(destination, savedRole, standard, routeSearch),
    [destination, savedRole, standard, routeSearch],
  );
  const host = useRef<HTMLDivElement>(null);
  const hudTarget = useRef<{ worldId: string; target?: string }>(undefined);
  const onTargetChange = useCallback((worldId: string, target?: string) => {
    hudTarget.current = { worldId, target };
  }, []);
  const previewEpoch = useRef(0);
  const diningStage = useRef<HTMLElement>(null);
  const refreshCafeEvening = useRef<(() => void) | undefined>(undefined);
  const [cafePanel, setCafePanel] = useState<{
    at: LifeCafeTarget;
    visit?: LifeCafeVisit;
    balanceFen?: number;
    pending?: boolean;
    notice?: string;
    eveningPreview?: boolean;
    eveningOpen?: boolean;
  }>();
  const cafeInteract = useRef<
    | ((
        action: LifeCafeVisitAction | LifeCafeBill | "restart" | "close",
      ) => void)
    | undefined
  >(undefined);
  const refreshBistroHours = useRef<(() => void) | undefined>(undefined);
  const [bistroPanel, setBistroPanel] = useState<{
    at: LifeBistroTarget;
    visit?: LifeBistroVisit;
    balanceFen?: number;
    pending?: boolean;
    notice?: string;
    open: boolean;
  }>();
  const bistroInteract = useRef<
    | ((
        action: LifeBistroVisitAction | LifeBistroBill | "restart" | "close",
      ) => void)
    | undefined
  >(undefined);
  const [itemizedBill, setItemizedBill] = useState<LifeRestaurantSplit>();
  const [itemizedNotice, setItemizedNotice] = useState("");
  const [itemizedBusy, setItemizedBusy] = useState(false);
  const itemizedAction = useRef<
    ((act: "offer" | "accept" | "decline") => void) | undefined
  >(undefined);
  const [companionHere, setCompanionHere] = useState(false);
  const [companionTalk, setCompanionTalk] = useState<
    "closed" | "greet" | "dish"
  >("closed");
  const [companionAnswered, setCompanionAnswered] = useState(false);
  const [companionSaved, setCompanionSaved] = useState(false);
  const [companionSaving, setCompanionSaving] = useState(false);
  const [companionMessage, setCompanionMessage] = useState("");
  const companionAction = useRef<
    ((next: "closed" | "greet" | "dish" | "remember") => void) | undefined
  >(undefined);
  const refreshCompanion = useRef<(() => void) | undefined>(undefined);
  const [dining, setDining] = useState<{
    seatId: PilotSeatId;
    visit?: LifeRestaurantVisit;
    balance?: number;
    pending?: boolean;
    issue?: "insufficient" | "unavailable";
    message?: string;
  }>();
  const diningAction = useRef<
    | ((
        action:
          | RestaurantMealAction
          | "stand"
          | "restart"
          | "retry"
          | RestaurantMealBill,
      ) => void)
    | undefined
  >(undefined);
  const returnDockFocus = () => diningStage.current;
  const [repairPanel, setRepairPanel] = useState<{
    repaired: boolean;
    canAct: boolean;
    pending: boolean;
    notice: string;
  }>();
  const repairAction = useRef<
    ((action: "repair" | "close") => void) | undefined
  >(undefined);
  const [plantPanel, setPlantPanel] = useState<{
    owned: boolean;
    slot?: LifeHomeDecorSlot;
    ready: boolean;
    pending: boolean;
    notice: string;
  }>();
  const plantAction = useRef<
    | ((
        action: "buy" | "remove" | "lease" | "close" | LifeHomeDecorSlot,
      ) => void)
    | undefined
  >(undefined);
  const [homeCarePanel, setHomeCarePanel] = useState<{
    enabled: readonly (HomeCareAction | HomeLaundryQuote["action"])[];
    laundry: boolean;
    pending: boolean;
    notice: string;
  }>();
  const homeCareAction = useRef<
    | ((action: HomeCareAction | HomeLaundryQuote["action"] | "close") => void)
    | undefined
  >(undefined);
  const [wardrobePanel, setWardrobePanel] = useState<{
    outfit: LifeOutfit;
    ready: boolean;
    pending: boolean;
    notice: string;
  }>();
  const wardrobeAction = useRef<
    ((outfit: LifeOutfit | "close") => void) | undefined
  >(undefined);
  const [homeMealPanel, setHomeMealPanel] = useState<HomeMealPanelView>();
  const homeMealAction = useRef<
    ((kind: "commit" | "close" | "wipe") => void) | undefined
  >(undefined);
  const [foodPanel, setFoodPanel] = useState<MarketFoodOptions>();
  const [foodPending, setFoodPending] = useState(false);
  const [foodError, setFoodError] = useState("");
  const foodRegion = useRef<HTMLDivElement>(null);
  const revealFood = useRef(false);
  useEffect(() => {
    if (foodPanel && revealFood.current && foodRegion.current) {
      revealFood.current = false;
      foodRegion.current.focus({ preventScroll: true });
      foodRegion.current.scrollIntoView({ block: "nearest" });
    }
  }, [foodPanel]);
  const foodAction = useRef<
    | ((
        action:
          | "select"
          | "weigh"
          | "pack"
          | "pay"
          | "cancel"
          | "close"
          | "logistics",
        quantity?: number,
      ) => void)
    | undefined
  >(undefined);
  const [stationDeparture, setStationDeparture] =
    useState<LifeStationDeparture>();
  const [placeHours, setPlaceHours] = useState<LifePlaceHoursDisplay>();
  const [overheard, setOverheard] = useState<AirportConversationView>();
  const overheardActions = useRef<
    { join: () => void; dismiss: () => void; toggle: () => void } | undefined
  >(undefined);
  const overheardBlocked = useRef(false);
  const ambientUpdate = useRef<(() => void) | undefined>(undefined);
  const meetingPresence = useRef<
    (() => MarketMeetingPresence | undefined) | undefined
  >(undefined);
  const weeklyPayPresence = useRef<
    (() => LifeSunBirthdayPresence | undefined) | undefined
  >(undefined);
  const getRenewalPresence = useRef<
    (() => LifeApartmentRenewalPresence | undefined) | undefined
  >(undefined);
  const liveSavingsScene = useRef<
    (() => { world: string; sceneEpoch: number } | undefined) | undefined
  >(undefined);
  const [officeReview, setOfficeReview] = useState<{
    at: OfficeStoryAction["at"];
    open: boolean;
    view: Extract<OfficeStoryReviewView, { state: "ready" }>;
    busy: boolean;
    message: string;
  }>();
  const officeReviewAction = useRef<
    ((action: OfficeStoryAction | "open" | "close") => void) | undefined
  >(undefined);
  const [officeFriendPanel, setOfficeFriendPanel] = useState<{
    at: string;
    state: LifeOfficeFriendshipAvailable["state"];
    busy: boolean;
    wrong: boolean;
    fresh: boolean;
    notice?: string;
  }>();
  const officeFriendAction = useRef<
    ((action: OfficeFriendshipChoice | "close" | "work") => void) | undefined
  >(undefined);
  const [birthdayPanel, setBirthdayPanel] = useState<{
    at: SunBirthdayTarget;
    stage: SunBirthdayStage;
    busy?: boolean;
    hint?: string;
  }>();
  const birthdayAction = useRef<
    ((type: SunBirthdayPanelAction | "close") => void) | undefined
  >(undefined);
  const [zone, setZone] = useState("");
  const [weather, setWeather] = useState<LifeWeatherCondition>();
  const [position, setPosition] = useState("");
  const favorPosition = useRef({ x: 0, y: 0, world: "" });
  function isAtMarketFavor(at: string) {
    const point = favorPosition.current;
    if (point.world !== "market") return false;
    const target =
      at === logisticsTargets.npc
        ? { x: 8.3, y: 8.1 }
        : at === logisticsTargets.station
          ? { x: 17.25, y: 13.7 }
          : undefined;
    return (
      !!target && Math.hypot(point.x - target.x, point.y - target.y) <= 0.38
    );
  }
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState("");
  const [studyObject, setStudyObject] = useState<Entity>();
  const [seatId, setSeatId] = useState<string>();
  const [lampOn, setLampOn] = useState(false);
  const objectGame = useRef<ReturnType<typeof createGame> | undefined>(
    undefined,
  );
  const [hotelNote, setHotelNote] =
    useState<ReturnType<typeof findHotelNote>>();
  const [noteError, setNoteError] = useState(false);
  const [apartmentPanel, setApartmentPanel] = useState<{
    mode: ApartmentPanelMode;
    revision: number;
  }>();
  const parcel = useRef<LogisticsProduct | undefined>(undefined);
  const logisticsPanelOpen = useRef(false);
  const [logisticsPanel, setLogisticsPanel] = useState<{
    at: LogisticsSpot;
    revision: number;
  }>();
  const [retailPanel, setRetailPanel] = useState<{
    kind: "substitute" | "refusal";
    at: RetailSpot;
    revision: number;
  }>();
  const heldCarton = useRef<FactoryQuarantineRecord | undefined>(undefined);
  const factoryPanelOpen = useRef(false);
  const [factoryPanel, setFactoryPanel] = useState<
    (
      | { kind: "quality"; at: FactoryQualityAction["at"] }
      | { kind: "hold"; at: FactoryQuarantineAction["at"] }
    ) & { revision: number }
  >();
  useLayoutEffect(() => {
    factoryPanelOpen.current = !!factoryPanel;
  }, [factoryPanel]);
  const officePanelOpen = useRef(false);
  const [officePanel, setOfficePanel] = useState<{
    kind: "shift" | "conflict";
    at: OfficeShiftAction["at"];
    revision: number;
  }>();
  useLayoutEffect(() => {
    officePanelOpen.current = !!officePanel;
  }, [officePanel]);
  const [studentPanel, setStudentPanel] = useState<
    (
      | { kind: "orientation"; at: StudentOrientationAction["entity"] }
      | { kind: "classroom"; at: StudentClassroomAction["at"] }
    ) & { revision: number }
  >();
  const [restaurantWorkPanel, setRestaurantWorkPanel] = useState<{
    at: RestaurantWorkSpot;
    revision: number;
  }>();
  const [destinationPanel, setDestinationPanel] =
    useState<LogisticsDestinationAction["at"]>();
  const [destinationOffer, setDestinationOffer] = useState(false);
  useLayoutEffect(() => {
    logisticsPanelOpen.current = !!(logisticsPanel || destinationPanel);
  }, [logisticsPanel, destinationPanel]);

  const [error, setError] = useState("");
  const [walletRevision, setWalletRevision] = useState(0);
  const [badmintonPanel, setBadmintonPanel] = useState<{
    open: boolean;
    session?: LifeBadmintonSession;
  }>();
  const [badmintonCanReturn, setBadmintonCanReturn] = useState(false);
  const badmintonAction = useRef<
    | ((
        action: "start" | "return" | "rest" | "close",
        expected?: LifeBadmintonSession,
      ) => void)
    | undefined
  >(undefined);
  const badmintonAtMark = useRef<(() => boolean) | undefined>(undefined);
  useEffect(() => {
    if (badmintonPanel?.session?.phase !== "playing") return;
    const update = () =>
      setBadmintonCanReturn(badmintonAtMark.current?.() === true);
    update();
    const timer = window.setInterval(update, 120);
    return () => window.clearInterval(timer);
  }, [badmintonPanel?.session]);
  const [beihaiPanel, setBeihaiPanel] = useState<{
    at: typeof beihaiWeekend.npc | typeof beihaiWeekend.lookout;
    view: LifeBeihaiWeekendView;
  }>();
  const [beihaiPending, setBeihaiPending] = useState(false);
  const [beihaiError, setBeihaiError] = useState("");
  const beihaiPanelRef = useRef<HTMLDivElement>(null);
  const revealBeihai = useRef(false);
  useEffect(() => {
    if (beihaiPanel && revealBeihai.current && beihaiPanelRef.current) {
      revealBeihai.current = false;
      beihaiPanelRef.current.focus({ preventScroll: true });
      beihaiPanelRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [beihaiPanel]);
  const beihaiAction = useRef<
    ((action: BeihaiWeekendAction) => void) | undefined
  >(undefined);
  const closeBeihaiPanel = useRef<(() => void) | undefined>(undefined);
  const [rainCardPanel, setRainCardPanel] = useState<
    "reading" | "return" | "completed" | "cancelled"
  >();
  const [rainCardWrong, setRainCardWrong] = useState(false);
  const [rainCanReturn, setRainCanReturn] = useState(false);
  const [rainCardError, setRainCardError] = useState(false);
  const [rainCardPending, setRainCardPending] = useState(false);
  const [stationRecovery, setStationRecovery] = useState<{
    at: "train-board" | "he";
    view: ReturnType<typeof readMissedDeparture>;
  }>();
  const [transitPending, setTransitPending] = useState(false);
  const [urgentPanel, setUrgentPanel] = useState<{
    at: "sun" | "packing-station";
    view: NonNullable<MarketUrgentPanelView>;
  }>();
  const [urgentWrong, setUrgentWrong] = useState(false);
  const [urgentError, setUrgentError] = useState("");
  const [urgentPending, setUrgentPending] = useState(false);
  const urgentAction = useRef<
    ((intent: MarketUrgentIntent) => void) | undefined
  >(undefined);
  const closeUrgentPanel = useRef<(() => void) | undefined>(undefined);
  const urgentRegion = useRef<HTMLDivElement>(null);
  const revealUrgent = useRef(false);
  useLayoutEffect(() => {
    if (urgentPanel && revealUrgent.current && urgentRegion.current) {
      revealUrgent.current = false;
      urgentRegion.current.focus({ preventScroll: true });
      urgentRegion.current.scrollIntoView({ block: "nearest" });
    }
  }, [urgentPanel]);
  const [transitError, setTransitError] = useState("");
  const stationAction = useRef<
    ((action: MissedDepartureAction) => void) | undefined
  >(undefined);
  const closeStationRecovery = useRef<(() => void) | undefined>(undefined);
  const transitRegion = useRef<HTMLDivElement>(null);
  const revealTransit = useRef(false);
  useLayoutEffect(() => {
    if (stationRecovery && revealTransit.current && transitRegion.current) {
      revealTransit.current = false;
      transitRegion.current.focus({ preventScroll: true });
      transitRegion.current.scrollIntoView({ block: "nearest" });
    }
  }, [stationRecovery]);
  const rainCardRegion = useRef<HTMLDivElement>(null);
  const revealRainCard = useRef(false);
  useLayoutEffect(() => {
    if (rainCardPanel && revealRainCard.current && rainCardRegion.current) {
      revealRainCard.current = false;
      rainCardRegion.current.focus({ preventScroll: true });
      rainCardRegion.current.scrollIntoView({ block: "nearest" });
    }
  }, [rainCardPanel, rainCanReturn]);

  const rainCardAction = useRef<
    ((intent: LifeRainCardIntent) => void) | undefined
  >(undefined);
  const closeRainCard = useRef<(() => void) | undefined>(undefined);
  const [training, setTraining] = useState<"wang" | "guest-services">();
  const trainingLock = useRef(false);
  const trainingDialog = useRef<HTMLDialogElement>(null);
  const waterDialog = useRef<HTMLDialogElement>(null);
  const lodgingDialog = useRef<HTMLDialogElement>(null);
  const lodgingPending = useRef(false);
  const lodgingOffer = useRef<LifeLodgingOffer | undefined>(undefined);
  const [clockRevision, setClockRevision] = useState(0);
  const [careerRevision, setCareerRevision] = useState(0);
  useEffect(() => ambientUpdate.current?.(), [clockRevision]);
  const refreshCareer = () => setCareerRevision((count) => count + 1);
  const checkinPresence = useRef<
    (() => LifeHomeCheckinPresence | undefined) | undefined
  >(undefined);
  const haltPhoneNavigation = useRef<(() => void) | undefined>(undefined);
  const [hudTool, setHudTool] = useState<LifeHudTool>();
  const [clockMenuExpanded, setClockMenuExpanded] = useState(false);
  const [clockMount] = useState(() => document.createElement("div"));
  const clockMenuHost = useRef<HTMLDivElement>(null);
  const clockInlineHost = useRef<HTMLDivElement>(null);
  const inClockMenu = hudTool === "menu" && clockMenuExpanded;
  // Reparent the DOM host; changing a portal's target would remount the clock
  // and lose its active rate, pending write and boundary confirmation.
  useLayoutEffect(() => {
    const host = (inClockMenu ? clockMenuHost : clockInlineHost).current;
    if (host && clockMount.parentNode !== host) host.appendChild(clockMount);
  });

  const [mapOpen, setMapOpen] = useState(false);
  const hudPaused = useRef(false);
  const hudTrigger = useRef<HTMLButtonElement>(null);
  const setHudPause = (open: boolean) => {
    if (open) haltPhoneNavigation.current?.();
    hudPaused.current = open;
  };
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const storyPaused = useRef(false);
  const phoneTrigger = useRef<HTMLButtonElement>(null);
  const phonePaused = useRef(false);
  useLayoutEffect(() => {
    phonePaused.current = phoneReady && phoneOpen;
  }, [phoneReady, phoneOpen]);
  const [lodgingMode, setLodgingMode] = useState<LifeStayMode>();
  const [lodgingPlan, setLodgingPlan] = useState<LifeLodgingPlan>("night");
  const [lodgingStatus, setLodgingStatus] = useState<LifeLodgingPanelStatus>({
    state: "invalid",
  });
  const waterDraft = useRef<LifeWaterQuote | undefined>(undefined);
  const payingWater = useRef(false);
  const [waterOpen, setWaterOpen] = useState(false);
  useLayoutEffect(() => {
    overheardBlocked.current = !!(
      training ||
      waterOpen ||
      lodgingMode ||
      hotelNote ||
      phoneOpen ||
      storyOpen
    );
  }, [training, waterOpen, lodgingMode, hotelNote, phoneOpen, storyOpen]);
  const [waterStatus, setWaterStatus] = useState<LifeWaterCheckoutStatus>({
    state: "idle",
  });
  useEffect(() => {
    const dialog = trainingDialog.current;
    if (training && dialog && !dialog.open) dialog.showModal();
    if (!training && dialog?.open) dialog.close();
    const shop = waterDialog.current;
    if (waterOpen && shop && !shop.open) shop.showModal();
    if (!waterOpen && shop?.open) shop.close();
    const lodging = lodgingDialog.current;
    if (lodgingMode && lodging && !lodging.open) lodging.showModal();
    if (!lodgingMode && lodging?.open) lodging.close();
  }, [training, waterOpen, lodgingMode]);

  function openLodging(mode: LifeStayMode, scope: LifeClockScope) {
    const checked = inspectLifeStay(scope, mode, storage);
    setLodgingPlan("night");
    lodgingOffer.current = checked.offer;
    setLodgingStatus(checked.status);
    trainingLock.current = true;
    setLodgingMode(mode);
  }

  function chooseLodgingPlan(plan: LifeLodgingPlan) {
    if (lodgingMode !== "booking" || lodgingPending.current) return;
    const checked = inspectLifeStay(
      { destination, world: zone },
      lodgingMode,
      storage,
      plan,
    );
    lodgingOffer.current = checked.offer;
    setLodgingStatus(checked.status);
    setLodgingPlan(plan);
  }

  function closeLodging() {
    if (lodgingPending.current) return;
    lodgingOffer.current = undefined;
    trainingLock.current = false;
    setLodgingMode(undefined);
  }

  async function confirmLodging() {
    if (
      !lodgingMode ||
      lodgingPending.current ||
      lodgingStatus.state !== "ready"
    )
      return;
    lodgingPending.current = true;
    setLodgingStatus({ state: "busy" });
    try {
      const result = await submitLifeStay(
        { destination, world: zone },
        lodgingMode,
        lodgingOffer.current,
        storage,
        navigator.locks,
      );
      setLodgingStatus(result);
      if (result.state === "active") setWalletRevision((value) => value + 1);
      if (result.state === "completed") setClockRevision((value) => value + 1);
    } catch {
      setLodgingStatus({ state: "unavailable" });
    } finally {
      lodgingPending.current = false;
    }
  }

  function closeWater() {
    if (payingWater.current) return;
    trainingLock.current = false;
    setWaterOpen(false);
  }

  async function payForWater() {
    const quote = waterDraft.current;
    const scope = { destination, world: zone };
    if (
      !quote ||
      payingWater.current ||
      zone !== "convenience" ||
      destination !== "china"
    )
      return;
    payingWater.current = true;
    setWaterStatus({ state: "busy" });
    try {
      const result = await writeLifeWallet(
        scope,
        { kind: "purchase-water", quote },
        storage,
        navigator.locks,
      );
      if (result.state === "saved") {
        const receipt = readLifeWaterReceipt(
          { mode: "life", ...scope },
          result.inventory,
          quote.orderId,
        );
        if (!receipt) {
          setWaterStatus({ state: "invalid" });
          return;
        }
        const owned = result.inventory.lines.find(
          (line) =>
            line.kind === "stack" &&
            line.item === "water" &&
            line.owner === "player",
        );
        setWaterStatus({
          state: "paid",
          amountFen: receipt.priceFen,
          balanceFen: result.inventory.fen,
          waterCount: owned?.kind === "stack" ? owned.count : 0,
        });
        waterDraft.current = undefined;
        setWalletRevision((value) => value + 1);
      } else if (result.state === "changed") {
        waterDraft.current = undefined;
        setWaterStatus({ state: "stale" });
      } else if (result.state === "unavailable") {
        setWaterStatus({ state: "unavailable" });
      } else if (result.state === "rejected" && result.reason === "balance") {
        setWaterStatus({ state: "insufficient" });
      } else if (
        result.state === "rejected" &&
        result.reason === "out-of-stock"
      ) {
        setWaterStatus({ state: "out-of-stock" });
      } else {
        setWaterStatus({ state: "invalid" });
      }
    } finally {
      payingWater.current = false;
    }
  }

  function closeTraining() {
    trainingLock.current = false;
    setTraining(undefined);
  }

  const syncParcel = useCallback(
    (world: string) => {
      if (character.state !== "saved") return;
      const state = inspectLogistics(
        { destination, world, role: character.value.character.role },
        storage,
      );
      parcel.current =
        state.state === "open" &&
        (state.phase === "labeled" || state.phase === "weighed")
          ? state.product
          : undefined;
    },
    [character, destination],
  );

  const syncQuarantine = useCallback(
    (world: string) => {
      if (
        character.state !== "saved" ||
        world !== factoryQuarantineTargets.world
      ) {
        heldCarton.current = undefined;
        return;
      }
      const view = readFactoryQuarantine(
        {
          mode: "life",
          destination,
          world,
          role: character.value.character.role,
        },
        storage,
      );
      heldCarton.current =
        view.state === "ready" ? (view.record ?? undefined) : undefined;
    },
    [character, destination],
  );

  useEffect(() => {
    if (character.state !== "saved" || !host.current) return;
    let currentGame: ReturnType<typeof createGame> | undefined;
    let active = true;
    const c = character.value.character;
    const start = resolveLifeStart(destination, c.beginning, c.role);
    const search = window.location.search;
    const walk = openLifeWalk(
      destination,
      search,
      storage,
      studentOrientation,
      mixedFoodPreview,
    );
    const orientationWorld = studentOrientation
      ? lifeWorldById(destination, studentOrientationTargets.world)
      : undefined;
    const initial =
      walk.saved ??
      (orientationWorld
        ? { world: orientationWorld.id, position: orientationWorld.spawn }
        : start);
    if (walk.readOnly)
      setError(
        "Không thể ghi lên bản lưu khu đi thử. Phiên này không ghi đè dữ liệu cũ.",
      );
    const base = fresh(initial.world);
    const current: Profile = {
      ...base,
      // The validated Life save may refer to a Life-only map. The shared
      // Travel profile constructor deliberately falls back for unknown maps.
      world: initial.world,
      settings: {
        ...base.settings,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches,
      },
      name: c.name,
      avatar: c.look,
      position: initial.position,
    };
    const experience = lifeDestinations[destination].experience;
    const homeScope = {
      mode: "life",
      destination: "china",
      world: lifeHome.world,
    } as const;
    weeklyPayPresence.current = () => {
      if (
        !active ||
        !weeklyPayPreview ||
        destination !== "china" ||
        c.role !== "logistics" ||
        current.world !== logisticsTargets.world ||
        walk.readOnly ||
        trainingLock.current ||
        phonePaused.current ||
        !logisticsPanelOpen.current ||
        document.hidden
      )
        return;
      const live = currentGame?.getLifeSunBirthdayScene(logisticsTargets.npc);
      return live ? { ...live, sceneEpoch: previewEpoch.current } : undefined;
    };
    getRenewalPresence.current = () => {
      if (
        !active ||
        !renewalPreview ||
        destination !== "china" ||
        current.world !== lifeHome.world ||
        walk.readOnly ||
        trainingLock.current ||
        phonePaused.current ||
        document.hidden
      )
        return;
      const scene = currentGame?.getHomeMealScene(lifeHome.leaseDesk);
      if (!scene || scene.navigating) return;
      return {
        ...scene,
        mode: "life",
        destination: "china",
        world: lifeHome.world,
        active: true,
        layered: true,
        visible: true,
        sceneEpoch: previewEpoch.current,
        target: lifeHome.leaseDesk,
      };
    };
    liveSavingsScene.current = () => {
      if (
        !active ||
        !savingsPreview ||
        walk.readOnly ||
        phonePaused.current ||
        trainingLock.current ||
        !currentGame?.lifeSavingsSceneReady()
      )
        return;
      return { world: current.world, sceneEpoch: previewEpoch.current };
    };
    checkinPresence.current = () => {
      if (
        !active ||
        !checkinPreview ||
        !phonePaused.current ||
        walk.readOnly ||
        document.hidden ||
        trainingLock.current ||
        current.world !== lifeHome.world ||
        destination !== "china"
      )
        return;
      const player = currentGame?.getLifeHomeCheckinPoint();
      if (!player) return;
      return {
        mode: "life",
        destination,
        world: current.world,
        preview: checkinPreview,
        phonePreview: phoneReady,
        clockPreview: previewClock,
        active: true,
        layered: true,
        navigating: false,
        sceneEpoch: previewEpoch.current,
        player,
      };
    };
    haltPhoneNavigation.current = () => currentGame?.cancelNavigation();
    let reviewAt: OfficeStoryAction["at"] | undefined;
    let reviewOpen = false;
    let reviewBusy = false;
    let reviewEpoch = 0;
    const reviewScope = {
      mode: "life",
      destination,
      role: c.role,
      world: lifeOffice.world,
      storyPreview: officeStoryReviewPreview,
    } as const;
    function closeOfficeReview() {
      reviewAt = undefined;
      reviewOpen = false;
      reviewBusy = false;
      reviewEpoch++;
      if (active) setOfficeReview(undefined);
    }
    function reviewNear(at: OfficeStoryAction["at"]) {
      if (
        !active ||
        walk.readOnly ||
        !officeStoryReviewPreview ||
        current.world !== lifeOffice.world ||
        document.hidden ||
        phonePaused.current ||
        storyPaused.current ||
        trainingLock.current
      )
        return false;
      const live = currentGame?.getLifeOfficeFriendshipScene(at);
      return !!(
        live?.active &&
        live.layered &&
        live.target.id === at &&
        live.target.visible &&
        live.target.settled &&
        !live.navigating &&
        Math.hypot(
          live.player.x - live.approach.x,
          live.player.y - live.approach.y,
        ) <= 0.55
      );
    }
    function showOfficeReview(message = "") {
      const at = reviewAt;
      const view = inspectOfficeStoryReview(reviewScope, storage);
      if (!active || !at || view.state !== "ready") {
        closeOfficeReview();
        return false;
      }
      setOfficeReview({
        at,
        open: reviewOpen,
        view,
        busy: reviewBusy,
        message,
      });
      return true;
    }
    officeReviewAction.current = (action) => {
      if (action === "close") return closeOfficeReview();
      const at = reviewAt;
      if (!at || reviewBusy || !reviewNear(at)) return;
      if (action === "open") {
        reviewOpen = true;
        closeOfficeFriend();
        setOfficePanel(undefined);
        showOfficeReview();
        return;
      }
      if (!reviewOpen || action.at !== at) return;
      const before = inspectOfficeStoryReview(reviewScope, storage);
      if (before.state !== "ready") return closeOfficeReview();
      const epoch = reviewEpoch;
      reviewBusy = true;
      showOfficeReview();
      void commitOfficeStoryReview(
        reviewScope,
        before,
        action,
        () =>
          reviewOpen &&
          reviewEpoch === epoch &&
          reviewAt === at &&
          reviewNear(at),
        storage,
        navigator.locks,
        () => {
          const latest = loadLifeCharacter(destination, storage);
          return (
            latest.state === "saved" && latest.value.character.role === c.role
          );
        },
      ).then((result) => {
        if (!active || reviewEpoch !== epoch || reviewAt !== at) return;
        reviewBusy = false;
        if (result.state === "saved") refreshCareer();
        showOfficeReview(
          result.state === "wrong"
            ? "Câu này chưa đúng giờ và phòng đã xác nhận. Bạn hãy đọc lại hai thông tin rồi chọn lại."
            : result.state === "saved"
              ? ""
              : "Chưa lưu được phần ôn. Tiến độ của bạn vẫn giữ nguyên.",
        );
      });
    };
    let officeFriendAt: string | undefined;
    let officeFriendEpoch = 0;
    let officeFriendBusy = false;
    const officeFriendScope = {
      mode: "life",
      destination,
      world: lifeOffice.world,
      role: c.role,
      preview: officeFriendshipPreview,
    } as const;
    function closeOfficeFriend() {
      officeFriendAt = undefined;
      officeFriendEpoch++;
      officeFriendBusy = false;
      if (active) setOfficeFriendPanel(undefined);
    }
    function showOfficeFriend(wrong = false, fresh = false, notice?: string) {
      const next = readLifeOfficeFriendship(officeFriendScope, storage);
      if (!active || !officeFriendAt || next.state === "unavailable") {
        closeOfficeFriend();
        return false;
      }
      setOfficeFriendPanel({
        at: officeFriendAt,
        state: next.state,
        busy: officeFriendBusy,
        wrong,
        fresh,
        notice,
      });
      return true;
    }
    officeFriendAction.current = (choice) => {
      if (choice === "close") return closeOfficeFriend();
      const at = officeFriendAt;
      if (
        !active ||
        !at ||
        officeFriendBusy ||
        walk.readOnly ||
        trainingLock.current
      )
        return;
      if (choice === "work") {
        if (at !== lifeOffice.coworker) return;
        closeOfficeFriend();
        const followUp = readOfficeConflict(officeFriendScope, storage);
        setOfficePanel((previous) => ({
          kind:
            followUp.state === "ready" &&
            followUp.progress.stage !== "available"
              ? "conflict"
              : "shift",
          at: lifeOffice.coworker,
          revision: (previous?.revision ?? 0) + 1,
        }));
        return;
      }
      const expected = readLifeOfficeFriendship(officeFriendScope, storage);
      if (expected.state === "unavailable") return;
      const epoch = officeFriendEpoch;
      officeFriendBusy = true;
      showOfficeFriend();
      void writeLifeOfficeFriendship(
        officeFriendScope,
        { ...choice, expected, sceneEpoch: epoch },
        storage,
        navigator.locks,
        () => {
          if (
            !active ||
            current.world !== lifeOffice.world ||
            walk.readOnly ||
            document.hidden ||
            phonePaused.current ||
            trainingLock.current ||
            officeFriendEpoch !== epoch ||
            officeFriendAt !== at
          )
            return;
          const live = currentGame?.getLifeOfficeFriendshipScene(at);
          return live ? { ...live, sceneEpoch: epoch } : undefined;
        },
      ).then((result) => {
        if (!active || officeFriendEpoch !== epoch) return;
        officeFriendBusy = false;
        showOfficeFriend(
          result.state === "wrong",
          choice.type === "deliver" && result.state === "completed",
          result.state === "invalid" ||
            result.state === "changed" ||
            result.state === "unavailable"
            ? "Chưa lưu được thao tác. Bạn hãy đứng cạnh Lý Mai hoặc tủ hồ sơ rồi thử lại."
            : undefined,
        );
      });
    };
    let birthdayAt: SunBirthdayTarget | undefined;
    let birthdayEpoch = 0;
    let birthdayBusy = false;
    const birthdayScope = {
      mode: "life",
      destination,
      world: lifeSunBirthday.world,
      role: c.role,
      preview: friendshipPreview,
    } as const;
    function closeBirthday() {
      birthdayAt = undefined;
      birthdayEpoch++;
      birthdayBusy = false;
      if (active) setBirthdayPanel(undefined);
    }
    function showBirthday(hint?: string) {
      const candidate = readLifeSunBirthday(birthdayScope, storage);
      if (!active || !birthdayAt || candidate.state === "unavailable") {
        closeBirthday();
        return false;
      }
      setBirthdayPanel({
        at: birthdayAt,
        stage: candidate.state,
        busy: birthdayBusy,
        hint,
      });
      return true;
    }
    birthdayAction.current = (type) => {
      if (type === "close") return closeBirthday();
      const at = birthdayAt;
      if (
        !active ||
        !at ||
        birthdayBusy ||
        walk.readOnly ||
        trainingLock.current
      )
        return;
      const expected = readLifeSunBirthday(birthdayScope, storage);
      if (expected.state === "unavailable") return;
      const epoch = birthdayEpoch;
      birthdayBusy = true;
      showBirthday();
      void writeLifeSunBirthday(
        birthdayScope,
        {
          type,
          expected: {
            state: expected.state,
            firstWorkDay: expected.firstWorkDay,
          },
          sceneEpoch: epoch,
        },
        storage,
        navigator.locks,
        () => {
          if (
            !active ||
            current.world !== lifeSunBirthday.world ||
            walk.readOnly ||
            document.hidden ||
            phonePaused.current ||
            trainingLock.current ||
            birthdayEpoch !== epoch ||
            birthdayAt !== at
          )
            return;
          const live = currentGame?.getLifeSunBirthdayScene(at);
          return live ? { ...live, sceneEpoch: epoch } : undefined;
        },
      ).then((result) => {
        if (!active || birthdayEpoch !== epoch) return;
        birthdayBusy = false;
        showBirthday(
          result.state === "changed" ||
            result.state === "invalid" ||
            result.state === "unavailable"
            ? "Chưa lưu được lựa chọn này. Hãy đứng cạnh Tôn Mỹ hoặc bàn thiệp rồi thử lại."
            : undefined,
        );
      });
    };
    let badmintonSession: LifeBadmintonSession | undefined;
    let badmintonOpen = false;
    const badmintonClock = () => {
      const saved = loadLifeClock(
        { destination, world: lifeBadmintonCourt.world },
        storage,
      );
      return saved.state === "saved" ? saved.clock : undefined;
    };
    function refreshBadmintonPanel() {
      if (active && badmintonOpen)
        setBadmintonPanel({
          open: isLifeBadmintonOpen(badmintonClock()),
          session: badmintonSession,
        });
    }
    function closeBadminton() {
      if (!badmintonOpen) return;
      badmintonOpen = false;
      badmintonSession = undefined;
      currentGame?.showLifeBadmintonRally();
      if (active) {
        setBadmintonCanReturn(false);
        setBadmintonPanel(undefined);
      }
    }
    function readBadmintonPresence() {
      if (
        !active ||
        !badmintonPreview ||
        walk.readOnly ||
        trainingLock.current ||
        current.world !== lifeBadmintonCourt.world ||
        document.hidden
      )
        return;
      return currentGame?.getLifeBadmintonPresence();
    }
    badmintonAtMark.current = () => {
      const visible = readBadmintonPresence();
      if (
        !visible ||
        visible.navigating ||
        !currentGame?.isLifeBadmintonShuttleReady() ||
        badmintonSession?.phase !== "playing" ||
        !badmintonSession.side
      )
        return false;
      return lifeBadmintonReturnSide(visible.player) === badmintonSession.side;
    };
    badmintonAction.current = (action, expected) => {
      if (!active || !badmintonOpen || expected !== badmintonSession) return;
      if (action === "close") {
        closeBadminton();
        return;
      }
      if (action === "rest" && badmintonSession) {
        badmintonSession = restLifeBadminton(badmintonSession);
        currentGame?.showLifeBadmintonRally();
      } else if (action === "start" && !badmintonSession) {
        badmintonSession = startLifeBadminton(
          badmintonClock(),
          readBadmintonPresence(),
        );
        if (badmintonSession?.side)
          currentGame?.showLifeBadmintonRally({
            index: badmintonSession.rallyIndex,
            side: badmintonSession.side,
          });
      } else if (action === "return" && badmintonSession) {
        if (!currentGame?.isLifeBadmintonShuttleReady()) return;
        const live = readBadmintonPresence();
        const next = returnLifeBadminton(
          badmintonSession,
          badmintonSession.rallyIndex,
          live,
        );
        if (next === badmintonSession) return;
        setBadmintonCanReturn(false);
        badmintonSession = next;
        currentGame?.showLifeBadmintonRally(
          next.phase === "playing" && next.side
            ? { index: next.rallyIndex, side: next.side }
            : undefined,
          next.outcome === "returned" ? live?.player : undefined,
        );
      }
      refreshBadmintonPanel();
    };
    let cafeEpoch = 0,
      cafePending = false;
    let cafeAt: LifeCafeTarget | undefined,
      cafeVisit: LifeCafeVisit | undefined;
    function closeCafe() {
      cafeAt = undefined;
      cafeVisit = undefined;
      cafePending = false;
      cafeEpoch++;
      if (active) setCafePanel(undefined);
    }
    function loadCafeVisual() {
      if (!cafeRoomPreview || current.world !== lifeCafe.world) return;
      const saved = loadLifeCafeVisit(lifeCafeScope, storage);
      currentGame?.showLifeCafeDrink(
        saved.state === "saved" ? saved.visit : undefined,
      );
    }
    function cafeEveningOpen() {
      if (!cafeEveningPreview) return false;
      const time = loadLifeClock(lifeCafeScope, storage);
      return time.state === "saved" && isLifeCafeEveningOpen(time.clock);
    }
    refreshCafeEvening.current = () => {
      if (!active || !cafeEveningPreview || current.world !== lifeCafe.world)
        return;
      currentGame?.setLifeCafeEvening(cafeEveningOpen());
      if (cafeAt) showCafe();
    };
    function showCafe(notice?: string) {
      if (!active || !cafeAt) return;
      const wallet = loadLifeWallet(lifeCafeScope, storage);
      setCafePanel({
        at: cafeAt,
        visit: cafeVisit,
        balanceFen: wallet.state === "saved" ? wallet.inventory.fen : undefined,
        pending: cafePending,
        notice,
        eveningPreview: cafeEveningPreview,
        eveningOpen: cafeEveningOpen(),
      });
    }
    async function runCafe(intent: LifeCafeIntent) {
      const at = cafeAt,
        epoch = cafeEpoch;
      if (!at || cafePending || !active) return;
      cafePending = true;
      showCafe();
      const result = await writeLifeCafeVisit(
        lifeCafeScope,
        intent,
        storage,
        navigator.locks,
        () => {
          if (
            !active ||
            walk.readOnly ||
            trainingLock.current ||
            current.world !== lifeCafe.world ||
            cafeEpoch !== epoch ||
            cafeAt !== at
          )
            return;
          const live = currentGame?.getLifeCafeScene(at);
          return live ? { ...live, sceneEpoch: epoch } : undefined;
        },
      );
      if (!active || epoch !== cafeEpoch) return;
      cafePending = false;
      if (result.state === "saved") {
        cafeVisit = result.visit;
        currentGame?.showLifeCafeDrink(cafeVisit);
        if (cafeVisit.phase === "paid") setWalletRevision((n) => n + 1);
        showCafe();
      } else
        showCafe(
          result.state === "insufficient"
            ? "Ví Life chưa đủ tiền. Hóa đơn vẫn chưa thanh toán."
            : result.state === "closed"
              ? "Thực đơn buổi tối chỉ mở từ 18:00 đến trước 21:00."
              : "Chưa lưu được. Bạn hãy đứng đúng quầy và kiểm tra trạng thái lượt gọi.",
        );
    }
    function openCafe(at: LifeCafeTarget) {
      closeCafe();
      cafeAt = at;
      const saved = loadLifeCafeVisit(lifeCafeScope, storage);
      cafeVisit = saved.state === "saved" ? saved.visit : undefined;
      showCafe();
      if (at === lifeCafe.barista)
        void runCafe({ kind: "open", sceneEpoch: cafeEpoch });
    }
    cafeInteract.current = (action) => {
      if (action === "close") {
        closeCafe();
        return;
      }
      if (!cafeAt || !cafeVisit || cafePending) return;
      const base = { sceneEpoch: cafeEpoch, expectedId: cafeVisit.id };
      if (action === "restart") void runCafe({ ...base, kind: "restart" });
      else if ("billId" in action)
        void runCafe({ ...base, kind: "pay", ...action });
      else
        void runCafe({
          ...base,
          kind: "act",
          expectedPhase: cafeVisit.phase,
          eveningPreview: cafeEveningPreview,
          action,
        });
    };
    let bistroEpoch = 0,
      bistroPending = false;
    let bistroAt: LifeBistroTarget | undefined,
      bistroVisit: LifeBistroVisit | undefined;
    function closeBistro() {
      bistroAt = undefined;
      bistroVisit = undefined;
      bistroPending = false;
      bistroEpoch++;
      if (active) setBistroPanel(undefined);
    }
    function loadBistroVisual() {
      if (!bistroRoomPreview || current.world !== lifeBistro.world) return;
      const saved = loadLifeBistroVisit(lifeBistroScope, storage);
      currentGame?.showLifeBistroDrink(
        saved.state === "saved" ? saved.visit : undefined,
      );
    }
    function bistroOpen() {
      const time = loadLifeClock(lifeBistroScope, storage);
      return time.state === "saved" && isLifeBistroOpen(time.clock);
    }
    refreshBistroHours.current = () => {
      if (!active || !bistroRoomPreview || current.world !== lifeBistro.world)
        return;
      if (bistroAt) showBistro();
    };
    function showBistro(notice?: string) {
      if (!active || !bistroAt) return;
      const wallet = loadLifeWallet(lifeBistroScope, storage);
      setBistroPanel({
        at: bistroAt,
        visit: bistroVisit,
        balanceFen: wallet.state === "saved" ? wallet.inventory.fen : undefined,
        pending: bistroPending,
        notice,
        open: bistroOpen(),
      });
    }
    async function runBistro(intent: LifeBistroIntent) {
      const at = bistroAt,
        epoch = bistroEpoch;
      if (!at || bistroPending || !active) return;
      bistroPending = true;
      showBistro();
      const result = await writeLifeBistroVisit(
        lifeBistroScope,
        intent,
        storage,
        navigator.locks,
        () => {
          if (
            !active ||
            !bistroRoomPreview ||
            document.hidden ||
            walk.readOnly ||
            trainingLock.current ||
            current.world !== lifeBistro.world ||
            bistroEpoch !== epoch ||
            bistroAt !== at
          )
            return;
          const live = currentGame?.getLifeBistroScene(at);
          return live ? { ...live, sceneEpoch: epoch } : undefined;
        },
      );
      if (!active || epoch !== bistroEpoch) return;
      bistroPending = false;
      if (result.state === "saved") {
        bistroVisit = result.visit;
        currentGame?.showLifeBistroDrink(bistroVisit);
        if (bistroVisit.phase === "paid") setWalletRevision((n) => n + 1);
        showBistro();
      } else
        showBistro(
          result.state === "insufficient"
            ? "Ví Life chưa đủ tiền. Hóa đơn vẫn chưa thanh toán."
            : result.state === "closed"
              ? "Quán nhận đơn mới từ 18:00 đến trước 22:00 theo giờ trong game."
              : "Chưa lưu được. Bạn hãy đứng đúng quầy và kiểm tra trạng thái lượt gọi.",
        );
    }
    function openBistro(at: LifeBistroTarget) {
      closeBistro();
      bistroAt = at;
      const saved = loadLifeBistroVisit(lifeBistroScope, storage);
      bistroVisit = saved.state === "saved" ? saved.visit : undefined;
      showBistro();
      if (at === lifeBistro.host)
        void runBistro({ kind: "open", sceneEpoch: bistroEpoch });
    }
    bistroInteract.current = (action) => {
      if (action === "close") {
        closeBistro();
        return;
      }
      if (!bistroAt || !bistroVisit || bistroPending) return;
      const base = { sceneEpoch: bistroEpoch, expectedId: bistroVisit.id };
      if (action === "restart") void runBistro({ ...base, kind: "restart" });
      else if ("billId" in action)
        void runBistro({ ...base, kind: "pay", ...action });
      else
        void runBistro({
          ...base,
          kind: "act",
          expectedPhase: bistroVisit.phase,
          bistroPreview: bistroRoomPreview,
          action,
        });
    };
    let diningEpoch = 0;
    let diningSeat: PilotSeatId | undefined;
    let diningVisit: LifeRestaurantVisit | undefined;
    let diningPending = false;
    let diningAnchor = "";
    let forceDiningRefresh = false;
    let dinnerProof: LifeRestaurantCompanionDialogueProof | undefined;
    let savingMemory = false;
    function dinnerScope() {
      return {
        mode: "life",
        destination: "china",
        role: c.role,
        world: current.world,
        preview: companionPreview,
      } as const;
    }
    function clearDinnerProof() {
      dinnerProof = undefined;
      setCompanionAnswered(false);
      setCompanionSaved(false);
      setCompanionMessage("");
    }
    function liveDinnerPair(
      epoch: number,
    ): LifeRestaurantCompanionPresence | undefined {
      if (
        !active ||
        walk.readOnly ||
        trainingLock.current ||
        diningEpoch !== epoch ||
        !currentGame?.isLifeRestaurantCompanionSeated()
      )
        return;
      return {
        npcId: "sun",
        playerSeatId: "restaurant-seat-1",
        companionSeatId: "life-restaurant-companion-seat",
        sceneEpoch: epoch,
        paired: true,
      };
    }
    let splitView: LifeRestaurantSplit | undefined;
    let splitBusy = false;
    function updateItemized(view?: LifeRestaurantSplit) {
      splitView = view;
      if (!active) return;
      setItemizedBill(view);
      currentGame?.showLifeCompanionOrder(
        view?.stage === "offered" || view?.stage === "agreed",
      );
    }
    function refreshItemized() {
      if (
        !active ||
        !splitPreview ||
        current.world !== "restaurant" ||
        !diningVisit
      )
        return;
      const scope = dinnerScope();
      const paid = readRestaurantSplitReceipt(scope, storage);
      const pending = readRestaurantSplitDecision(scope, storage, () =>
        liveDinnerPair(diningEpoch),
      );
      updateItemized(paid ?? pending);
    }
    async function selectItemized(decision: "accept" | "decline") {
      if (splitBusy || splitView?.stage !== "offered") return;
      const epoch = diningEpoch,
        offer = splitView;
      splitBusy = true;
      setItemizedBusy(true);
      setItemizedNotice("");
      const result = await writeRestaurantSplitDecision(
        dinnerScope(),
        { offer, decision },
        storage,
        navigator.locks,
        () => liveDinnerPair(epoch),
      );
      splitBusy = false;
      if (!active) return;
      setItemizedBusy(false);
      if (epoch !== diningEpoch) return;
      if (result.state === "saved") updateItemized(result.record);
      else {
        refreshItemized();
        setItemizedNotice(
          "Chưa lưu được lựa chọn. Bạn hãy kiểm tra ghế ngồi và hỏi lại Tôn Mỹ.",
        );
      }
    }
    itemizedAction.current = (act) => {
      if (!active || !splitPreview || diningPending || splitBusy) return;
      if (act === "offer") {
        const offered = readRestaurantSplitOffer(dinnerScope(), storage, () =>
          liveDinnerPair(diningEpoch),
        );
        setItemizedNotice(
          offered
            ? ""
            : "Chưa thấy đề nghị trả riêng. Bạn hãy kiểm tra giờ hẹn và vị trí.",
        );
        updateItemized(offered);
      } else void selectItemized(act);
    };
    function currentDinnerEvidence() {
      const scope = dinnerScope();
      const evidence = loadMarketAppointment(
        { destination: "china", world: "market", role: "logistics" },
        storage,
      );
      const invitation = readRestaurantInvitation(scope, storage);
      return {
        scope,
        evidence,
        invitation:
          invitation.state === "arrival" ? invitation.record : undefined,
      };
    }
    async function rememberDinner() {
      const epoch = diningEpoch,
        proof = dinnerProof;
      const scope = dinnerScope();
      if (savingMemory || proof?.stage !== "answered" || !liveDinnerPair(epoch))
        return;
      savingMemory = true;
      setCompanionSaving(true);
      setCompanionMessage("");
      const result = await writeRestaurantCompanionMemory(
        scope,
        proof,
        storage,
        navigator.locks,
        () => liveDinnerPair(epoch),
      );
      savingMemory = false;
      if (!active) return;
      setCompanionSaving(false);
      if (diningEpoch !== epoch) return;
      const saved = result.state === "saved" || result.state === "unchanged";
      setCompanionSaved(saved);
      setCompanionMessage(
        saved
          ? "Bạn đã ghi nhớ bữa ăn cùng Tôn Mỹ."
          : "Chưa ghi nhớ được. Bạn hãy kiểm tra lời hẹn, bàn ngồi và biên lai Life.",
      );
    }
    function companionDue() {
      return (
        companionPreview &&
        c.role === "logistics" &&
        current.world === "restaurant" &&
        readRestaurantInvitation(
          {
            mode: "life",
            destination: "china",
            role: c.role,
            world: current.world,
            preview: true,
          },
          storage,
        ).state === "arrival"
      );
    }
    refreshCompanion.current = () => {
      if (!active) return;
      const here = currentGame?.refreshLifeRestaurantCompanion() ?? false;
      setCompanionHere(here);
      if (!here) {
        setCompanionTalk("closed");
        clearDinnerProof();
      }
    };
    companionAction.current = (next) => {
      if (!active) return;
      if (next === "remember") {
        void rememberDinner();
        return;
      }
      if (next === "closed") {
        setCompanionTalk(next);
        return;
      }
      if (walk.readOnly || !currentGame?.canTalkToLifeRestaurantCompanion())
        return;
      const { scope, evidence, invitation } = currentDinnerEvidence();
      const pair = liveDinnerPair(diningEpoch);
      if (next === "greet" && dinnerProof?.stage !== "answered")
        dinnerProof = showLifeRestaurantCompanionDialogue(
          scope,
          evidence,
          invitation,
          diningVisit,
          pair,
        );
      else if (next === "dish" && dinnerProof?.stage === "shown") {
        dinnerProof = answerLifeRestaurantCompanionDialogue(
          scope,
          evidence,
          invitation,
          diningVisit,
          pair,
          dinnerProof,
          companionDinnerDialogue.answerId,
        );
        setCompanionAnswered(dinnerProof?.stage === "answered");
      }
      setCompanionTalk(next);
    };
    function seated(seat?: PilotSeatId) {
      setCompanionTalk("closed");
      clearDinnerProof();
      updateItemized(undefined);
      setItemizedNotice("");
      diningEpoch++;
      diningSeat = seat;
      diningVisit = undefined;
      diningPending = false;
      diningAnchor = "";
      forceDiningRefresh = false;
      if (diningStage.current) delete diningStage.current.dataset.mealAnchor;
      if (!active) return;
      setDining(seat ? { seatId: seat, pending: true } : undefined);
      if (seat) {
        setRestaurantWorkPanel(undefined);
        void runDining({ kind: "open", seatId: seat, sceneEpoch: diningEpoch });
      }
    }
    async function runDining(intent: LifeRestaurantDiningIntent) {
      if (diningPending || !diningSeat || !active) return;
      diningPending = true;
      const { sceneEpoch, seatId } = intent;
      setDining((prior) =>
        prior
          ? { ...prior, pending: true, issue: undefined, message: undefined }
          : prior,
      );
      const result = await writeLifeRestaurantDining(
        lifeRestaurantDiningScope,
        intent,
        storage,
        navigator.locks,
        () => {
          if (
            !active ||
            walk.readOnly ||
            trainingLock.current ||
            current.world !== "restaurant" ||
            diningEpoch !== sceneEpoch ||
            diningSeat !== seatId
          )
            return;
          const view = currentGame?.getLifeRestaurantSeat();
          if (!view) return;
          return {
            ...view,
            ...lifeRestaurantDiningScope,
            sceneEpoch,
            active: true,
            layered: true,
            seated: true,
            navigating: false,
          };
        },
      );
      if (!active || diningEpoch !== sceneEpoch) return;
      diningPending = false;
      const balance = loadLifeWallet(lifeRestaurantDiningScope, storage);
      if (result.state === "saved") {
        if (diningVisit && diningVisit.meal.id !== result.visit.meal.id)
          clearDinnerProof();
        diningVisit = result.visit;
        refreshItemized();
        const memory = companionPreview
          ? readRestaurantCompanionMemory(dinnerScope(), storage)
          : undefined;
        setCompanionSaved(memory?.paid.meal.id === result.visit.meal.id);
        const meal = diningVisit.meal;
        if (intent.kind === "act" && intent.action.type === "eat")
          currentGame?.pilotEat();
        currentGame?.pilotPlate(
          meal.phase === "served"
            ? meal.dishId
            : meal.phase === "eaten" ||
                meal.phase === "bill" ||
                meal.phase === "paid"
              ? meal.dishId === "beefNoodles"
                ? "noodles-empty"
                : "empty"
              : undefined,
        );
        if (meal.phase === "paid") setWalletRevision((value) => value + 1);
        setDining({
          seatId,
          visit: diningVisit,
          balance:
            balance.state === "saved" ? balance.inventory.fen : undefined,
        });
      } else {
        const currentVisit = loadLifeRestaurantDining(
          lifeRestaurantDiningScope,
          storage,
        );
        setDining({
          seatId,
          visit: diningVisit,
          balance:
            balance.state === "saved" ? balance.inventory.fen : undefined,
          issue:
            result.state === "insufficient" ? "insufficient" : "unavailable",
          message:
            !diningVisit &&
            currentVisit.state === "saved" &&
            currentVisit.visit.seatId !== seatId
              ? `Bạn đang dùng bữa ở ghế cạnh bàn ${currentVisit.visit.seatId === "restaurant-seat-1" ? 1 : 2}. Hãy trở lại bàn đó.`
              : !diningVisit
                ? "Chưa thể mở bữa ăn. Bạn có thể thử lại hoặc đứng dậy."
                : undefined,
        });
      }
      if (forceDiningRefresh) {
        forceDiningRefresh = false;
        void runDining({ kind: "open", seatId, sceneEpoch });
      }
    }
    diningAction.current = (action) => {
      if (action === "stand") {
        currentGame?.pilotStand();
        return;
      }
      if (!diningSeat || diningPending) return;
      const ticket = { seatId: diningSeat, sceneEpoch: diningEpoch };
      if (action === "retry") {
        void runDining({ ...ticket, kind: "open" });
        return;
      }
      if (!diningVisit) return;
      const expectedId = diningVisit.meal.id;
      if (action === "restart")
        void runDining({ ...ticket, kind: "restart", expectedId });
      else if ("amountFen" in action) {
        if (splitView?.stage !== "offered")
          void runDining({
            ...ticket,
            kind: "pay",
            expectedId,
            billId: action.id,
            amountFen: action.amountFen,
          });
      } else
        void runDining({
          ...ticket,
          kind: "act",
          expectedId,
          expectedPhase: diningVisit.meal.phase,
          action,
        });
    };
    let repairEpoch = 0;
    let repairOpen = false;
    let repairPending = false;
    let repairDraft: HomeSofaRepairQuote | undefined;
    function closeRepair() {
      repairEpoch++;
      repairOpen = false;
      repairDraft = undefined;
      if (active) setRepairPanel(undefined);
    }
    function inspectSofa() {
      const wallet = loadLifeWallet(homeScope, storage);
      const clock = loadLifeClock(homeScope, storage);
      return wallet.state === "saved" && clock.state === "saved"
        ? inspectHomeSofaRepair(homeScope, wallet.inventory, clock.clock)
        : undefined;
    }
    function liveRepair(epoch: number): LifeHomeMealPresence | undefined {
      if (
        !active ||
        !repairOpen ||
        repairEpoch !== epoch ||
        current.world !== lifeHome.world ||
        walk.readOnly ||
        trainingLock.current
      )
        return;
      const view = currentGame?.getHomeMealScene(homeSofaRepair.target);
      if (
        !view?.approach ||
        view.navigating ||
        Math.hypot(
          view.player.x - view.approach.x,
          view.player.y - view.approach.y,
        ) > 0.42
      )
        return;
      return {
        ...view,
        ...homeScope,
        active: true,
        layered: true,
        sceneEpoch: epoch,
        target: homeSofaRepair.target,
      };
    }
    function showRepair(notice = "") {
      if (!active || !repairOpen) return;
      const view = inspectSofa();
      repairDraft = repairPending ? undefined : view?.quote;
      setRepairPanel({
        repaired: Boolean(view?.repaired),
        canAct: Boolean(repairDraft),
        pending: repairPending,
        notice:
          notice ||
          (view?.repaired
            ? "Vỏ đệm ghế đã được sửa."
            : !view?.quote && !repairPending
              ? "Bạn cần lượt thuê còn hiệu lực và dữ liệu căn hộ hợp lệ để sửa ghế."
              : ""),
      });
    }
    repairAction.current = async (action) => {
      if (action === "close") {
        closeRepair();
        return;
      }
      const quote = repairDraft,
        epoch = repairEpoch;
      if (!quote || repairPending || !liveRepair(epoch)) return;
      repairPending = true;
      showRepair();
      const result = await writeLifeHomeSofaRepair(
        homeScope,
        { quote, sceneEpoch: epoch, getPresence: () => liveRepair(epoch) },
        storage,
        navigator.locks,
      );
      repairPending = false;
      if (!active) return;
      if (result.state === "saved") {
        setWalletRevision((n) => n + 1);
        currentGame?.refreshHomeSofa();
      }
      if (repairEpoch === epoch)
        showRepair(
          result.state === "saved"
            ? "Bạn đã sửa vỏ đệm ghế sofa."
            : "Chưa lưu được. Bạn hãy kiểm tra lượt thuê và vị trí.",
        );
    };
    let plantEpoch = 0;
    let plantOpen = false;
    let plantPending = false;
    let plantDraft: { revision: number; leaseId: string } | undefined;
    function closePlant() {
      plantEpoch++;
      plantOpen = false;
      plantDraft = undefined;
      if (active) setPlantPanel(undefined);
    }
    function livePlant(epoch: number): LifeHomeMealPresence | undefined {
      if (
        !active ||
        !plantOpen ||
        plantEpoch !== epoch ||
        current.world !== lifeHome.world ||
        walk.readOnly ||
        trainingLock.current
      )
        return;
      const view = currentGame?.getHomeMealScene(lifeHome.leaseDesk);
      if (
        !view ||
        view.navigating ||
        !view.approach ||
        Math.hypot(
          view.player.x - view.approach.x,
          view.player.y - view.approach.y,
        ) > 0.42
      )
        return;
      return {
        ...view,
        ...homeScope,
        active: true,
        layered: true,
        sceneEpoch: epoch,
        target: lifeHome.leaseDesk,
      };
    }
    function homePlantSnapshot() {
      const saved = loadLifeWallet(homeScope, storage);
      const clock = loadLifeClock(homeScope, storage);
      const lease =
        saved.state === "saved" && clock.state === "saved"
          ? readApartmentLease(homeScope, saved.inventory, clock.clock)
          : undefined;
      const plant =
        saved.state === "saved"
          ? readHomePlant(homeScope, saved.inventory)
          : undefined;
      return { saved, lease, plant };
    }
    function showPlant(notice = "") {
      if (!active || !plantOpen) return;
      const view = homePlantSnapshot();
      plantDraft =
        view.saved.state === "saved" &&
        view.lease &&
        view.plant &&
        !plantPending
          ? { revision: view.saved.revision, leaseId: view.lease.id }
          : undefined;
      setPlantPanel({
        owned: !!view.plant?.owned,
        slot: view.plant?.slot,
        ready: !!plantDraft,
        pending: plantPending,
        notice:
          notice ||
          (!view.lease
            ? "Bạn cần thuê căn hộ trước khi đặt chậu cây."
            : !view.plant
              ? "Không mở được dữ liệu đồ trang trí."
              : ""),
      });
    }
    plantAction.current = async (action) => {
      if (action === "close" || action === "lease") {
        closePlant();
        if (action === "lease")
          setApartmentPanel((value) => ({
            mode: "lease",
            revision: (value?.revision ?? 0) + 1,
          }));
        return;
      }
      const draft = plantDraft;
      const epoch = plantEpoch;
      if (!draft || plantPending || !livePlant(epoch)) return;
      const captured = {
        expectedRevision: draft.revision,
        expectedLeaseId: draft.leaseId,
      };
      const command =
        action === "buy"
          ? ({ ...captured, action, priceFen: homePlantPrice.fen } as const)
          : action === "remove"
            ? ({ ...captured, action } as const)
            : ({ ...captured, action: "place", slot: action } as const);
      plantPending = true;
      showPlant();
      const result = await writeLifeHomePlant(
        homeScope,
        { command, sceneEpoch: epoch, getPresence: () => livePlant(epoch) },
        storage,
        navigator.locks,
      );
      plantPending = false;
      if (!active) return;
      if (result.state === "saved") {
        setWalletRevision((n) => n + 1);
        if (action !== "buy") currentGame?.refreshHomeDecor();
      }
      if (epoch !== plantEpoch) return;
      showPlant(
        result.state === "saved"
          ? action === "buy"
            ? "Bạn đã mua chậu cây."
            : action === "remove"
              ? "Bạn đã cất chậu cây."
              : "Bạn đã đặt chậu cây."
          : result.state === "rejected" && result.reason === "balance"
            ? "Ví Life chưa đủ tiền mua chậu."
            : "Chưa lưu được. Bạn hãy kiểm tra lượt thuê hoặc vị trí.",
      );
    };
    let careEpoch = 0;
    let careOpen = false;
    let carePending = false;
    let careTarget: typeof lifeHome.careDoor | typeof lifeHome.laundry =
      lifeHome.careDoor;
    let careDraft: Partial<
      Record<
        HomeCareAction | HomeLaundryQuote["action"],
        HomeCareQuote | HomeLaundryQuote
      >
    > = {};
    function closeCare() {
      careEpoch++;
      careOpen = false;
      careDraft = {};
      if (active) setHomeCarePanel(undefined);
    }
    function liveCare(epoch: number): LifeHomeMealPresence | undefined {
      if (
        !active ||
        !careOpen ||
        careEpoch !== epoch ||
        current.world !== lifeHome.world ||
        walk.readOnly ||
        trainingLock.current
      )
        return;
      const view = currentGame?.getHomeMealScene(careTarget);
      if (
        !view ||
        view.navigating ||
        !view.approach ||
        Math.hypot(
          view.player.x - view.approach.x,
          view.player.y - view.approach.y,
        ) > 0.42
      )
        return;
      return {
        ...view,
        ...homeScope,
        active: true,
        layered: true,
        sceneEpoch: epoch,
        target: careTarget,
      };
    }
    function showCare(notice = "") {
      if (!active || !careOpen) return;
      const clock = loadLifeClock(homeScope, storage);
      const wallet = loadLifeWallet(homeScope, storage);
      careDraft = {};
      if (!carePending && clock.state === "saved" && wallet.state === "saved") {
        if (careTarget === lifeHome.laundry) {
          const quote = quoteHomeLaundry(
            homeScope,
            wallet.inventory,
            clock.clock,
          );
          if (quote) careDraft[quote.action] = quote;
        } else
          for (const action of ["wash", "shower"] as const) {
            const quote = quoteHomeCare(
              homeScope,
              wallet.inventory,
              clock.clock,
              action,
            );
            if (quote) careDraft[action] = quote;
          }
      }
      const enabled = Object.keys(careDraft) as (
        | HomeCareAction
        | HomeLaundryQuote["action"]
      )[];
      setHomeCarePanel({
        enabled,
        laundry: careTarget === lifeHome.laundry,
        pending: carePending,
        notice:
          notice ||
          (!carePending && !enabled.length
            ? "Bạn cần một lượt thuê còn đủ thời gian để dùng khu vệ sinh."
            : ""),
      });
    }
    homeCareAction.current = async (action) => {
      if (action === "close") {
        closeCare();
        return;
      }
      const quote = careDraft[action],
        epoch = careEpoch;
      if (!quote || carePending || !liveCare(epoch)) return;
      carePending = true;
      showCare();
      const getPresence = () => liveCare(epoch);
      const result =
        quote.action === homeLaundry.action
          ? await writeLifeHomeLaundry(
              homeScope,
              { quote, sceneEpoch: epoch, getPresence },
              storage,
              navigator.locks,
            )
          : await writeLifeHomeCare(
              homeScope,
              { quote, sceneEpoch: epoch, getPresence },
              storage,
              navigator.locks,
            );
      carePending = false;
      if (!active) return;
      if (result.state === "saved") setClockRevision((n) => n + 1);
      if (careEpoch !== epoch) return;
      showCare(
        result.state === "saved"
          ? action === "wash"
            ? "Bạn đã rửa mặt."
            : action === homeLaundry.action
              ? "Bạn đã giặt và phơi quần áo."
              : "Bạn đã tắm sau cửa đóng."
          : "Chưa thực hiện được. Bạn hãy kiểm tra giờ, lượt thuê và vị trí.",
      );
    };
    let wardrobeEpoch = 0;
    let wardrobeOpen = false;
    let wardrobePending = false;
    let wardrobeDraft: { revision: number; leaseId: string } | undefined;
    function closeWardrobe() {
      wardrobeEpoch++;
      wardrobeOpen = false;
      wardrobeDraft = undefined;
      if (active) setWardrobePanel(undefined);
    }
    function liveWardrobe(epoch: number): LifeHomeMealPresence | undefined {
      if (
        !active ||
        !wardrobeOpen ||
        epoch !== wardrobeEpoch ||
        walk.readOnly ||
        current.world !== lifeHome.world ||
        trainingLock.current
      )
        return;
      const view = currentGame?.getHomeMealScene(lifeHome.wardrobe);
      if (
        !view ||
        view.navigating ||
        !view.approach ||
        Math.hypot(
          view.player.x - view.approach.x,
          view.player.y - view.approach.y,
        ) > 0.42
      )
        return;
      return {
        ...view,
        ...homeScope,
        active: true,
        layered: true,
        sceneEpoch: epoch,
        target: lifeHome.wardrobe,
      };
    }
    function openWardrobe() {
      wardrobeOpen = true;
      wardrobeEpoch++;
      if (!liveWardrobe(wardrobeEpoch)) {
        closeWardrobe();
        return false;
      }
      const profile = loadLifeCharacter("china", storage);
      const wallet = loadLifeWallet(homeScope, storage);
      const clock = loadLifeClock(homeScope, storage);
      const lease =
        wallet.state === "saved" && clock.state === "saved"
          ? readApartmentLease(homeScope, wallet.inventory, clock.clock)
          : undefined;
      const wearer = profile.state === "saved" ? profile.value.character : c;
      wardrobeDraft =
        profile.state === "saved" && lease
          ? { revision: profile.value.revision, leaseId: lease.id }
          : undefined;
      setWardrobePanel({
        outfit: lifeWardrobeChoices(wearer.look, wearer.hair, wearer.outfit)
          .outfit,
        ready: !!wardrobeDraft,
        pending: false,
        notice: lease ? "" : "Bạn cần thuê căn hộ trước khi thay trang phục.",
      });
      return true;
    }
    wardrobeAction.current = async (choice) => {
      if (choice === "close") {
        setStudyObject(undefined);
        closeWardrobe();
        return;
      }
      const draft = wardrobeDraft;
      if (!draft || wardrobePending) return;
      const epoch = wardrobeEpoch;
      if (!liveWardrobe(epoch)) {
        closeWardrobe();
        return;
      }
      wardrobePending = true;
      setWardrobePanel((prev) => prev && { ...prev, pending: true });
      const result = await writeLifeHomeOutfit(
        homeScope,
        {
          outfit: choice,
          expectedRevision: draft.revision,
          expectedLeaseId: draft.leaseId,
          sceneEpoch: epoch,
          getPresence: () => liveWardrobe(epoch),
        },
        storage,
        navigator.locks,
      );
      wardrobePending = false;
      if (!active || epoch !== wardrobeEpoch) return;
      if (result.state === "saved") {
        closeWardrobe();
        if (result.value.revision !== character.value.revision)
          setCharacter(result);
        setHint("Bạn đã chọn trang phục ở tủ quần áo.");
      } else {
        if (openWardrobe())
          setWardrobePanel(
            (prev) =>
              prev && {
                ...prev,
                notice:
                  "Chưa lưu được bộ đồ này. Bạn hãy kiểm tra lượt thuê hoặc chọn lại.",
              },
          );
      }
    };
    let mealAt: HomeMealTarget | undefined;
    let mealEpoch = 0;
    let submittingMeal = false;
    type HomeDraft = Pick<
      Parameters<typeof writeLifeHomeMeal>[1],
      "action" | "target" | "base" | "expectedRevision" | "expectedLeaseId"
    >;
    let mealDraft: HomeDraft | undefined;
    let cleaningDraft: HomeCleaningTerms | undefined;
    function closeMeal() {
      mealEpoch++;
      mealAt = undefined;
      mealDraft = undefined;
      cleaningDraft = undefined;
      if (active) setHomeMealPanel(undefined);
    }
    function refreshMeal(notice = "", cleaningNotice = "") {
      if (
        !active ||
        (!homeMealPreview && !homeCleaningPreview) ||
        current.world !== lifeHome.world
      )
        return;
      const wallet = loadLifeWallet(homeScope, storage);
      const time = loadLifeClock(homeScope, storage);
      const meal =
        wallet.state === "saved"
          ? readLifeHomeMeal(homeScope, wallet.inventory)
          : undefined;
      const lease =
        wallet.state === "saved" && time.state === "saved"
          ? readApartmentLease(homeScope, wallet.inventory, time.clock)
          : undefined;
      currentGame?.setHomeMealStage(meal?.current?.stage);
      if (!mealAt) return;
      const state = meal?.current;
      const from = state && state.stage !== "cleaned" ? state.stage : "ready";
      const step =
        tomatoEggSupper.steps.find((s) => s.from === from) ??
        tomatoEggSupper.steps[0];
      const at = mealAt;
      mealDraft = undefined;
      cleaningDraft = undefined;
      const cleaning = homeCleaningPreview && at === lifeHome.table;
      const cleaningPlan =
        cleaning && wallet.state === "saved" && time.state === "saved"
          ? planLifeHomeCleaning(homeScope, wallet.inventory, time.clock)
          : undefined;
      if (!submittingMeal && !walk.readOnly && cleaningPlan?.ok)
        cleaningDraft = cleaningPlan.terms;
      if (
        homeMealPreview &&
        !submittingMeal &&
        wallet.state === "saved" &&
        meal &&
        lease &&
        !walk.readOnly &&
        step.station === at
      ) {
        const base = step.action === "prep" ? wallet.revision : state?.base;
        if (base !== undefined)
          mealDraft = {
            action: step.action,
            target: at,
            expectedLeaseId: lease.id,
            base,
            expectedRevision: wallet.revision,
          };
      }
      setHomeMealPanel({
        at,
        step,
        cleaning: cleaning
          ? {
              enabled: !!cleaningDraft,
              notice:
                cleaningNotice ||
                (cleaningPlan?.ok || submittingMeal
                  ? ""
                  : cleaningPlan?.reason === "table-occupied"
                    ? "Bàn còn món ăn hoặc đĩa. Bạn hãy dùng bữa và dọn đĩa trước."
                    : "Bạn cần một lượt thuê còn đủ thời gian và dữ liệu bữa ăn hợp lệ."),
            }
          : undefined,
        canAct: !!mealDraft,
        pending: submittingMeal,
        notice:
          notice ||
          (!lease
            ? "Bạn cần thuê căn hộ trước khi nấu ăn."
            : !meal
              ? "Không mở được dữ liệu bữa ăn."
              : ""),
      });
    }
    homeMealAction.current = async (kind) => {
      if (kind === "close") {
        setStudyObject(undefined);
        closeMeal();
        return;
      }
      const approved = mealDraft;
      const cleaning = cleaningDraft;
      if (
        !mealAt ||
        submittingMeal ||
        (kind === "wipe" ? !cleaning : !approved)
      )
        return;
      submittingMeal = true;
      const epoch = mealEpoch;
      const at = mealAt;
      refreshMeal();
      function presence(): LifeHomeMealPresence | undefined {
        if (
          !active ||
          walk.readOnly ||
          current.world !== lifeHome.world ||
          mealAt !== at ||
          mealEpoch !== epoch ||
          trainingLock.current
        )
          return;
        const view = currentGame?.getHomeMealScene(at);
        if (!view) return;
        return {
          ...view,
          ...homeScope,
          active: true,
          layered: true,
          sceneEpoch: epoch,
          target: at,
        };
      }
      const authorization = { sceneEpoch: epoch, getPresence: presence };
      if (kind === "wipe" && cleaning) {
        const result = await writeLifeHomeCleaning(
          homeScope,
          { quote: cleaning, ...authorization },
          storage,
          navigator.locks,
        );
        submittingMeal = false;
        if (!active) return;
        if (result.state === "saved") setClockRevision((n) => n + 1);
        if (mealEpoch === epoch)
          refreshMeal(
            "",
            result.state === "saved"
              ? "Bạn đã lau sạch mặt bàn."
              : "Chưa lau được bàn. Bạn hãy kiểm tra lượt thuê, vị trí và bữa ăn.",
          );
        else refreshMeal();
        return;
      }
      if (!approved) {
        submittingMeal = false;
        return;
      }
      const result = await writeLifeHomeMeal(
        homeScope,
        { ...approved, ...authorization },
        storage,
        navigator.locks,
      );
      submittingMeal = false;
      if (!active) return;
      if (result.state === "saved") setWalletRevision((n) => n + 1);
      if (mealEpoch !== epoch) {
        refreshMeal();
        return;
      }
      refreshMeal(
        result.state === "saved"
          ? approved.action === "clean"
            ? "Bạn đã dọn đĩa xong."
            : ""
          : result.state === "rejected" && result.reason === "ingredients"
            ? "Bạn cần hai quả cà chua và hai quả trứng gà để nấu món này."
            : "Chưa lưu được bước này. Bạn hãy kiểm tra vị trí, lượt thuê và thử lại.",
      );
    };
    let foodCart = emptyLifeMarketFoodCart();
    let mixedCart = emptyLifeMarketMixedCart();
    const foodStage = () =>
      mixedFoodPreview ? mixedCart.state : foodCart.state;
    let foodAt: MarketFoodTarget | undefined;
    let foodQuote:
      | LifeFoodBasketQuote
      | LifeFoodBasketV2Quote
      | LifeFoodBasketV3Quote
      | LifeFoodBasketV4Quote
      | undefined;
    let foodReceipt:
      | LifeFoodReceipt
      | LifeFoodReceiptV2
      | LifeFoodReceiptV3
      | LifeFoodReceiptV4
      | undefined;
    let foodEpoch = 0;
    let committingFood = false;
    const foodScope = { destination: "china", world: "market" } as const;
    const foodContext = { mode: "life", ...foodScope } as const;
    function liveFood(target: MarketFoodTarget) {
      if (
        !active ||
        walk.readOnly ||
        !marketFoodPreview ||
        current.world !== "market" ||
        trainingLock.current ||
        overheardBlocked.current
      )
        return;
      const scene = currentGame?.getMarketFoodScene(target);
      if (!scene) return;
      return {
        ...scene,
        mode: "life" as const,
        destination: "china" as const,
        active: true,
        layered: true,
        target,
      };
    }
    function foodAtStation(
      target: MarketFoodTarget,
      view: ReturnType<typeof liveFood>,
    ) {
      return mixedFoodPreview
        ? atLifeMarketMixedStation(view, target)
        : isBananaFoodTarget(target) && atLifeMarketFoodStation(view, target);
    }
    function showFood() {
      if (!foodAt) return;
      if (mixedFoodPreview)
        setFoodPanel({
          mixed: true,
          at: foodAt,
          cart: mixedCart,
          quote: foodQuote,
          receipt: foodReceipt,
        });
      else if (isBananaFoodTarget(foodAt))
        setFoodPanel({
          mixed: false,
          at: foodAt,
          cart: foodCart,
          quote: foodQuote?.version === 1 ? foodQuote : undefined,
          receipt: foodReceipt?.version === 1 ? foodReceipt : undefined,
        });
    }
    function resetFoodCarts() {
      foodCart = emptyLifeMarketFoodCart();
      mixedCart = emptyLifeMarketMixedCart();
    }
    function closeFood(reset = false) {
      foodEpoch++;
      foodAt = undefined;
      foodQuote = undefined;
      foodReceipt = undefined;
      revealFood.current = false;
      if (reset) resetFoodCarts();
      setFoodPanel(undefined);
      setFoodPending(false);
      setFoodError("");
    }
    function lastFoodReceipt() {
      const wallet = loadLifeWallet(foodScope, storage);
      if (wallet.state !== "saved") return;
      for (let i = wallet.inventory.wallet.length - 1; i >= 0; i--) {
        const id = wallet.inventory.wallet[i].id;
        const receipt = id.startsWith("j01-food-v4-")
          ? mixedFoodPreview
            ? readLifeFoodReceiptV4(foodContext, wallet.inventory, id)
            : undefined
          : id.startsWith("j01-food-v3-")
            ? mixedFoodPreview
              ? readLifeFoodReceiptV3(foodContext, wallet.inventory, id)
              : undefined
            : id.startsWith("j01-food-v2-")
              ? mixedFoodPreview
                ? readLifeFoodReceiptV2(foodContext, wallet.inventory, id)
                : undefined
              : id.startsWith("j01-food-v1-")
                ? readLifeFoodReceipt(foodContext, wallet.inventory, id)
                : undefined;
        if (receipt) return receipt;
      }
    }
    function openMarketWork(at: "sun" | "market-scale" | "packing-station") {
      if (c.role !== "logistics" || current.world !== logisticsTargets.world)
        return;
      if (
        at === logisticsDestinationTargets.manager ||
        at === logisticsDestinationTargets.bench
      ) {
        const progress = inspectLogisticsDestination(
          { destination, world: current.world, role: c.role },
          storage,
        );
        setDestinationOffer(
          progress.state === "offered" || progress.state === "active",
        );
      }
      setLogisticsPanel((prev) => ({
        at,
        revision: (prev?.revision ?? 0) + 1,
      }));
    }
    function openFood(target: MarketFoodTarget) {
      if (committingFood) return false;
      const view = liveFood(target);
      if (!foodAtStation(target, view)) return false;
      const receipt =
        target === "sun" && foodStage() === "empty"
          ? lastFoodReceipt()
          : undefined;
      if (!isFoodShelf(target) && foodStage() === "empty" && !receipt)
        return false;
      foodEpoch++;
      foodAt = target;
      foodReceipt = receipt;
      foodQuote = undefined;
      revealFood.current = true;
      setFoodError("");
      setLogisticsPanel(undefined);
      setDestinationPanel(undefined);
      setDestinationOffer(false);
      closeUrgentPanel.current?.();
      if (target === "sun" && foodStage() === "packed") {
        const wallet = loadLifeWallet(foodScope, storage);
        if (wallet.state === "saved")
          foodQuote = mixedFoodPreview
            ? quoteLifeMarketMixedCart(mixedCart, wallet.revision, view)
            : quoteLifeMarketFoodCart(foodCart, wallet.revision, view);
        if (!foodQuote)
          setFoodError("Bạn hãy mở Ví Life để kiểm tra số dư trước khi mua.");
      }
      showFood();
      return true;
    }
    foodAction.current = async (action, quantity) => {
      const target = foodAt;
      if (!target || committingFood) return;
      if (action === "close") {
        setStudyObject(undefined);
        closeFood();
        return;
      }
      if (action === "cancel") {
        setStudyObject(undefined);
        closeFood(true);
        return;
      }
      const view = liveFood(target);
      if (!foodAtStation(target, view)) {
        setFoodError("Bạn hãy đến đúng điểm tương tác rồi thử lại.");
        return;
      }
      if (action === "logistics" && !isFoodShelf(target)) {
        closeFood();
        if (
          previewClock &&
          (target === "sun" || target === "packing-station")
        ) {
          urgentAt = target;
          revealUrgent.current = true;
          setUrgentError("");
          setUrgentWrong(false);
          refreshUrgent();
        }
        openMarketWork(target);
        return;
      }
      if (action === "select" || action === "weigh" || action === "pack") {
        if (mixedFoodPreview) {
          if (action === "select" && !isFoodShelf(target)) return;
          const next = advanceLifeMarketMixedCart(
            mixedCart,
            action === "select" && isFoodShelf(target)
              ? {
                  type: "edit",
                  item: foodShelfProduct[target],
                  quantity: quantity ?? -1,
                }
              : action === "weigh"
                ? { type: "weigh" }
                : { type: "pack" },
            view,
          );
          if (next === mixedCart) return;
          mixedCart = next;
        } else {
          const next = advanceLifeMarketFoodCart(
            foodCart,
            action === "select"
              ? { type: "select", quantity: quantity ?? 0 }
              : { type: action },
            view,
          );
          if (next === foodCart) return;
          foodCart = next;
        }
        foodQuote = undefined;
        showFood();
        return;
      }
      if (
        action !== "pay" ||
        target !== "sun" ||
        foodStage() !== "packed" ||
        !foodQuote
      )
        return;
      const quote = foodQuote;
      const epoch = foodEpoch;
      committingFood = true;
      setFoodPending(true);
      setFoodError("");
      function getPaymentPresence(): LifeFoodPaymentPresence | undefined {
        if (epoch !== foodEpoch || foodAt !== "sun") return;
        const state = liveFood("sun");
        if (!state) return;
        return { ...state, world: "market", sceneEpoch: foodEpoch };
      }
      try {
        const result = await writeLifeWallet(
          foodScope,
          {
            kind: "purchase-food",
            quote,
            sceneEpoch: epoch,
            getPresence: getPaymentPresence,
          },
          storage,
          navigator.locks,
        );
        if (!active || epoch !== foodEpoch) return;
        const receipt =
          result.state === "saved"
            ? quote.version === 4
              ? readLifeFoodReceiptV4(
                  foodContext,
                  result.inventory,
                  quote.orderId,
                )
              : quote.version === 3
                ? readLifeFoodReceiptV3(
                    foodContext,
                    result.inventory,
                    quote.orderId,
                  )
                : quote.version === 2
                  ? readLifeFoodReceiptV2(
                      foodContext,
                      result.inventory,
                      quote.orderId,
                    )
                  : readLifeFoodReceipt(
                      foodContext,
                      result.inventory,
                      quote.orderId,
                    )
            : undefined;
        if (receipt) {
          resetFoodCarts();
          foodQuote = undefined;
          foodReceipt = receipt;
          setWalletRevision((n) => n + 1);
          showFood();
        } else if (result.state === "rejected" && result.reason === "balance") {
          setFoodError("Ví Life không đủ tiền. Bạn chưa bị trừ tiền.");
        } else if (
          result.state === "rejected" &&
          result.reason === "out-of-stock"
        ) {
          setFoodError(
            mixedFoodPreview
              ? "Quầy không còn đủ hàng cho giỏ của bạn. Bạn chưa bị trừ tiền."
              : "Quầy không còn đủ số quả chuối bạn chọn. Bạn chưa bị trừ tiền.",
          );
        } else {
          foodQuote = undefined;
          setFoodError(
            "Chưa xác nhận được. Bạn hãy gặp Tôn Mỹ để kiểm tra lại giá và số dư.",
          );
          showFood();
        }
      } finally {
        committingFood = false;
        if (active && epoch === foodEpoch) setFoodPending(false);
      }
    };
    let beihaiAt:
      | typeof beihaiWeekend.npc
      | typeof beihaiWeekend.lookout
      | undefined;
    let beihaiEpoch = 0;
    let savingBeihai = false;
    closeBeihaiPanel.current = () => {
      beihaiEpoch++;
      beihaiAt = undefined;
      revealBeihai.current = false;
      setBeihaiPanel(undefined);
      setBeihaiError("");
      setBeihaiPending(false);
    };
    function liveBeihai() {
      if (
        !active ||
        !previewClock ||
        walk.readOnly ||
        destination !== "china" ||
        current.world !== beihaiWeekend.world
      )
        return;
      const scene = currentGame?.getBeihaiPresence();
      if (!scene) return;
      return {
        mode: "life",
        preview: true,
        destination,
        world: current.world,
        role: c.role,
        layered: true,
        busy: trainingLock.current || overheardBlocked.current,
        player: scene.player,
        actors: [{ id: beihaiWeekend.npc, visible: true, ...scene.actor }],
      };
    }
    function refreshBeihai() {
      const live = liveBeihai();
      if (!live) return;
      const view = inspectLifeBeihaiWeekend(live, storage);
      // A temporary training lock must not reverse a walk already in progress.
      if (view.state !== "paused")
        currentGame?.setBeihaiWalking(view.state === "walking");
      if (beihaiAt) {
        const at = beihaiAt;
        setBeihaiPanel({ at, view });
      }
      return view;
    }
    beihaiAction.current = async (action) => {
      if (
        savingBeihai ||
        !beihaiAt ||
        (action.type !== "dismiss" && action.at !== beihaiAt)
      )
        return;
      const epoch = beihaiEpoch;
      savingBeihai = true;
      setBeihaiPending(true);
      setBeihaiError("");
      try {
        const result = await commitLifeBeihaiWeekend(
          action,
          storage,
          navigator.locks,
          () => (epoch === beihaiEpoch ? liveBeihai() : undefined),
        );
        if (!active || epoch !== beihaiEpoch) return;
        refreshBeihai();
        if (result.state !== "saved")
          setBeihaiError(
            "Chưa lưu được lựa chọn. Bạn hãy kiểm tra vị trí của mình và thử lại.",
          );
      } finally {
        savingBeihai = false;
        if (active && epoch === beihaiEpoch) setBeihaiPending(false);
      }
    };
    let urgentAt: "sun" | "packing-station" | undefined;
    let urgentEpoch = 0;
    closeUrgentPanel.current = () => {
      urgentEpoch++;
      urgentAt = undefined;
      revealUrgent.current = false;
      setUrgentPanel(undefined);
      setUrgentPending(false);
      setUrgentWrong(false);
      setUrgentError("");
    };
    function liveUrgent() {
      if (
        !active ||
        walk.readOnly ||
        !previewClock ||
        current.world !== marketUrgent.world ||
        destination !== "china" ||
        c.role !== "logistics" ||
        document.hidden
      )
        return;
      const player = currentGame?.getMarketUrgentPoint();
      if (!player) return;
      return {
        scope: {
          mode: "life",
          destination,
          world: current.world,
          role: c.role,
          preview: previewClock,
        },
        player,
        busy: trainingLock.current || overheardBlocked.current,
      };
    }
    function refreshUrgent() {
      if (!active) return;
      const live = liveUrgent();
      const view =
        live &&
        inspectLifeMarketUrgent(live.scope, live.player, live.busy, storage);
      currentGame?.setMarketUrgentTag(
        view?.state === "active"
          ? view.step === "handoff"
            ? "ready"
            : "active"
          : undefined,
      );
      if (urgentAt && view) setUrgentPanel({ at: urgentAt, view });
      else if (urgentAt) closeUrgentPanel.current?.();
    }
    urgentAction.current = (intent) => {
      const at = urgentAt,
        epoch = urgentEpoch;
      if (!at) return;
      setUrgentPending(true);
      setUrgentWrong(false);
      setUrgentError("");
      void commitLifeMarketUrgent(
        intent,
        storage,
        navigator.locks,
        liveUrgent,
      ).then((result) => {
        if (!active || epoch !== urgentEpoch) return;
        setUrgentPending(false);
        if (result === "wrong") setUrgentWrong(true);
        else if (result !== "saved")
          setUrgentError(
            "Chưa thể thực hiện. Hãy đứng gần Tôn Mỹ hoặc bàn đóng gói và thử lại.",
          );
        refreshUrgent();
      });
    };
    let transitAt: "train-board" | "he" | undefined;
    let transitEpoch = 0;
    function readLiveTransit() {
      if (
        !active ||
        walk.readOnly ||
        !previewClock ||
        current.world !== missedDepartureTargets.world ||
        document.hidden
      )
        return;
      const presence = currentGame?.getTransitPresence();
      if (!presence) return;
      const record = loadLifeClock(
        { destination, world: current.world },
        storage,
      );
      return {
        ...presence,
        scope: {
          mode: "life",
          destination,
          world: current.world,
          preview: previewClock,
          layered: presence.layered,
        },
        clock:
          record.state === "saved"
            ? record.clock
            : record.state === "empty"
              ? createLifeClock(480)
              : undefined,
        busy: trainingLock.current || overheardBlocked.current,
      };
    }
    function refreshTransit() {
      if (!active || !transitAt) return;
      const live = readLiveTransit();
      if (!live || (transitAt === "train-board" ? !live.board : !live.agent)) {
        transitAt = undefined;
        revealTransit.current = false;
        setStationRecovery(undefined);
        return;
      }
      setStationRecovery({
        at: transitAt,
        view: viewLifeTransitRecovery(live, storage),
      });
    }
    closeStationRecovery.current = () => {
      transitEpoch++;
      transitAt = undefined;
      revealTransit.current = false;
      setStationRecovery(undefined);
      setTransitPending(false);
      setTransitError("");
    };
    stationAction.current = (action) => {
      const epoch = transitEpoch;
      setTransitPending(true);
      setTransitError("");
      void commitLifeTransitRecovery(
        action,
        storage,
        navigator.locks,
        readLiveTransit,
      ).then((result) => {
        if (!active || epoch !== transitEpoch) return;
        setTransitPending(false);
        if (result.state !== "saved")
          setTransitError(
            result.state === "stale-departure"
              ? "Giờ chuyến tàu đã thay đổi. Bạn hãy xem lại bảng giờ."
              : "Chưa thể xác nhận. Hãy đứng gần bảng hoặc nhân viên ga và thử lại.",
          );
        refreshTransit();
      });
    };
    let rainCursor: string | undefined;
    let rainQueue: Promise<void> = Promise.resolve();
    let rainPanelWanted = false;
    let initialRainSync = true;
    let rainSession: string | undefined;
    let rainGeneration = 0;
    function resetRainCard() {
      rainGeneration++;
      rainCursor = undefined;
      rainSession = undefined;
      rainPanelWanted = false;
      initialRainSync = true;
      revealRainCard.current = false;
      currentGame?.setRainCardVisible(false);
      if (active) {
        setRainCardPanel(undefined);
        setRainCardWrong(false);
        setRainCanReturn(false);
        setRainCardError(false);
        setRainCardPending(false);
      }
    }
    function readRainCardLive() {
      if (
        !active ||
        walk.readOnly ||
        !previewClock ||
        current.world !== lifeRainCard.world ||
        document.hidden
      )
        return;
      const livePosition = currentGame?.getRainCardPresence();
      if (!livePosition?.actor.settled) return;
      const clock = loadLifeClock(
        { destination, world: current.world },
        storage,
      );
      if (clock.state !== "saved") return;
      return {
        player: livePosition.player,
        live: {
          scope: {
            mode: "life",
            destination,
            world: current.world,
            preview: previewClock,
          },
          actor: livePosition.actor,
          clock: clock.clock,
          busy: trainingLock.current || overheardBlocked.current,
        },
      };
    }
    function queueRainCard(intent: LifeRainCardIntent) {
      const requestedAt = rainGeneration;
      const userAction = intent.kind === "interact";
      if (userAction) {
        setRainCardPending(true);
        setRainCardError(false);
      }
      rainQueue = rainQueue
        .then(async () => {
          if (!active || requestedAt !== rainGeneration || !currentGame) return;
          const run = (next: LifeRainCardIntent) =>
            commitLifeRainCardSession(
              next,
              storage,
              navigator.locks,
              readRainCardLive,
            );
          let state = await run(intent);
          if (!active || requestedAt !== rainGeneration) return;
          if (state.state !== "active") {
            if (state.state === "invalid-save") resetRainCard();
            else if (userAction) setRainCardError(true);
            return;
          }
          if (rainSession && rainSession !== state.instance) {
            rainPanelWanted = false;
            initialRainSync = true;
            setRainCardWrong(false);
            setRainCardPanel(undefined);
          }
          rainSession = state.instance;
          for (let i = 0; i < 5; i++) {
            const effect = state.view.effect;
            if (!effect) break;
            const visible = effect.action.kind === "spawn";
            if (
              effect.action.kind !== "spawn" &&
              effect.action.kind !== "despawn" &&
              effect.action.kind !== "cleanup"
            )
              return;
            if (!currentGame.setRainCardVisible(visible)) return;
            state = await run({ kind: "receipt", id: effect.id });
            if (
              !active ||
              requestedAt !== rainGeneration ||
              state.state !== "active"
            )
              return;
          }
          const phase = state.view;
          rainCursor = phase.outcome ? undefined : phase.cursor;
          currentGame.setRainCardVisible(
            !phase.outcome &&
              (phase.cursor === "read-card" ||
                phase.cursor === "interpret-card"),
          );
          if (
            phase.cursor === "give-to-li" &&
            !phase.outcome &&
            initialRainSync
          )
            rainPanelWanted = true;
          initialRainSync = false;
          if (phase.outcome) setRainCanReturn(false);
          if (rainPanelWanted) {
            const stage =
              phase.outcome === "completed"
                ? "completed"
                : phase.outcome === "cancelled"
                  ? "cancelled"
                  : phase.cursor === "give-to-li"
                    ? "return"
                    : phase.cursor === "interpret-card"
                      ? "reading"
                      : undefined;
            setRainCardPanel(stage);
            if (userAction) setRainCardWrong(false);
          }
        })
        .catch(() => {
          // The optional activity must not interrupt ordinary walking.
        })
        .finally(() => {
          if (active && userAction && requestedAt === rainGeneration)
            setRainCardPending(false);
        });
    }
    rainCardAction.current = queueRainCard;
    closeRainCard.current = () => {
      rainPanelWanted = false;
      setRainCardPanel(undefined);
      setRainCardWrong(false);
      setRainCanReturn(false);
      setRainCardError(false);
    };
    function showPosition() {
      if (!active) return;
      setZone(current.world);
      setPosition(
        `${current.position.x.toFixed(2)},${current.position.y.toFixed(2)}`,
      );
    }
    function storePosition() {
      if (
        !walk.readOnly &&
        !persistLifeWalk(
          current,
          destination,
          search,
          storage,
          studentOrientation,
          mixedFoodPreview,
        ) &&
        active
      )
        setError("Không lưu được vị trí khu đi thử.");
    }
    showPosition();
    syncParcel(current.world);
    syncQuarantine(current.world);
    function syncFromTab(event: StorageEvent) {
      if (event.key === lifeCharacterStorageKey(destination)) {
        const latest = loadLifeCharacter(destination, storage);
        if (
          latest.state === "saved" &&
          latest.value.character.role !== c.role
        ) {
          closeOfficeReview();
          closeOfficeFriend();
          setOfficePanel(undefined);
          setLogisticsPanel(undefined);
          storyPaused.current = false;
          setStoryOpen(false);
          setReady(false);
          setCharacter(latest);
          return;
        }
      }
      if (
        splitPreview &&
        (event.key === null || event.key === lifeRestaurantSplitKey)
      )
        refreshItemized();
      if (event.key === null || event.key === "lingotrip:life:clock:v1:china") {
        refreshCafeEvening.current?.();
        refreshBistroHours.current?.();
      }
      if (
        bistroRoomPreview &&
        current.world === lifeBistro.world &&
        (event.key === null ||
          event.key === lifeBistroVisitStorageKey ||
          event.key === "lingotrip:life:wallet:v1:china")
      ) {
        loadBistroVisual();
        if (bistroAt && !bistroPending) {
          const saved = loadLifeBistroVisit(lifeBistroScope, storage);
          bistroVisit = saved.state === "saved" ? saved.visit : undefined;
          showBistro();
        }
      }
      if (
        cafeRoomPreview &&
        current.world === lifeCafe.world &&
        (event.key === null ||
          event.key === lifeCafeVisitStorageKey ||
          event.key === "lingotrip:life:wallet:v1:china")
      ) {
        loadCafeVisual();
        if (cafeAt && !cafePending) {
          const saved = loadLifeCafeVisit(lifeCafeScope, storage);
          cafeVisit = saved.state === "saved" ? saved.visit : undefined;
          showCafe();
        }
      }
      if (
        companionPreview &&
        (event.key === null ||
          event.key === restaurantInvitationKey ||
          event.key === marketAppointmentKey ||
          event.key === "lingotrip:life:clock:v1:china")
      )
        refreshCompanion.current?.();
      if (
        diningSeat &&
        (event.key === null ||
          event.key === lifeRestaurantDiningStorageKey ||
          event.key === "lingotrip:life:wallet:v1:china")
      ) {
        if (diningPending) forceDiningRefresh = true;
        else
          void runDining({
            kind: "open",
            seatId: diningSeat,
            sceneEpoch: diningEpoch,
          });
      }
      if (
        homeRepairPreview &&
        current.world === lifeHome.world &&
        (event.key === null ||
          event.key === `lingotrip:life:wallet:v1:${destination}` ||
          event.key === `lingotrip:life:clock:v1:${destination}`)
      ) {
        currentGame?.refreshHomeSofa();
        showRepair();
      }
      if (
        event.key === null ||
        event.key === lifeMarketUrgentKey ||
        event.key === marketAppointmentKey ||
        event.key === logisticsKey ||
        event.key === legacyLogisticsKey ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        refreshUrgent();
      if (
        event.key === null ||
        event.key === lifeTransitRecoveryKey ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        refreshTransit();
      if (current.world === beihaiWeekend.world) {
        const live = liveBeihai();
        if (
          event.key === null ||
          event.key === `lingotrip:life:clock:v1:${destination}` ||
          (live && event.key === lifeBeihaiWeekendStorageKey(live))
        )
          refreshBeihai();
      }
      if (
        event.key === null ||
        event.key === lifeRainCardSessionKey ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        queueRainCard({ kind: "prepare" });
      if (
        event.key === null ||
        event.key === `lingotrip:life:clock:v1:${destination}` ||
        event.key === marketAppointmentKey ||
        event.key === `lingotrip:life:wallet:v1:${destination}`
      )
        ambientUpdate.current?.();
      if (
        event.key === null ||
        event.key === logisticsKey ||
        event.key === legacyLogisticsKey ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        syncParcel(current.world);
      if (
        event.key === null ||
        event.key === factoryQuarantineKey ||
        event.key === `lingotrip:life:clock:v1:${destination}`
      )
        syncQuarantine(current.world);
    }
    window.addEventListener("storage", syncFromTab);
    const onVisibility = () => {
      if (!document.hidden && currentGame?.getRainCardPresence()?.actor.settled)
        queueRainCard({ kind: "prepare" });
    };
    if (previewClock)
      document.addEventListener("visibilitychange", onVisibility);
    void import("./scene.ts")
      .then(({ createGame }) => {
        if (!active || !host.current) return;
        const readAmbientClock = () => {
          const saved = loadLifeClock(
            { destination, world: current.world },
            storage,
          );
          return saved.state === "saved"
            ? saved.clock
            : saved.state === "empty"
              ? createLifeClock(480)
              : undefined;
        };
        currentGame = createGame(host.current, {
          experience,
          isolatedWalk: true,
          questTarget: () =>
            hudTarget.current?.worldId === current.world
              ? hudTarget.current.target
              : undefined,
          physicalSeat: (entity) => {
            if (!active) return;
            setSeatId(entity?.id);
            if (!entity) setStudyObject(undefined);
          },
          practiceLamp: (on) => {
            if (active) setLampOn(on);
          },
          lifeCafePreview: cafeRoomPreview && !walk.readOnly,
          lifeBistroPreview: bistroRoomPreview && !walk.readOnly,
          lifeRestaurantDiningPreview: diningPreview && !walk.readOnly,
          lifeCompanionPoseChanged: splitPreview ? refreshItemized : undefined,
          isLifeRestaurantCompanionDue:
            companionPreview && !walk.readOnly ? companionDue : undefined,
          pilotSeat: diningPreview && !walk.readOnly ? seated : undefined,
          pilotMealAnchor:
            diningPreview && !walk.readOnly
              ? (width, height, x, y, zoom) => {
                  const stage = diningStage.current;
                  if (!stage) return;
                  const point = restaurantMealOverlay(
                    width,
                    height,
                    x,
                    y,
                    zoom,
                  );
                  const values = [
                    point.x,
                    point.y,
                    point.width,
                    point.height,
                  ].map(Math.round);
                  const key = [...values, point.above].join(":");
                  if (key === diningAnchor) return;
                  diningAnchor = key;
                  ["x", "y", "w", "h"].forEach((name, i) =>
                    stage.style.setProperty(`--meal-${name}`, `${values[i]}px`),
                  );
                  stage.style.setProperty(
                    "--meal-offset",
                    point.above ? "-100%" : "0%",
                  );
                  stage.dataset.mealAnchor = "ready";
                }
              : undefined,
          lifeAmbientPreview: previewClock,
          lifeMixedFood: mixedFoodPreview,
          lifeMarketFoodPreview: marketFoodPreview && !walk.readOnly,
          lifeHomeMealPreview: homeMealPreview && !walk.readOnly,
          lifeHomeCleaningPreview: homeCleaningPreview && !walk.readOnly,
          getLifeHomeSofaRepaired:
            homeRepairPreview && !walk.readOnly
              ? () => inspectSofa()?.repaired === true
              : undefined,
          lifeHomeWardrobePreview: homeWardrobePreview && !walk.readOnly,
          lifeHomeCarePreview: homeCarePreview && !walk.readOnly,
          lifeHomeLaundryPreview: homeLaundryPreview && !walk.readOnly,
          getLifeHomeDecorSlot:
            homeDecorPreview && !walk.readOnly
              ? () => {
                  const view = homePlantSnapshot();
                  return view.lease ? view.plant?.slot : undefined;
                }
              : undefined,
          lifeBeihaiReady: refreshBeihai,
          lifeBadmintonPreview: badmintonPreview && !walk.readOnly,
          lifeWeeklyPayPreview:
            weeklyPayPreview && c.role === "logistics" && !walk.readOnly,
          lifeApartmentRenewalPreview: renewalPreview && !walk.readOnly,
          lifeOfficeStoryReviewPreview:
            officeStoryReviewPreview && !walk.readOnly,
          lifeOfficeFriendshipPreview:
            officeFriendshipPreview && c.role === "office" && !walk.readOnly,
          lifeSunBirthdayPreview:
            friendshipPreview && c.role === "logistics" && !walk.readOnly,
          lifeRainCardReady: (ready) => {
            if (!active) return;
            if (ready) queueRainCard({ kind: "prepare" });
            else resetRainCard();
          },
          lifeStationDeparture: (view) => {
            if (active) setStationDeparture(view);
          },
          lifeTransitLeaving: (portal) => {
            const live = readLiveTransit();
            if (!live) return;
            let expected: string | null;
            try {
              expected = storage.getItem(lifeTransitRecoveryKey);
            } catch {
              return;
            }
            if (expected !== null)
              void commitLifeTransitRecovery(
                { type: "leave-platform", portal },
                storage,
                navigator.locks,
                () => live,
                expected,
              );
            closeStationRecovery.current?.();
          },
          lifeRetailStaff: c.role === "retail",
          lifeShopClosed: () => {
            if (active)
              setHint(
                "Cửa hàng đang đóng cửa. Bạn có thể dạo phố Đông Thành và quay lại khi cửa hàng mở.",
              );
          },
          lifePlaceHours: (view) => {
            if (active) setPlaceHours(view);
          },
          lifeOverheard: (view) => {
            if (active) setOverheard(view);
          },
          lifeOverheardBlocked: () => overheardBlocked.current,
          lifeFactoryClock: previewClock ? readAmbientClock : undefined,
          lifeLogisticsPanelOpen: () => logisticsPanelOpen.current,
          lifeOfficePanelOpen: () => officePanelOpen.current || reviewOpen,
          lifeFactoryPanelOpen: () => factoryPanelOpen.current,
          lifeLogisticsParcel: () => parcel.current,
          lifeFactoryQuarantine: () => heldCarton.current,
          actorStyle: c,
          lifeAppearance: resolveLifeWalkArt(c.look, c.hair, c.outfit),
          get: () => current,
          move: (p, persist = true) => {
            if (p.x !== current.position.x || p.y !== current.position.y)
              setStudyObject(undefined);
            current.position = p;
            favorPosition.current = { ...p, world: current.world };
            showPosition();
            if (foodAt && !committingFood) {
              const a = currentGame?.getMarketFoodScene(foodAt)?.approach;
              if (!a || Math.hypot(a.x - p.x, a.y - p.y) > 0.48) closeFood();
            }
            if (cafeAt) {
              const portal = currentGame?.getLifeCafeScene(cafeAt);
              if (
                !portal ||
                portal.navigating ||
                Math.hypot(p.x - portal.object.x, p.y - portal.object.y) > 1.5
              )
                closeCafe();
            }
            if (bistroAt) {
              const live = currentGame?.getLifeBistroScene(bistroAt);
              if (
                !live ||
                live.navigating ||
                Math.hypot(p.x - live.object.x, p.y - live.object.y) > 1.55
              )
                closeBistro();
            }
            if (repairOpen && !liveRepair(repairEpoch)) closeRepair();
            if (plantOpen && !livePlant(plantEpoch)) closePlant();
            if (reviewAt && !reviewNear(reviewAt)) closeOfficeReview();
            if (officeFriendAt) {
              const currentFriend =
                currentGame?.getLifeOfficeFriendshipScene(officeFriendAt);
              if (
                !currentFriend ||
                Math.hypot(
                  p.x - currentFriend.approach.x,
                  p.y - currentFriend.approach.y,
                ) > 0.55
              )
                closeOfficeFriend();
            }
            if (birthdayAt) {
              const live = currentGame?.getLifeSunBirthdayScene(birthdayAt);
              if (
                !live ||
                Math.hypot(p.x - live.approach.x, p.y - live.approach.y) > 0.55
              )
                closeBirthday();
            }
            if (careOpen && !liveCare(careEpoch)) closeCare();
            if (wardrobeOpen && !liveWardrobe(wardrobeEpoch)) closeWardrobe();
            if (mealAt) {
              const at = currentGame?.getHomeMealScene(mealAt)?.approach;
              if (!at || Math.hypot(p.x - at.x, p.y - at.y) > 0.48) closeMeal();
            }
            if (beihaiAt === beihaiWeekend.lookout) refreshBeihai();
            if (
              beihaiAt === beihaiWeekend.npc &&
              Math.hypot(
                p.x - beihaiWeekend.startApproach.x,
                p.y - beihaiWeekend.startApproach.y,
              ) > 0.55
            )
              closeBeihaiPanel.current?.();
            if (urgentAt) {
              const anchor =
                urgentAt === "sun" ? marketUrgent.sun : marketUrgent.packing;
              if (
                Math.hypot(p.x - anchor.x, p.y - anchor.y) >
                marketUrgent.radius + 0.12
              )
                closeUrgentPanel.current?.();
            }
            if (transitAt) {
              const visit = currentGame?.getTransitPresence();
              if (
                !visit ||
                (transitAt === "train-board" ? !visit.board : !visit.agent)
              )
                closeStationRecovery.current?.();
            }
            if (persist) storePosition();
          },
          visit: (world, p) => {
            setStudyObject(undefined);
            if (!lifeWorldById(destination, world)) return;
            previewEpoch.current++;
            closeBeihaiPanel.current?.();
            closeFood(true);
            closeCafe();
            closeBistro();
            closeBadminton();
            closeBirthday();
            closeOfficeFriend();
            closeMeal();
            closeWardrobe();
            closeCare();
            closePlant();
            closeRepair();
            closeUrgentPanel.current?.();
            currentGame?.setMarketUrgentTag(undefined);
            waterDraft.current = undefined;
            current.world = world;
            setCompanionHere(false);
            setCompanionTalk("closed");
            ambientUpdate.current?.();
            syncParcel(world);
            syncQuarantine(world);
            current.position = p;
            favorPosition.current = { ...p, world };
            if (active) {
              setReady(false);
              setHint("");
              setHotelNote(undefined);
              setTraining(undefined);
              if (trainingDialog.current?.open) trainingLock.current = false;
              setApartmentPanel(undefined);
              setLogisticsPanel(undefined);
              setRetailPanel(undefined);
              setRestaurantWorkPanel(undefined);
              setStudentPanel(undefined);
              setOfficePanel(undefined);
              setFactoryPanel(undefined);
              setDestinationPanel(undefined);
              setDestinationOffer(false);
            }
            showPosition();
            storePosition();
          },
          open: (entity) => {
            if (!active) return;
            setStudyObject(entity.kind === "object" ? entity : undefined);
            if (reviewAt) closeOfficeReview();
            if (officeFriendAt) closeOfficeFriend();
            if (
              officeStoryReviewPreview &&
              current.world === lifeOffice.world &&
              (entity.id === officeStoryReviewTargets.coworker ||
                entity.id === officeStoryReviewTargets.workstation) &&
              reviewNear(entity.id)
            ) {
              const plan = inspectOfficeStoryReview(reviewScope, storage);
              if (plan.state === "ready") {
                if (entity.id === officeStoryReviewTargets.coworker) {
                  reviewAt = entity.id;
                  showOfficeReview();
                } else if (plan.record?.route === "solo") {
                  reviewAt = entity.id;
                  reviewOpen = true;
                  setOfficePanel(undefined);
                  showOfficeReview();
                  return;
                }
              }
            }
            if (
              officeFriendshipPreview &&
              c.role === "office" &&
              !walk.readOnly &&
              current.world === lifeOffice.world &&
              (entity.id === lifeOffice.coworker ||
                entity.id === lifeOfficeFriendshipFixture.id)
            ) {
              officeFriendAt = entity.id;
              if (showOfficeFriend()) {
                setOfficePanel(undefined);
                return;
              }
              if (entity.id === lifeOfficeFriendshipFixture.id) return;
            }
            if (birthdayAt) closeBirthday();
            if (
              friendshipPreview &&
              c.role === "logistics" &&
              !walk.readOnly &&
              current.world === lifeSunBirthday.world &&
              (entity.id === lifeSunBirthday.npc ||
                entity.id === lifeSunBirthday.card)
            ) {
              birthdayAt = entity.id;
              showBirthday();
              if (entity.id === lifeSunBirthday.card) return;
            }
            if (
              badmintonPreview &&
              !walk.readOnly &&
              current.world === lifeBadmintonCourt.world &&
              entity.id === lifeBadmintonCourt.npc
            ) {
              closeBeihaiPanel.current?.();
              badmintonOpen = true;
              refreshBadmintonPanel();
              return;
            }
            if (badmintonOpen) closeBadminton();
            if (
              bistroRoomPreview &&
              !walk.readOnly &&
              current.world === lifeBistro.world &&
              (entity.id === lifeBistro.host ||
                entity.id === lifeBistro.tray ||
                entity.id === lifeBistro.table)
            ) {
              openBistro(entity.id);
              return;
            }
            if (bistroAt) closeBistro();
            if (
              cafeRoomPreview &&
              !walk.readOnly &&
              current.world === lifeCafe.world &&
              (entity.id === lifeCafe.barista ||
                entity.id === lifeCafe.pickup ||
                entity.id === lifeCafe.table)
            ) {
              openCafe(entity.id);
              return;
            }
            if (cafeAt) closeCafe();
            if (
              current.world === beihaiWeekend.world &&
              (entity.id === beihaiWeekend.npc ||
                entity.id === beihaiWeekend.lookout)
            ) {
              const view = refreshBeihai();
              if (
                view &&
                (view.state === "walking" ||
                  (view.state === "offered" &&
                    entity.id === beihaiWeekend.npc) ||
                  ((view.state === "completed" || view.state === "dismissed") &&
                    (entity.id === beihaiWeekend.npc ||
                      view.state === "completed")))
              ) {
                beihaiAt = entity.id;
                revealBeihai.current = true;
                setBeihaiError("");
                setBeihaiPanel({ at: beihaiAt, view });
                return;
              }
            }
            if (beihaiAt) closeBeihaiPanel.current?.();
            if (
              marketFoodTargets.has(entity.id) &&
              openFood(entity.id as MarketFoodTarget)
            ) {
              setHint(entity.label ?? entity.id);
              return;
            }
            if (foodAt) closeFood();
            if (
              previewClock &&
              current.world === marketUrgent.world &&
              (entity.id === marketUrgent.npc ||
                entity.id === marketUrgent.station)
            ) {
              urgentAt = entity.id;
              revealUrgent.current = true;
              setUrgentError("");
              setUrgentWrong(false);
              refreshUrgent();
            } else if (urgentAt) closeUrgentPanel.current?.();
            if (
              previewClock &&
              current.world === missedDepartureTargets.world &&
              (entity.id === missedDepartureTargets.board ||
                entity.id === missedDepartureTargets.attendant)
            ) {
              transitAt = entity.id;
              revealTransit.current = true;
              setTransitError("");
              refreshTransit();
              return;
            }
            if (entity.id === lifeRainCard.objectId) {
              rainPanelWanted = true;
              revealRainCard.current = true;
              queueRainCard(
                rainCursor === "interpret-card"
                  ? { kind: "prepare" }
                  : { kind: "interact", action: { kind: "read" } },
              );
              return;
            }
            if (
              entity.id === lifeRainCard.recipient &&
              rainCursor === "give-to-li"
            ) {
              rainPanelWanted = true;
              revealRainCard.current = true;
              setRainCanReturn(true);
              setRainCardPanel("return");
              return;
            }
            previewEpoch.current++;
            setHint(entity.label ?? entity.id);
            setHotelNote(undefined);
            setNoteError(false);
            setDestinationPanel(undefined);
            setDestinationOffer(false);
            if (
              destination === "china" &&
              c.role === "factory" &&
              current.world === factoryQualityTargets.world &&
              (entity.id === factoryQualityTargets.supervisor ||
                entity.id === factoryQualityTargets.bench ||
                entity.id === factoryQuarantineTargets.zone)
            ) {
              factoryPanelOpen.current = true;
              const at = entity.id;
              syncQuarantine(current.world);
              const panel =
                at === factoryQuarantineTargets.zone || heldCarton.current
                  ? ({ kind: "hold", at } as const)
                  : ({ kind: "quality", at } as const);
              setFactoryPanel((previous) => ({
                ...panel,
                revision: (previous?.revision ?? 0) + 1,
              }));
              return;
            }
            setFactoryPanel(undefined);
            if (
              destination === "china" &&
              c.role === "office" &&
              current.world === officeShiftTargets.world &&
              (entity.id === officeShiftTargets.coworker ||
                entity.id === officeShiftTargets.board)
            ) {
              const at = entity.id;
              const followUp = readOfficeConflict(
                {
                  mode: "life",
                  destination,
                  world: current.world,
                  role: c.role,
                },
                storage,
              );
              setOfficePanel((previous) => ({
                kind:
                  followUp.state === "ready" &&
                  followUp.progress.stage !== "available"
                    ? "conflict"
                    : "shift",
                at,
                revision: (previous?.revision ?? 0) + 1,
              }));
              return;
            }
            setOfficePanel(undefined);
            if (
              studentOrientation &&
              current.world === studentOrientationTargets.world &&
              (entity.id === studentOrientationTargets.guide ||
                entity.id === studentOrientationTargets.notice ||
                entity.id === studentOrientationTargets.materials)
            ) {
              const at = entity.id;
              const followUp = readStudentClassroom(
                {
                  mode: "life",
                  destination,
                  world: current.world,
                  role: c.role,
                },
                storage,
              );
              const classroom =
                followUp.state === "ready" &&
                followUp.stage !== "available" &&
                (at === studentClassroomTargets.guide ||
                  at === studentClassroomTargets.notice)
                  ? ({ kind: "classroom", at } as const)
                  : ({ kind: "orientation", at } as const);
              setStudentPanel((previous) => ({
                ...classroom,
                revision: (previous?.revision ?? 0) + 1,
              }));
              return;
            }
            setStudentPanel(undefined);
            if (
              destination === "china" &&
              current.world === restaurantWorkTargets.world &&
              c.role === "restaurant" &&
              (entity.id === restaurantWorkTargets.manager ||
                entity.id === restaurantWorkTargets.orderCard ||
                entity.id === restaurantWorkTargets.pass)
            ) {
              const at = entity.id;
              setRestaurantWorkPanel((previous) => ({
                at,
                revision: (previous?.revision ?? 0) + 1,
              }));
              return;
            }
            setRestaurantWorkPanel(undefined);
            if (
              destination === "china" &&
              current.world === retailTargets.world &&
              c.role === "retail" &&
              (entity.id === retailTargets.manager ||
                entity.id === retailTargets.shelf ||
                entity.id === retailTargets.counter)
            ) {
              const at = entity.id;
              const followUp = readRetailRefusal(
                {
                  mode: "life",
                  destination,
                  world: current.world,
                  role: c.role,
                },
                storage,
              );
              setRetailPanel((prev) => ({
                kind:
                  followUp.state === "ready" && followUp.stage
                    ? "refusal"
                    : "substitute",
                at,
                revision: (prev?.revision ?? 0) + 1,
              }));
              return;
            }
            setRetailPanel(undefined);
            if (
              destination === "china" &&
              current.world === logisticsTargets.world &&
              c.role === "logistics" &&
              (entity.id === logisticsTargets.npc ||
                entity.id === logisticsTargets.station ||
                entity.id === logisticsTargets.scale)
            ) {
              const at = entity.id;
              if (
                at === logisticsDestinationTargets.manager ||
                at === logisticsDestinationTargets.bench
              ) {
                const progress = inspectLogisticsDestination(
                  { destination, world: current.world, role: c.role },
                  storage,
                );
                setDestinationOffer(
                  progress.state === "offered" || progress.state === "active",
                );
              }
              setLogisticsPanel((prev) => ({
                at,
                revision: (prev?.revision ?? 0) + 1,
              }));
              return;
            }
            setLogisticsPanel(undefined);
            if (destination === "china" && current.world === lifeHome.world) {
              if (
                homeRepairPreview &&
                !walk.readOnly &&
                entity.id === homeSofaRepair.target
              ) {
                repairEpoch++;
                repairOpen = true;
                if (liveRepair(repairEpoch)) {
                  closePlant();
                  closeCare();
                  closeWardrobe();
                  closeMeal();
                  setApartmentPanel(undefined);
                  showRepair();
                  return;
                }
              }
              if (repairOpen) closeRepair();
              if (
                homeDecorPreview &&
                !walk.readOnly &&
                entity.id === lifeHome.leaseDesk
              ) {
                plantEpoch++;
                plantOpen = true;
                if (livePlant(plantEpoch)) {
                  closeCare();
                  closeWardrobe();
                  closeMeal();
                  setApartmentPanel(undefined);
                  showPlant();
                  return;
                }
                closePlant();
              }
              if (plantOpen) closePlant();
              if (
                !walk.readOnly &&
                ((homeCarePreview && entity.id === lifeHome.careDoor) ||
                  (homeLaundryPreview && entity.id === lifeHome.laundry))
              ) {
                careEpoch++;
                careTarget =
                  entity.id === lifeHome.laundry
                    ? lifeHome.laundry
                    : lifeHome.careDoor;
                careOpen = true;
                if (liveCare(careEpoch)) {
                  closeWardrobe();
                  closeMeal();
                  setApartmentPanel(undefined);
                  showCare();
                  return;
                }
                closeCare();
              }
              if (careOpen) closeCare();
              if (
                homeWardrobePreview &&
                !walk.readOnly &&
                entity.id === lifeHome.wardrobe &&
                openWardrobe()
              ) {
                closeMeal();
                setApartmentPanel(undefined);
                return;
              }
              if (wardrobeOpen) closeWardrobe();
              if (
                !walk.readOnly &&
                ((homeMealPreview && entity.id === lifeHome.kitchen) ||
                  ((homeMealPreview || homeCleaningPreview) &&
                    entity.id === lifeHome.table))
              ) {
                const view = currentGame?.getHomeMealScene(entity.id);
                if (
                  view?.approach &&
                  !view.navigating &&
                  Math.hypot(
                    view.player.x - view.approach.x,
                    view.player.y - view.approach.y,
                  ) <= 0.42
                ) {
                  mealEpoch++;
                  mealAt = entity.id;
                  setApartmentPanel(undefined);
                  refreshMeal();
                  return;
                }
              }
              if (mealAt) closeMeal();
              if (
                entity.id === lifeHome.leaseDesk ||
                entity.id === lifeHome.bed
              ) {
                const mode =
                  entity.id === lifeHome.leaseDesk ? "lease" : "rest";
                setApartmentPanel((value) => ({
                  mode,
                  revision: (value?.revision ?? 0) + 1,
                }));
                return;
              }
            }
            setApartmentPanel(undefined);
            if (destination === "china") {
              const scope = { destination, world: current.world };
              if (
                entity.kind === "object" &&
                current.world === lateCheckoutTargets.world &&
                entity.id === lateCheckoutTargets.policy &&
                c.role === "hospitality"
              ) {
                const work = readHotelLateCheckout(
                  { ...scope, role: c.role },
                  storage,
                );
                if (work.state === "ready" && work.stage !== "available") {
                  trainingLock.current = true;
                  setTraining(lateCheckoutTargets.policy);
                  return;
                }
              }
              if (
                entity.kind === "object" &&
                current.world === hotelNoteTarget.world &&
                entity.id === hotelNoteTarget.object
              ) {
                setHotelNote(findHotelNote(scope, storage));
                return;
              }
              if (current.world === "hotel" && entity.id === "front-desk") {
                openLodging("booking", scope);
                return;
              }
              if (
                current.world === "hotel-guest-room" &&
                entity.id === "guest-room-bed"
              ) {
                openLodging("rest", scope);
                return;
              }
            }
            if (destination === "china" && current.world === "convenience") {
              if (entity.id === "bottle-rack" || entity.id === "chiller") {
                const scope = { destination, world: current.world };
                const wallet = loadLifeWallet(scope, storage);
                waterDraft.current =
                  wallet.state === "saved"
                    ? getLifeWaterQuote(
                        { mode: "life", ...scope },
                        wallet.inventory,
                      )
                    : undefined;
                setHint(
                  waterDraft.current
                    ? "Bạn đã chọn 1 chai nước. Hãy đến máy thanh toán để xem giá và xác nhận."
                    : "Hãy mở ví Life trước khi chọn nước.",
                );
                return;
              }
              if (entity.id === "card-reader") {
                const wallet = loadLifeWallet(
                  { destination, world: current.world },
                  storage,
                );
                setWaterStatus({
                  state:
                    wallet.state === "empty"
                      ? "wallet-missing"
                      : wallet.state === "invalid"
                        ? "invalid"
                        : wallet.state === "unavailable"
                          ? "unavailable"
                          : "idle",
                });
                trainingLock.current = true;
                setWaterOpen(true);
                return;
              }
            }
            if (
              destination === "china" &&
              current.world === lifeHotelTrainingTarget.world &&
              entity.kind === "npc" &&
              entity.id === lifeHotelTrainingTarget.npc &&
              (c.role === "hospitality" ||
                hotelMemory({ destination, world: current.world }))
            ) {
              trainingLock.current = true;
              setTraining("wang");
            }
          },
          ready: (p) => {
            if (p) current.position = p;
            favorPosition.current = {
              ...current.position,
              world: current.world,
            };
            showPosition();
            if (active) {
              setReady(true);
              loadCafeVisual();
              loadBistroVisual();
              refreshCafeEvening.current?.();
              refreshBistroHours.current?.();
              refreshMeal();
              refreshCompanion.current?.();
              refreshUrgent();
              refreshBeihai();
            }
          },
          paused: () =>
            !active ||
            trainingLock.current ||
            phonePaused.current ||
            storyPaused.current ||
            hudPaused.current,
          blocked: () => {
            if (active)
              setHint(
                "Bạn chưa thể đi tới điểm này. Hãy chọn một vị trí trên lối đi.",
              );
          },
        });
        objectGame.current = currentGame;
        overheardActions.current = {
          join: currentGame.joinOverheard,
          dismiss: currentGame.dismissOverheard,
          toggle: currentGame.toggleOverheard,
        };
        if (previewClock) {
          meetingPresence.current = () =>
            active &&
            current.world === logisticsTargets.world &&
            c.role === "logistics"
              ? currentGame?.getMarketMeetingPresence()
              : undefined;
          ambientUpdate.current = () => {
            const clock = readAmbientClock();
            refreshBeihai();
            refreshBadmintonPanel();
            refreshTransit();
            refreshUrgent();
            const localWeather =
              current.world === "dongcheng"
                ? readLifeWeather(
                    {
                      mode: "life",
                      preview: previewClock,
                      destination,
                      world: current.world,
                    },
                    clock,
                  )
                : undefined;
            setWeather(localWeather?.condition);
            currentGame?.setLifeWeather(localWeather);
            if (currentGame?.getRainCardPresence()?.actor.settled)
              queueRainCard({ kind: "prepare" });
            currentGame?.setLifeLight(
              clock ? readLifeDayPhase(clock) : undefined,
            );
            const route = readLifeNpcSchedule(
              {
                mode: "life",
                destination,
                world: current.world,
                npcId: factoryQualityTargets.supervisor,
              },
              clock,
            );
            currentGame?.setFactoryLunch(
              route.state === "ready" && route.activity.code === "lunch-break",
            );
            currentGame?.setLifeWorkClock(clock);
            currentGame?.setMarketMeetingInput(
              loadMarketAppointment(
                { destination, world: current.world, role: c.role },
                storage,
              ),
            );
          };
          ambientUpdate.current();
        }
      })
      .catch(() => {
        if (active) setError("Không thể mở khu đi thử trên thiết bị này.");
      });
    return () => {
      active = false;
      weeklyPayPresence.current = undefined;
      getRenewalPresence.current = undefined;
      liveSavingsScene.current = undefined;
      checkinPresence.current = undefined;
      haltPhoneNavigation.current = undefined;
      officeReviewAction.current = undefined;
      officeFriendAction.current = undefined;
      birthdayAction.current = undefined;
      badmintonAction.current = undefined;
      badmintonAtMark.current = undefined;
      foodAction.current = undefined;
      homeMealAction.current = undefined;
      wardrobeAction.current = undefined;
      homeCareAction.current = undefined;
      plantAction.current = undefined;
      repairAction.current = undefined;
      diningAction.current = undefined;
      cafeInteract.current = undefined;
      bistroInteract.current = undefined;
      refreshBistroHours.current = undefined;
      refreshCafeEvening.current = undefined;
      companionAction.current = undefined;
      itemizedAction.current = undefined;
      refreshCompanion.current = undefined;
      beihaiAction.current = undefined;
      closeBeihaiPanel.current = undefined;
      rainCardAction.current = undefined;
      closeRainCard.current = undefined;
      stationAction.current = undefined;
      urgentAction.current = undefined;
      closeUrgentPanel.current = undefined;
      closeStationRecovery.current = undefined;
      window.removeEventListener("storage", syncFromTab);
      if (previewClock)
        document.removeEventListener("visibilitychange", onVisibility);
      overheardActions.current = undefined;
      ambientUpdate.current = undefined;
      meetingPresence.current = undefined;
      objectGame.current = undefined;
      currentGame?.destroy();
    };
  }, [
    character,
    destination,
    studentOrientation,
    syncParcel,
    syncQuarantine,
    previewClock,
    marketFoodPreview,
    mixedFoodPreview,
    homeMealPreview,
    homeCleaningPreview,
    homeWardrobePreview,
    homeCarePreview,
    homeLaundryPreview,
    homeDecorPreview,
    homeRepairPreview,
    diningPreview,
    companionPreview,
    cafeRoomPreview,
    bistroRoomPreview,
    badmintonPreview,
    friendshipPreview,
    officeFriendshipPreview,
    officeStoryReviewPreview,
    savingsPreview,
    renewalPreview,
    weeklyPayPreview,
    checkinPreview,
    phoneReady,
    cafeEveningPreview,
    splitPreview,
  ]);

  if (character.state !== "saved")
    return (
      <main className="life-walk">
        <a href={travelEntryHref}>Chơi chế độ Du lịch</a>
        <h1>Chưa có nhân vật để vào khu đi thử</h1>
        <p>Tạo và lưu nhân vật trong Studio trước.</p>
        <a href={lifeEntryHref(destination, "create", standard)}>
          Mở Studio nhân vật
        </a>
      </main>
    );
  const c = character.value.character;
  const roleStillCurrent = () => {
    const current = loadLifeCharacter(destination, storage);
    return current.state === "saved" && current.value.character.role === c.role;
  };
  const start = resolveLifeStart(destination, c.beginning, c.role);
  const scope = { destination, world: zone, role: c.role };
  const [avatarX, avatarY] = position.split(",").map(Number);
  const avatarPoint = { x: avatarX, y: avatarY };
  const nearCart =
    destination === "china" &&
    c.role === "logistics" &&
    zone === logisticsTargets.world &&
    nearLogisticsDestinationCart(avatarPoint);
  const nearbyTicket = nearCart
    ? inspectLogisticsDestination(scope, storage)
    : undefined;
  const hudBlocked = Boolean(
    !ready ||
      training ||
      phoneOpen ||
      storyOpen ||
      waterOpen ||
      lodgingMode ||
      logisticsPanel ||
      destinationPanel ||
      homeMealPanel ||
      apartmentPanel ||
      retailPanel ||
      factoryPanel ||
      officePanel ||
      studentPanel ||
      restaurantWorkPanel ||
      dining,
  );
  const hudLocation = lifeWorldById(destination, zone)?.title ?? start.title;
  const fieldNotes = (
    <>
      {destination === "china" &&
        c.role === "retail" &&
        zone !== retailTargets.world && (
          <p>
            Nơi làm việc của bạn là cửa hàng tiện lợi ở phố Đông Thành. Trong ca
            làm, hãy gặp Kiều Tân để nhận yêu cầu của khách.
          </p>
        )}
      {destination === "china" &&
        c.role === "restaurant" &&
        zone !== restaurantWorkTargets.world && (
          <p>
            Nơi làm việc của bạn là nhà hàng. Trong ca làm, hãy gặp Cao Giai để
            nhận phiếu gọi món.
          </p>
        )}
      {(!zone || zone === start.world) && <p>{start.intro}</p>}
      {destination === "china" &&
        usesLayeredDongcheng(zone, window.location.search) && (
          <p>Ở chân tòa nhà màu xanh, bạn có thể mở cửa để xem căn hộ mẫu.</p>
        )}
      {zone === lifeHome.world && (
        <p>
          Bạn có thể xem hồ sơ thuê trong căn hộ. Lượt xem này không mất phí.
        </p>
      )}
      {zone === lifeHotelTrainingTarget.world && c.role === "hospitality" && (
        <p>
          Trong ca làm, bạn có thể gặp Vương Lệ ở quầy lễ tân để thực hành nhận
          phòng.
        </p>
      )}
    </>
  );
  const walletActions = destination === "china" && (
    <LifeWalletPanel
      destination={destination}
      world={zone || start.world}
      ready={ready}
      refreshToken={walletRevision}
      savingsPreview={savingsPreview}
      clockRevision={clockRevision}
      getSavingsScene={() => liveSavingsScene.current?.()}
      onSavingsWrite={() => setWalletRevision((n) => n + 1)}
    />
  );
  const utilityActions = (
    <nav aria-label="Tùy chọn Life" className="life-walk-actions">
      {destination === "china" &&
        c.role === "student" &&
        (studentOrientation ? (
          <a href="/?life=walk&destination=china">Về vị trí Life trước đó</a>
        ) : (
          <a href="/?life=walk&destination=china&student-orientation=1">
            Đến điểm hẹn tân sinh viên
          </a>
        ))}

      {previewClock && zone === "dongcheng" && weather && (
        <div className="life-weather-audio">
          <WorldAmbience
            theme={weather === "rain" ? "life-rain" : "street"}
            paused={
              !ready ||
              Boolean(
                training ||
                  phoneOpen ||
                  waterOpen ||
                  lodgingMode ||
                  hotelNote ||
                  apartmentPanel ||
                  logisticsPanel ||
                  destinationPanel ||
                  retailPanel ||
                  factoryPanel ||
                  officePanel ||
                  studentPanel ||
                  restaurantWorkPanel,
              )
            }
          />
        </div>
      )}
      {phoneReady && (
        <button
          ref={phoneTrigger}
          type="button"
          aria-haspopup="dialog"
          disabled={
            !ready || !!training || waterOpen || !!lodgingMode || !!hotelNote
          }
          onClick={() => {
            haltPhoneNavigation.current?.();
            phonePaused.current = true;
            setPhoneOpen(true);
          }}
        >
          Điện thoại
        </button>
      )}
      {storyPreview && (
        <LifeStoryPlan
          key={c.role}
          character={c}
          storage={storage}
          careerSwitch={
            zone === "dongcheng"
              ? {
                  world: zone,
                  canApply: () => {
                    const scene = host.current?.querySelector("canvas");
                    const { saved, readOnly } = openLifeWalk(
                      destination,
                      window.location.search,
                      storage,
                    );
                    return (
                      !readOnly &&
                      scene?.dataset.scene === "dongcheng" &&
                      saved?.world === "dongcheng" &&
                      `${saved.position.x.toFixed(2)},${saved.position.y.toFixed(2)}` ===
                        position &&
                      storyPaused.current &&
                      !document.hidden
                    );
                  },
                  onSwitched: (record) => {
                    setReady(false);
                    setOfficePanel(undefined);
                    setLogisticsPanel(undefined);
                    setCharacter({ state: "saved", value: record });
                  },
                }
              : undefined
          }
          disabled={
            !ready ||
            !!training ||
            waterOpen ||
            !!lodgingMode ||
            !!hotelNote ||
            phoneOpen
          }
          refreshToken={careerRevision + clockRevision + walletRevision}
          onOpenChange={(open) => {
            if (open) haltPhoneNavigation.current?.();
            storyPaused.current = open;
            setStoryOpen(open);
          }}
        />
      )}
      <a href={lifeEntryHref(destination, "create", standard)}>
        Chỉnh nhân vật
      </a>
      <a href={travelEntryHref}>Chơi chế độ Du lịch</a>
    </nav>
  );
  return (
    <main
      className={`life-walk life-game-hud${standard ? " life-play-screen" : ""}`}
      aria-label={`LingoTrip · ${hudLocation}`}
    >
      {!standard && (
        <header className="life-walk-header">
          <div>
            <p>
              {lifeDestinations[destination].label} ·{" "}
              {standard ? "Life" : "Khu đi thử"}
            </p>
            <h1>{c.name}</h1>
            <p>
              {lifeRoles[c.role]} ·{" "}
              {lifeWorldById(destination, zone)?.title ?? start.title}
            </p>
            {zone === "dongcheng" && weather && (
              <p
                className="life-weather-status"
                role="status"
                aria-label="Thời tiết trong game"
              >
                {weather === "rain"
                  ? "Trời đang mưa."
                  : weather === "cloudy"
                    ? "Trời nhiều mây."
                    : "Trời quang."}
              </p>
            )}
          </div>
        </header>
      )}
      {phoneReady && phoneOpen && (
        <LifePhone
          world={zone || start.world}
          role={c.role}
          checkinPreview={checkinPreview}
          getCheckinPresence={() => checkinPresence.current?.()}
          onDismiss={() => {
            phonePaused.current = false;
            setPhoneOpen(false);
            phoneTrigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
      <div className="life-game-hud-rail" data-ready={ready}>
        <LifeHudQuest
          onTargetChange={onTargetChange}
          orientation={studentOrientation}
          character={c}
          worldId={zone || start.world}
          storage={storage}
          refreshToken={careerRevision + walletRevision + clockRevision}
          map={(target) => (
            <LifeHudMap
              objective={target}
              worldId={zone || start.world}
              position={position}
              disabled={hudBlocked || !!hudTool}
              onOpenChange={(open) => {
                setHudPause(open);
                setMapOpen(open);
              }}
              mixedFood={mixedFoodPreview}
              homeCare={homeCarePreview}
              homeLaundry={homeLaundryPreview}
              cafeRoom={cafeRoomPreview}
              bistroRoom={bistroRoomPreview}
              badminton={badmintonPreview}
              restaurantDining={diningPreview}
            />
          )}
        />
      </div>
      <section
        className="stage life-walk-stage"
        aria-busy={!ready && !error}
        data-frame-ready={ready}
        ref={diningStage}
        tabIndex={
          zone === "market" || zone === "beijing-life-apartment"
            ? -1
            : undefined
        }
        aria-label="Khu đi thử Life"
        data-world={zone}
        data-position={position}
      >
        <div className="world" ref={host} />
        {studyObject && !dining && (
          <LifeObjectCard
            key={zone + "/" + studyObject.id}
            object={studyObject}
            world={zone}
            locale={
              experiences[lifeDestinations[destination].experience].locale
            }
            game={objectGame.current}
            seated={seatId === studyObject.id}
            lampOn={lampOn}
            onClose={() => setStudyObject(undefined)}
          />
        )}
        {dining && zone === "restaurant" && (
          <div className="pilot-meal-overlay">
            {dining.visit ? (
              <RestaurantMealDock
                state={dining.visit.meal}
                balanceFen={dining.balance}
                balanceLabel="Ví Life"
                personalShare={itemizedBill?.stage === "agreed"}
                holdForAgreement={itemizedBill?.stage === "offered"}
                pending={dining.pending || itemizedBusy}
                paymentError={dining.issue}
                onAction={(action) => diningAction.current?.(action)}
                onPay={(bill) => diningAction.current?.(bill)}
                onStand={() => diningAction.current?.("stand")}
                onRestart={
                  dining.visit.meal.phase === "paid"
                    ? () => diningAction.current?.("restart")
                    : undefined
                }
              >
                {dining.visit.meal.phase === "seated" && (
                  <div>
                    <strong lang="zh-Hans">座位</strong> · zuòwèi · chỗ ngồi
                    <p lang="zh-Hans">这个座位有人吗？</p>
                    <p>Chỗ này có ai ngồi chưa?</p>
                  </div>
                )}
                {splitPreview &&
                  (itemizedBill ||
                    (companionHere &&
                      dining.seatId === "restaurant-seat-1")) && (
                    <div>
                      {!itemizedBill && dining.visit.meal.phase === "bill" && (
                        <button
                          type="button"
                          disabled={dining.pending}
                          onClick={() => itemizedAction.current?.("offer")}
                        >
                          Hỏi Tôn Mỹ về hóa đơn
                        </button>
                      )}
                      {itemizedBill?.stage === "declined" && (
                        <p role="status">
                          Bạn không đồng ý trả riêng. Hóa đơn cho món của bạn
                          vẫn giữ nguyên.
                        </p>
                      )}
                      {(itemizedBill?.stage === "offered" ||
                        itemizedBill?.stage === "agreed") &&
                        (() => {
                          const lines = restaurantSplitLines(itemizedBill);
                          if (!lines) return null;
                          const format = (fen: number) =>
                            `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(fen / 100)} CNY`;
                          const paid = dining.visit.meal.phase === "paid";
                          return (
                            <section
                              className="life-itemized-bill"
                              aria-label={
                                paid
                                  ? "Hóa đơn đã trả riêng"
                                  : "Trả riêng theo món"
                              }
                            >
                              <h3>
                                {paid
                                  ? "Hóa đơn đã trả riêng"
                                  : "Trả riêng theo món"}
                              </h3>
                              {itemizedBill.stage === "offered" && (
                                <>
                                  <p lang="zh-Hans">
                                    {restaurantSplitCompanion.zh}
                                  </p>
                                  <p lang="zh-Latn">
                                    {restaurantSplitCompanion.pinyin}
                                  </p>
                                  <p>{restaurantSplitCompanion.vi}</p>
                                </>
                              )}
                              <dl>
                                <dt>Món của bạn: {lines.player.label}</dt>
                                <dd>{format(lines.player.amountFen)}</dd>
                                <dt>Món của Tôn Mỹ: {lines.companion.label}</dt>
                                <dd>{format(lines.companion.amountFen)}</dd>
                                <dt>Tổng hai món</dt>
                                <dd>{format(lines.totalFen)}</dd>
                              </dl>
                              <p>
                                {paid ? "Bạn đã trả" : "Phần của bạn"}:{" "}
                                {format(lines.amountDueFen)}. Ví Life của bạn
                                không tính món của Tôn Mỹ.
                              </p>
                              {itemizedBill.stage === "offered" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={itemizedBusy}
                                    onClick={() =>
                                      itemizedAction.current?.("accept")
                                    }
                                  >
                                    Đồng ý, mỗi người trả phần mình
                                  </button>
                                  <button
                                    type="button"
                                    disabled={itemizedBusy}
                                    onClick={() =>
                                      itemizedAction.current?.("decline")
                                    }
                                  >
                                    Không đồng ý
                                  </button>
                                </>
                              )}
                            </section>
                          );
                        })()}
                      {itemizedNotice && <p role="status">{itemizedNotice}</p>}
                    </div>
                  )}
                {companionHere &&
                  dining.seatId === "restaurant-seat-1" &&
                  (companionTalk === "closed" ? (
                    <button
                      type="button"
                      onClick={() => companionAction.current?.("greet")}
                    >
                      Trò chuyện với Tôn Mỹ
                    </button>
                  ) : (
                    <section aria-label="Trò chuyện cùng Tôn Mỹ">
                      <p>
                        <strong>Tôn Mỹ</strong>
                      </p>
                      {companionTalk === "greet" ? (
                        <>
                          <p lang="zh-Hans">你来啦！想吃点什么？</p>
                          <p lang="zh-Latn">
                            Nǐ lái la! Xiǎng chī diǎn shénme?
                          </p>
                          <p>Bạn đến rồi! Bạn muốn ăn món gì?</p>
                          <button
                            type="button"
                            onClick={() => companionAction.current?.("dish")}
                          >
                            Hỏi món Tôn Mỹ thích
                          </button>
                        </>
                      ) : (
                        <>
                          <p lang="zh-Hans">
                            我最喜欢吃饺子。这里的饺子很好吃。
                          </p>
                          <p lang="zh-Latn">
                            Wǒ zuì xǐhuān chī jiǎozi. Zhèlǐ de jiǎozi hěn
                            hǎochī.
                          </p>
                          <p>
                            Tôi thích ăn sủi cảo nhất. Sủi cảo ở đây ngon lắm.
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => companionAction.current?.("closed")}
                      >
                        Quay lại bữa ăn
                      </button>
                    </section>
                  ))}
                {companionHere &&
                  dining.seatId === "restaurant-seat-1" &&
                  dining.visit.meal.phase === "paid" &&
                  companionAnswered &&
                  !companionSaved && (
                    <button
                      type="button"
                      disabled={companionSaving}
                      onClick={() => companionAction.current?.("remember")}
                    >
                      Ghi nhớ bữa ăn cùng Tôn Mỹ
                    </button>
                  )}
                {companionSaved ? (
                  <p role="status">Bạn đã ghi nhớ bữa ăn cùng Tôn Mỹ.</p>
                ) : (
                  companionMessage && <p role="alert">{companionMessage}</p>
                )}
              </RestaurantMealDock>
            ) : (
              <div
                className="pilot-meal-storage"
                role={dining.pending ? "status" : "alert"}
              >
                <p>{dining.pending ? "Đang mở bữa ăn…" : dining.message}</p>
                {!dining.pending && (
                  <button
                    type="button"
                    onClick={() => diningAction.current?.("retry")}
                  >
                    Thử lại
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => diningAction.current?.("stand")}
                >
                  Đứng dậy
                </button>
              </div>
            )}
          </div>
        )}
        {zone === "dongzhimen" && stationDeparture && !stationRecovery && (
          <LifeStationDepartureSign view={stationDeparture} />
        )}
        {(zone === "dongcheng" || zone === "hutong") &&
          placeHours &&
          placeHours.view.state !== "unsupported" && (
            <LifeConvenienceHoursSign
              view={placeHours.view}
              venue={placeHours.venue}
            />
          )}
        {overheard && zone === "pek-arrivals" && (
          <LifeAirportOverheard
            view={overheard}
            join={() => overheardActions.current?.join()}
            dismiss={() => overheardActions.current?.dismiss()}
            toggle={() => overheardActions.current?.toggle()}
          />
        )}
        {!ready && !error && (
          <div className="loading" role="status">
            Đang mở LingoTrip…
          </div>
        )}
      </section>
      {ready && (
        <nav className="life-game-hud-bar" aria-label="Thanh công cụ Life">
          {lifeHudActions
            .filter(({ kind }) => kind !== "wallet" || destination === "china")
            .map(({ kind, title, icon }) => (
              <button
                key={kind}
                data-tool={kind}
                type="button"
                aria-haspopup="dialog"
                disabled={hudBlocked || mapOpen}
                onClick={(event) => {
                  hudTrigger.current = event.currentTarget;
                  setHudPause(true);
                  setHudTool(kind);
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={icon} />
                </svg>
                <span>{title}</span>
              </button>
            ))}
        </nav>
      )}
      {hudTool && (
        <LifeHudTools
          destination={destination}
          worldId={zone}
          kind={hudTool}
          refreshToken={walletRevision + careerRevision + clockRevision}
          onClose={() => {
            setHudPause(false);
            setHudTool(undefined);
            setClockMenuExpanded(false);
            hudTrigger.current?.focus({ preventScroll: true });
          }}
        >
          {standard && hudTool === "wallet" && walletActions}
          {hudTool === "journal" && (
            <LifeCareerJournal
              showEmpty
              destination={destination}
              role={c.role}
              refreshToken={careerRevision + clockRevision}
            />
          )}
          {hudTool === "menu" && (
            <nav aria-label="Điều hướng Life" className="life-game-hud-menu">
              <p>Bạn đang ở {hudLocation}.</p>
              {standard && (
                <p className="life-menu-identity">
                  {c.name} · {lifeRoles[c.role]}
                </p>
              )}
              {standard && zone === "dongcheng" && weather && (
                <p aria-label="Thời tiết trong game" role="status">
                  {weather === "rain"
                    ? "Trời đang mưa."
                    : weather === "cloudy"
                      ? "Trời nhiều mây."
                      : "Trời quang."}
                </p>
              )}
              <button
                type="button"
                aria-expanded={inClockMenu}
                aria-controls="life-menu-clock"
                onClick={() => setClockMenuExpanded((expanded) => !expanded)}
              >
                Đồng hồ và lịch làm việc
              </button>
              <div
                id="life-menu-clock"
                ref={clockMenuHost}
                hidden={!inClockMenu}
              />
              {standard && (
                <details className="life-menu-notes">
                  <summary>Gợi ý khu vực</summary>
                  {fieldNotes}
                </details>
              )}
              {standard ? (
                utilityActions
              ) : (
                <>
                  <a href={lifeEntryHref(destination, "create", standard)}>
                    Chỉnh nhân vật
                  </a>
                  <a href={travelEntryHref}>Chơi chế độ Du lịch</a>
                </>
              )}
            </nav>
          )}
        </LifeHudTools>
      )}
      <div className="life-game-hud-extra">
        <div ref={clockInlineHost} />
        {createPortal(
          <LifeWalkClock
            key={destination}
            scope={{ destination, world: zone || start.world }}
            ready={ready}
            role={c.role}
            refreshToken={clockRevision}
            preview={previewClock}
            inClockMenu={inClockMenu}
            suspended={Boolean(
              training ||
                hudTool ||
                mapOpen ||
                phoneOpen ||
                storyOpen ||
                waterOpen ||
                lodgingMode ||
                hotelNote ||
                apartmentPanel ||
                logisticsPanel ||
                destinationPanel ||
                retailPanel ||
                factoryPanel ||
                officePanel ||
                officeReview?.open ||
                studentPanel ||
                restaurantWorkPanel,
            )}
            previewEpoch={previewEpoch}
            onClockChanged={() => {
              ambientUpdate.current?.();
              if (renewalPreview || weeklyPayPreview)
                setClockRevision((n) => n + 1);
              refreshCareer();
              refreshCompanion.current?.();
              refreshCafeEvening.current?.();
              refreshBistroHours.current?.();
              syncParcel(zone);
              syncQuarantine(zone);
            }}
          />,
          clockMount,
        )}
        {standard ? null : utilityActions}
      </div>
      <div className={standard ? "life-interaction-tray" : "life-inline-tray"}>
        {zone === missedDepartureTargets.world && stationRecovery && (
          <div ref={transitRegion} tabIndex={-1}>
            <LifeTransitRecoveryPanel
              at={stationRecovery.at}
              view={stationRecovery.view}
              pending={transitPending}
              error={transitError}
              onAction={(action) => stationAction.current?.(action)}
              onClose={() => closeStationRecovery.current?.()}
            />
          </div>
        )}
        {zone === marketUrgent.world && urgentPanel && (
          <div ref={urgentRegion} tabIndex={-1}>
            <LifeMarketUrgentPanel
              at={urgentPanel.at}
              view={urgentPanel.view}
              pending={urgentPending}
              wrong={urgentWrong}
              error={urgentError}
              onIntent={(intent) => urgentAction.current?.(intent)}
              onClose={() => closeUrgentPanel.current?.()}
            />
          </div>
        )}
        {zone === "market" && foodPanel && (
          <div ref={foodRegion} tabIndex={-1}>
            {foodPanel.mixed ? (
              <LifeMarketMixedPanel
                key={foodPanel.at}
                at={foodPanel.at}
                stage={foodPanel.cart.state}
                lines={foodPanel.cart.lines}
                weightGrams={
                  "weightGrams" in foodPanel.cart
                    ? foodPanel.cart.weightGrams
                    : undefined
                }
                quote={foodPanel.quote}
                receipt={foodPanel.receipt}
                pending={foodPending}
                error={foodError}
                onAdd={(quantity) => foodAction.current?.("select", quantity)}
                onWeigh={() => foodAction.current?.("weigh")}
                onPack={() => foodAction.current?.("pack")}
                onPay={() => foodAction.current?.("pay")}
                onAbandon={() => foodAction.current?.("cancel")}
                onClose={() => foodAction.current?.("close")}
                onLogistics={
                  c.role === "logistics" && !isFoodShelf(foodPanel.at)
                    ? () => foodAction.current?.("logistics")
                    : undefined
                }
              />
            ) : (
              <LifeMarketFoodPanel
                at={foodPanel.at}
                stage={foodPanel.cart.state}
                quantity={
                  "quantity" in foodPanel.cart
                    ? foodPanel.cart.quantity
                    : undefined
                }
                weightGrams={
                  "weightGrams" in foodPanel.cart
                    ? foodPanel.cart.weightGrams
                    : undefined
                }
                quote={foodPanel.quote}
                receipt={foodPanel.receipt}
                pending={foodPending}
                error={foodError}
                onAdd={(quantity) => foodAction.current?.("select", quantity)}
                onWeigh={() => foodAction.current?.("weigh")}
                onPack={() => foodAction.current?.("pack")}
                onPay={() => foodAction.current?.("pay")}
                onAbandon={() => foodAction.current?.("cancel")}
                onClose={() => foodAction.current?.("close")}
                onLogistics={
                  c.role === "logistics" && foodPanel.at !== "fruit-crate"
                    ? () => foodAction.current?.("logistics")
                    : undefined
                }
              />
            )}
          </div>
        )}
        {zone === lifeSunBirthday.world && birthdayPanel && (
          <LifeSunBirthdayPanel
            at={birthdayPanel.at}
            stage={birthdayPanel.stage}
            busy={birthdayPanel.busy === true}
            hint={birthdayPanel.hint}
            onAct={(type) => birthdayAction.current?.(type)}
            onClose={() => birthdayAction.current?.("close")}
          />
        )}
        {zone === lifeBadmintonCourt.world && badmintonPanel && (
          <LifeBadmintonPanel
            {...badmintonPanel}
            canReturn={badmintonCanReturn}
            onStart={() =>
              badmintonAction.current?.("start", badmintonPanel.session)
            }
            onReturn={() =>
              badmintonAction.current?.("return", badmintonPanel.session)
            }
            onRest={() =>
              badmintonAction.current?.("rest", badmintonPanel.session)
            }
            onClose={() =>
              badmintonAction.current?.("close", badmintonPanel.session)
            }
          />
        )}
        {zone === beihaiWeekend.world && beihaiPanel && (
          <div ref={beihaiPanelRef} tabIndex={-1}>
            <LifeBeihaiWeekendPanel
              at={beihaiPanel.at}
              view={beihaiPanel.view}
              pending={beihaiPending}
              error={beihaiError}
              onAction={(action) => beihaiAction.current?.(action)}
              onClose={() => closeBeihaiPanel.current?.()}
            />
          </div>
        )}
        {rainCardPanel && (
          <div ref={rainCardRegion} tabIndex={-1}>
            <LifeRainCardPanel
              stage={rainCardPanel}
              wrong={rainCardWrong}
              pending={rainCardPending}
              canReturn={rainCanReturn}
              failed={rainCardError}
              onReturn={() =>
                rainCardAction.current?.({
                  kind: "interact",
                  action: { kind: "return" },
                })
              }
              onAnswer={(option) => {
                if (option !== lifeRainRouteReading.correct) {
                  setRainCardWrong(true);
                  return;
                }
                rainCardAction.current?.({
                  kind: "interact",
                  action: { kind: "answer", option },
                });
              }}
              onDecline={() =>
                rainCardAction.current?.({
                  kind: "interact",
                  action: { kind: "decline" },
                })
              }
              onClose={() => closeRainCard.current?.()}
            />
          </div>
        )}
        {studentOrientation && zone === studentOrientationTargets.world && (
          <p>
            Buổi tập trung tân sinh viên diễn ra tại Sân ga mùa hạ. Hãy gặp chị
            Lan trong giờ học.
          </p>
        )}
        {factoryPanel?.kind === "hold" && (
          <LifeFactoryQuarantine
            key={factoryPanel.revision}
            at={factoryPanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={(record) => {
              heldCarton.current = record;
              refreshCareer();
            }}
            close={() => setFactoryPanel(undefined)}
          />
        )}
        {factoryPanel?.kind === "quality" && (
          <LifeFactoryQuality
            key={factoryPanel.revision}
            at={factoryPanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={refreshCareer}
            onQuarantine={() =>
              setFactoryPanel({
                ...factoryPanel,
                kind: "hold",
                revision: factoryPanel.revision + 1,
              })
            }
            close={() => setFactoryPanel(undefined)}
          />
        )}
        {zone === lifeOffice.world &&
          officeReview &&
          (officeReview.open ? (
            <LifeOfficeStoryReview
              branch={officeReview.view.branch}
              record={officeReview.view.record}
              goal={(() => {
                const saved = loadLifeCharacter(destination, storage);
                return saved.state === "saved" &&
                  saved.value.character.role === c.role
                  ? saved.value.character.goal
                  : c.goal;
              })()}
              at={officeReview.at}
              busy={officeReview.busy}
              message={officeReview.message}
              onAction={(action) => officeReviewAction.current?.(action)}
              onClose={() => officeReviewAction.current?.("close")}
            />
          ) : (
            <div className="life-walk-clock">
              <button
                type="button"
                onClick={() => officeReviewAction.current?.("open")}
              >
                Ôn cách báo lịch
              </button>
            </div>
          ))}
        {zone === lifeOffice.world && officeFriendPanel && (
          <LifeOfficeFriendshipPanel
            state={officeFriendPanel.state}
            atCabinet={officeFriendPanel.at === lifeOfficeFriendshipFixture.id}
            busy={officeFriendPanel.busy}
            wrong={officeFriendPanel.wrong}
            fresh={officeFriendPanel.fresh}
            notice={officeFriendPanel.notice}
            act={(choice) => officeFriendAction.current?.(choice)}
            onWork={() => officeFriendAction.current?.("work")}
            onClose={() => officeFriendAction.current?.("close")}
          />
        )}
        {officePanel?.kind === "conflict" && (
          <LifeOfficeConflictPanel
            key={officePanel.revision}
            canApply={roleStillCurrent}
            at={officePanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={refreshCareer}
            close={() => setOfficePanel(undefined)}
          />
        )}
        {officePanel?.kind === "shift" && (
          <LifeOfficeShift
            key={officePanel.revision}
            canApply={roleStillCurrent}
            at={officePanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={refreshCareer}
            onConflict={() =>
              setOfficePanel({
                ...officePanel,
                kind: "conflict",
                revision: officePanel.revision + 1,
              })
            }
            close={() => setOfficePanel(undefined)}
          />
        )}
        {studentPanel?.kind === "classroom" && (
          <LifeStudentClassroomPanel
            key={studentPanel.revision}
            at={studentPanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={refreshCareer}
            close={() => setStudentPanel(undefined)}
          />
        )}
        {studentPanel?.kind === "orientation" && (
          <LifeStudentOrientation
            key={studentPanel.revision}
            at={studentPanel.at}
            context={{ destination, world: zone, role: c.role }}
            storage={storage}
            onProgressChanged={refreshCareer}
            onClassroom={() =>
              setStudentPanel({
                kind: "classroom",
                at: studentClassroomTargets.guide,
                revision: studentPanel.revision + 1,
              })
            }
            close={() => setStudentPanel(undefined)}
          />
        )}
        {restaurantWorkPanel && (
          <LifeRestaurantWorkPanel
            key={restaurantWorkPanel.revision}
            at={restaurantWorkPanel.at}
            context={{ destination, world: zone, role: c.role }}
            storage={storage}
            close={() => setRestaurantWorkPanel(undefined)}
          />
        )}
        {retailPanel?.kind === "refusal" && (
          <LifeRetailRefusal
            key={retailPanel.revision}
            at={retailPanel.at}
            scope={{ mode: "life", destination, world: zone, role: c.role }}
            storage={storage}
            close={() => setRetailPanel(undefined)}
          />
        )}
        {retailPanel?.kind === "substitute" && (
          <LifeRetailPanel
            key={retailPanel.revision}
            at={retailPanel.at}
            context={{ destination, world: zone, role: c.role }}
            storage={storage}
            onRefusal={() =>
              setRetailPanel({
                ...retailPanel,
                kind: "refusal",
                revision: retailPanel.revision + 1,
              })
            }
            close={() => setRetailPanel(undefined)}
          />
        )}
        {nearbyTicket?.state === "active" &&
          nearbyTicket.ticket.stage === "label-checked" &&
          !destinationPanel && (
            <section className="life-walk-clock" aria-label="Xe chờ ở chợ">
              <button
                type="button"
                onClick={() =>
                  setDestinationPanel(logisticsDestinationTargets.cart)
                }
              >
                Đặt hàng ở xe chờ
              </button>
            </section>
          )}
        {destinationPanel && (
          <LifeLogisticsDestinationPanel
            key={destinationPanel}
            at={destinationPanel}
            scope={scope}
            position={avatarPoint}
            onProgressChanged={refreshCareer}
            storage={storage}
            close={() => {
              setDestinationPanel(undefined);
              setLogisticsPanel(undefined);
              setDestinationOffer(false);
            }}
          />
        )}
        {logisticsPanel && !destinationPanel && (
          <LifeActionDock
            returnTo={returnDockFocus}
            dismiss={() => setLogisticsPanel(undefined)}
          >
            <LifeLogisticsPanel
              memoryPreview={previewClock}
              weeklyPayPreview={weeklyPayPreview}
              payRefreshToken={clockRevision + walletRevision}
              weeklyPayPresence={() => weeklyPayPresence.current?.()}
              canApply={roleStillCurrent}
              favorNear={() => isAtMarketFavor(logisticsPanel.at)}
              meetingPresence={() => meetingPresence.current?.()}
              onMeetingChanged={() => ambientUpdate.current?.()}
              key={logisticsPanel.revision}
              at={logisticsPanel.at}
              scope={{ destination, world: zone, role: c.role }}
              storage={storage}
              close={() => setLogisticsPanel(undefined)}
              onProgress={() => {
                refreshCareer();
                syncParcel(zone);
                ambientUpdate.current?.();
              }}
              onWage={() => {
                setWalletRevision((n) => n + 1);
                ambientUpdate.current?.();
              }}
              onDestination={
                destinationOffer &&
                (logisticsPanel.at === logisticsDestinationTargets.manager ||
                  logisticsPanel.at === logisticsDestinationTargets.bench)
                  ? () => {
                      if (
                        logisticsPanel.at ===
                          logisticsDestinationTargets.manager ||
                        logisticsPanel.at === logisticsDestinationTargets.bench
                      )
                        setDestinationPanel(logisticsPanel.at);
                    }
                  : undefined
              }
            />
          </LifeActionDock>
        )}
        {cafePanel && (
          <LifeCafePanel
            {...cafePanel}
            onAction={(a) => cafeInteract.current?.(a)}
            onPay={(bill) => cafeInteract.current?.(bill)}
            onRestart={() => cafeInteract.current?.("restart")}
            onClose={() => cafeInteract.current?.("close")}
          />
        )}
        {bistroPanel && (
          <LifeBistroPanel
            {...bistroPanel}
            onAction={(a) => bistroInteract.current?.(a)}
            onPay={(bill) => bistroInteract.current?.(bill)}
            onRestart={() => bistroInteract.current?.("restart")}
            onClose={() => bistroInteract.current?.("close")}
          />
        )}
        {repairPanel && (
          <section
            className="life-walk-clock life-hotel-note"
            aria-label="Sửa ghế sofa"
            aria-busy={repairPanel.pending}
          >
            <h2>Ghế sofa</h2>
            {!repairPanel.repaired && (
              <p>
                Vỏ đệm bị tuột đường may. Bạn có thể sửa lại mà không tốn tiền.
              </p>
            )}
            {repairPanel.notice && <p role="status">{repairPanel.notice}</p>}
            <button
              type="button"
              disabled={!repairPanel.canAct || repairPanel.pending}
              onClick={() => repairAction.current?.("repair")}
            >
              Sửa vỏ đệm ghế sofa
            </button>
            <button
              type="button"
              onClick={() => repairAction.current?.("close")}
            >
              Quay lại căn hộ
            </button>
          </section>
        )}
        {plantPanel && (
          <section
            className="life-walk-clock life-hotel-note"
            aria-label="Trang trí căn hộ"
            aria-busy={plantPanel.pending}
          >
            <h2>Chậu cây nhỏ</h2>
            {plantPanel.notice && <p role="status">{plantPanel.notice}</p>}
            {!plantPanel.owned ? (
              <button
                type="button"
                disabled={!plantPanel.ready || plantPanel.pending}
                onClick={() => plantAction.current?.("buy")}
              >
                Mua chậu cây · ¥8,00
              </button>
            ) : (
              <>
                <p>
                  {plantPanel.slot
                    ? `Đang đặt: ${lifeHomeDecorSlots[plantPanel.slot].label}.`
                    : "Bạn đã có chậu cây. Hãy chọn một vị trí đặt."}
                </p>
                {(Object.keys(lifeHomeDecorSlots) as LifeHomeDecorSlot[]).map(
                  (slot) => (
                    <button
                      key={slot}
                      type="button"
                      disabled={
                        !plantPanel.ready ||
                        plantPanel.pending ||
                        slot === plantPanel.slot
                      }
                      onClick={() => plantAction.current?.(slot)}
                    >
                      {lifeHomeDecorSlots[slot].label}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={
                    !plantPanel.ready || plantPanel.pending || !plantPanel.slot
                  }
                  onClick={() => plantAction.current?.("remove")}
                >
                  Cất chậu cây
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => plantAction.current?.("lease")}
            >
              Xem hồ sơ thuê
            </button>
            <button
              type="button"
              onClick={() => plantAction.current?.("close")}
            >
              Quay lại căn hộ
            </button>
          </section>
        )}
        {homeCarePanel && (
          <section
            className="life-walk-clock life-hotel-note"
            aria-label={
              homeCarePanel.laundry
                ? "Khu giặt và phơi đồ"
                : "Khu vệ sinh riêng"
            }
            aria-busy={homeCarePanel.pending}
          >
            <h2>
              {homeCarePanel.laundry
                ? "Khu giặt và phơi đồ"
                : "Khu vệ sinh riêng"}
            </h2>
            <p>
              {homeCarePanel.laundry
                ? "Bạn có thể giặt và phơi quần áo mà không cần đổi bộ đang mặc."
                : "Nhân vật thực hiện sinh hoạt sau cửa đóng."}
            </p>
            {homeCarePanel.notice && (
              <p role="status">{homeCarePanel.notice}</p>
            )}
            {(homeCarePanel.laundry
              ? ([homeLaundry.action] as const)
              : (["wash", "shower"] as const)
            ).map((action) => {
              const option =
                action === homeLaundry.action
                  ? {
                      ...homeLaundry,
                      hanzi: "洗衣服、晾衣服",
                      pinyin: "xǐ yīfu, liàng yīfu",
                    }
                  : homeCareActions[action];
              return (
                <button
                  type="button"
                  key={action}
                  disabled={
                    homeCarePanel.pending ||
                    !homeCarePanel.enabled.includes(action)
                  }
                  onClick={() => homeCareAction.current?.(action)}
                >
                  {option.title} ({option.minutes} phút) ·{" "}
                  <span lang="zh-CN">{option.hanzi}</span>{" "}
                  <span lang="zh-Latn">{option.pinyin}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => homeCareAction.current?.("close")}
            >
              Quay lại căn hộ
            </button>
          </section>
        )}
        {wardrobePanel && (
          <section
            className="life-walk-clock life-hotel-note"
            aria-label="Thay trang phục"
            aria-busy={wardrobePanel.pending}
          >
            <h2>Thay trang phục</h2>
            <p>Đang mặc: {lifeOutfits[wardrobePanel.outfit]}.</p>
            {wardrobePanel.notice && (
              <p role="status">{wardrobePanel.notice}</p>
            )}
            {(Object.keys(lifeOutfits) as LifeOutfit[]).map((outfit) => (
              <button
                key={outfit}
                type="button"
                disabled={
                  !wardrobePanel.ready ||
                  wardrobePanel.pending ||
                  outfit === wardrobePanel.outfit
                }
                onClick={() => wardrobeAction.current?.(outfit)}
              >
                {lifeOutfits[outfit]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => wardrobeAction.current?.("close")}
            >
              Quay lại căn hộ
            </button>
          </section>
        )}
        {homeMealPanel && (
          <LifeActionDock
            returnTo={returnDockFocus}
            dismiss={() => homeMealAction.current?.("close")}
          >
            <LifeHomeMealPanel
              showMeal={homeMealPreview}
              cleaning={homeMealPanel.cleaning}
              onWipe={() => homeMealAction.current?.("wipe")}
              target={homeMealPanel.at}
              step={homeMealPanel.step}
              canAct={homeMealPanel.canAct}
              pending={homeMealPanel.pending}
              notice={homeMealPanel.notice}
              onAct={() => homeMealAction.current?.("commit")}
              onClose={() => homeMealAction.current?.("close")}
            />
          </LifeActionDock>
        )}
        {apartmentPanel && (
          <LifeApartmentPanel
            key={apartmentPanel.revision}
            mode={apartmentPanel.mode}
            scope={{ destination, world: zone }}
            storage={storage}
            renewalPreview={renewalPreview}
            refreshToken={clockRevision + walletRevision}
            getRenewalPresence={() => getRenewalPresence.current?.()}
            onClose={() => setApartmentPanel(undefined)}
            onWallet={() => setWalletRevision((value) => value + 1)}
            onClock={() => setClockRevision((value) => value + 1)}
          />
        )}
        {hotelNote && (
          <section
            className="life-walk-clock life-hotel-note"
            aria-label="Lời nhắn của Vương Lệ"
          >
            <strong>Lời nhắn của Vương Lệ</strong>
            <p>
              Hôm trước bạn đã thực hành nhận phòng. Nếu phòng tắm không có nước
              nóng, bạn có thể báo với lễ tân bằng câu sau:
            </p>
            <p lang="zh-Hans">{hotelNote.example}</p>
            <p>{hotelNote.translation}</p>
            <button
              type="button"
              onClick={async () => {
                if (
                  await acknowledgeHotelNote(
                    { destination, world: zone },
                    storage,
                    navigator.locks,
                  )
                ) {
                  setHotelNote(undefined);
                  setHint("Bạn đã đọc lời nhắn của Vương Lệ.");
                } else setNoteError(true);
              }}
            >
              Đã đọc lời nhắn
            </button>
            {noteError && (
              <p role="status">
                Chưa lưu được trạng thái đã đọc. Bạn có thể thử lại.
              </p>
            )}
          </section>
        )}
      </div>
      {!standard && !hudTool && (
        <LifeCareerJournal
          destination={destination}
          role={c.role}
          refreshToken={careerRevision + clockRevision}
        />
      )}
      {!standard && walletActions}
      <dialog
        ref={trainingDialog}
        aria-labelledby="life-training-title"
        onCancel={(event) => {
          event.preventDefault();
          closeTraining();
        }}
      >
        {training && (
          <>
            <header className="dialog-top">
              <h2 id="life-training-title">
                {training === lateCheckoutTargets.policy
                  ? "Bảng dịch vụ khách sạn"
                  : "Thực hành với Vương Lệ"}
              </h2>
              <button type="button" onClick={closeTraining}>
                Đóng
              </button>
            </header>
            {training === lateCheckoutTargets.policy ? (
              <LifeHotelLateCheckout
                at={lateCheckoutTargets.policy}
                scope={{
                  destination,
                  world: lateCheckoutTargets.world,
                  role: c.role,
                }}
                storage={storage}
              />
            ) : (
              <LifeHotelTraining
                role={c.role}
                scope={{ destination, world: lifeHotelTrainingTarget.world }}
                onWalletChanged={() => setWalletRevision((value) => value + 1)}
              />
            )}
          </>
        )}
      </dialog>
      <dialog
        ref={waterDialog}
        aria-labelledby="life-water-title"
        onCancel={(event) => {
          event.preventDefault();
          closeWater();
        }}
      >
        {waterOpen && (
          <>
            <header className="dialog-top">
              <h2 id="life-water-title">Mua nước ở cửa hàng</h2>
              <button
                type="button"
                disabled={waterStatus.state === "busy"}
                onClick={closeWater}
              >
                Đóng
              </button>
            </header>
            <LifeWaterCheckout
              quote={
                waterDraft.current && { amountFen: waterDraft.current.priceFen }
              }
              status={waterStatus}
              onConfirm={() => void payForWater()}
            />
          </>
        )}
      </dialog>
      <dialog
        ref={lodgingDialog}
        aria-labelledby="life-lodging-title"
        onCancel={(event) => {
          event.preventDefault();
          closeLodging();
        }}
      >
        {lodgingMode && (
          <>
            <header className="dialog-top">
              <h2 id="life-lodging-title">
                {lodgingMode === "booking"
                  ? "Đặt phòng tại khách sạn"
                  : "Nghỉ tại khách sạn"}
              </h2>
              <button
                type="button"
                disabled={lodgingStatus.state === "busy"}
                onClick={closeLodging}
              >
                Đóng
              </button>
            </header>
            <LifeLodgingPanel
              mode={lodgingMode}
              status={lodgingStatus}
              plan={lodgingPlan}
              onPlanChange={chooseLodgingPlan}
              onConfirm={() => void confirmLodging()}
            />
          </>
        )}
      </dialog>
      {error && (
        <p className="life-game-notice" role="alert">
          {error}
        </p>
      )}
      {!standard && fieldNotes}
      <p
        className={standard && !hint ? "life-game-sr-only" : "life-game-notice"}
        role="status"
      >
        {hint ||
          "Bấm hoặc chạm vào lối đi để di chuyển. Vị trí khu đi thử được lưu riêng."}
      </p>
    </main>
  );
}

export function LifeStudio({
  destination = "china",
  standard = false,
}: {
  destination?: LifeDestination;
  standard?: boolean;
}) {
  return (
    <main className="life-walk life-studio">
      <header className="life-walk-header">
        <div>
          <p>LINGOTRIP · CUỘC SỐNG MỚI</p>
          <h1>Studio nhân vật</h1>
          <p>
            {standard
              ? "Tạo nhân vật để bắt đầu cuộc sống mới ở Bắc Kinh hoặc London. Bạn có thể quay lại chế độ Du lịch bất cứ lúc nào."
              : "Tạo nhân vật riêng và đi thử ở Bắc Kinh hoặc London."}
          </p>
        </div>
      </header>
      <section className="life-studio-card" aria-label="Tạo nhân vật">
        <LifeCharacterCreator
          destination={destination}
          name="Lữ khách"
          look="traveler-female"
          standard={standard}
          onBack={() => location.assign(travelEntryHref)}
        />
      </section>
    </main>
  );
}
