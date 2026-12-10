import { LifeCharacterCreator } from "./LifeCharacterCreator.tsx";
import {
  rememberLifeDestination,
  resolveLifeEntry,
  travelEntryHref,
} from "./life-entry.ts";
import { StationTicketPractice } from "./StationTicketPractice.tsx";
import {
  stationTicketGate,
  stationTicketMachine,
  stationTicketPreview,
  type StationTicketState,
} from "./station-ticket.ts";
import { londonCafeInterior } from "./london-cafe-interior.ts";
import { londonTubePlatform } from "./london-tube-platform.ts";
import { tutorialStation } from "./tutorial-station.ts";
import {
  physicalSeatPreview,
  physicalSeatTarget,
  physicalSeatTexture,
} from "./physical-seat.ts";
import { MapActionPreview } from "./MapActionPreview.tsx";
import { previewActionAt } from "./map-actions.ts";
import { restaurantMealOverlay } from "./restaurant-meal-overlay.ts";
import { RestaurantMealDock } from "./RestaurantMealDock.tsx";
import { RestaurantGreetingDock } from "./RestaurantGreetingDock.tsx";
import {
  applyRestaurantGreeting,
  createGreetingState,
  restaurantGreetingNpc,
  type GreetingAction,
} from "./restaurant-greeting.ts";
import {
  advanceRestaurantMeal,
  createRestaurantMeal,
  readRestaurantMeal,
  restaurantMealBill,
  restaurantMealStorageKey,
  type RestaurantMeal,
  type RestaurantMealAction,
  type RestaurantMealBill,
  type RestaurantMealPaymentResult,
} from "./restaurant-meal.ts";
import type { PilotSeatId } from "./restaurant-seat.ts";
import {
  defaultRestaurantZoom,
  restaurantZoomSteps,
} from "./restaurant-pilot-controls.ts";
import { marketBagOwnership } from "./market-bag-ownership.ts";
import {
  canPlayMarketOrder,
  marketOrderGrams,
  marketOrderPacking,
  marketOrderScale,
} from "./market-order.ts";
import { marketAppleOffer, marketAppleStock } from "./market-shop.ts";
import { createMarketQuest } from "./market-quest.ts";
import { createJourneySignals } from "./journey-signals.ts";
import {
  inspectInventory,
  type InventoryState,
} from "../../../packages/core/inventory.ts";
import { openAdventureInventory } from "./experience-inventory.ts";
import { marketAppleDelivery } from "./market-shop.ts";
import {
  experiences,
  experienceList,
  experienceId,
  type Experience,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import { loadExperience, saveExperience } from "./experience-save.ts";
import { ListeningDisclosure } from "./ListeningDisclosure.tsx";
import { LocalListening } from "./LocalListening.tsx";
import { PracticePanel } from "./PracticePanel.tsx";
import { QuestPanel } from "./QuestPanel.tsx";
import { loadQuests, saveQuests } from "./quest-save.ts";
import { loadReviews } from "./review-save.ts";
import {
  finishQuestGoal,
  selectQuest,
  nextGoal,
  questPath,
  type QuestProgress,
} from "../../../packages/language/quests.ts";
import {
  orderCorrection,
  orderCorrectionConversation,
} from "../../../packages/language/restaurant-order-correction.ts";
import {
  hutongClue,
  interpretHutongClue,
} from "../../../packages/language/hutong-clue.ts";
import {
  stationGuidance,
  interpretStationGuidance,
} from "../../../packages/language/station-guidance.ts";
import {
  marketWeight,
  interpretMarketWeight,
} from "../../../packages/language/market-weight.ts";
import {
  checkMarketOrderLabel,
  marketOrder,
} from "../../../packages/language/market-order-catalog.ts";
import { ConversationCard } from "./ConversationCard.tsx";
import { findConversation } from "../../../packages/language/conversation-registry.ts";
import { NearbyPanel } from "./NearbyPanel.tsx";
import { ExerciseCard } from "./ExerciseCard.tsx";
import { VocabularyCard } from "./VocabularyCard.tsx";
import { loadStudy, persistStudy, updateStudy, type Study } from "./study.ts";
import { normalizeWordSearch } from "../../../packages/language/search.ts";
import { useReleasedLanguage } from "./released-language.ts";
import { useOfflineSupport } from "./use-offline-support.ts";
import { TripMap } from "./TripMap.tsx";
import { MarketMiniMap, marketMarkerTransform } from "./MarketMiniMap.tsx";
import { SpatialInteriorMiniMap } from "./SpatialInteriorMiniMap.tsx";
import { selectSpatialInteriorMiniMapWorld } from "./spatial-interior-minimap.ts";
import { selectLondonTutorialMiniMapWorld } from "./spatial-minimap-london-tutorial.ts";
import { selectBeijingOutdoorMiniMapWorld } from "./spatial-minimap-beijing-outdoor.ts";
import { selectSpatialBeijingInteriorMiniMapWorld } from "./spatial-minimap-beijing-interiors.ts";
import { WorldAmbience } from "./WorldAmbience.tsx";
import { atmosphereFor, worldNote } from "./world-atmosphere.ts";
import { getChibi } from "./chibi-art.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { isBeijingWorld, worldById } from "../../../packages/core/content.ts";
import {
  advanceHotelCheckIn,
  hotelCheckInPreview,
  hotelCheckInTargets,
  type HotelCheckIn,
} from "./hotel-check-in-preview.ts";
import { HotelElevatorPanel } from "./HotelElevatorPanel.tsx";
import { hotelGuestRoomPortal, hotelPreview } from "./hotel-interior.ts";
import { usesLayeredStation } from "./station-platform.ts";
import {
  stationTrainBoardPortal,
  stationTrainIds,
} from "./station-train-vestibule.ts";
import {
  avatars,
  featureFlags,
  fresh,
  starterKit,
  readProfile,
  type Profile,
} from "../../../packages/core/profile.ts";
import { type Entity, type Point } from "../../../packages/core/world.ts";
import { restore, persist } from "./save.ts";
import type { createGame } from "./scene.ts";
import { usesLayeredMarket } from "./layered-market.ts";
import { getMarketCastArt } from "./market-cast.ts";
import { usesMarketFloor } from "./market-floor-plan.ts";
import { marketFloorRaster } from "./world-art-registry.ts";
import "./styles.css";
import "./modern-hud.css";
import "./restaurant-pilot-hud.css";
import { usesRestaurantPremiumPilot } from "./restaurant-interior.ts";
import { usesCompactSceneDialogue } from "./scene-dialogue-layout.ts";
import "./scene-dialogue-layout.css";

const avatarNames: Record<(typeof avatars)[number], string> = {
  player: "Gạch nung",
  "player-moss": "Rêu non",
  "player-dusk": "Chạng vạng",
  "traveler-male": "Nam",
  "traveler-female": "Nữ",
};

const chibiAvatars = ["traveler-female", "traveler-male"] as const;
const classicAvatars = ["player", "player-moss", "player-dusk"] as const;

type Panel =
  | "profile"
  | "life-creator"
  | "journal"
  | "settings"
  | "nearby"
  | "practice"
  | "vocabulary"
  | "quests"
  | "map"
  | "bag";

type DialogTab = "all" | "talk" | "vocab" | "exercise";

const widePanels = new Set<Panel>([
  "nearby",
  "quests",
  "map",
  "vocabulary",
  "practice",
]);

function ClayPortrait({
  look,
  className = "",
}: {
  look: string;
  className?: string;
}) {
  const asset = getChibi(look);
  if (asset)
    return (
      <img className={"chibi-portrait " + className} src={asset.front} alt="" />
    );
  const index = ["player", "player-moss", "player-dusk", "npc"].indexOf(look);
  return index < 0 ? (
    <img className={className} src={"/art/" + look + ".svg"} alt="" />
  ) : (
    <span
      aria-hidden="true"
      className={"clay-portrait " + className}
      style={{
        backgroundPosition:
          (index % 2 ? "100%" : "0") + " " + (index > 1 ? "100%" : "0"),
      }}
    />
  );
}

function DialogPortrait({ url, look }: { url?: string; look: string }) {
  const [failed, setFailed] = useState(false);
  return url && !failed ? (
    <img
      className="dialog-avatar market-cast-portrait"
      src={url}
      alt=""
      onError={() => setFailed(true)}
    />
  ) : (
    <ClayPortrait className="dialog-avatar" look={look} />
  );
}

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, string> = {
    chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 6v2h10v-2H7Z",
    compass: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2 6-6 2 2-6 6-2Z",
    profile:
      "M20 21H4v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2ZM12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z",
    journal: "M4 19V5a2 2 0 0 1 2-2h13v17H7a3 3 0 0 0-3 1m3-5h12M8 7h7m-7 4h5",
    stamp:
      "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 5a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm1 7h6",
    bag: "M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
    quest: "M7 3h10v18l-5-3-5 3V3Zm3 6h4m-4 4h4",
    settings: "M5 6h14M5 12h14M5 18h14M9 4v4m6 2v4M9 16v4",
    full: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
    close: "m6 6 12 12M18 6 6 18",
    pin: "M19 9c0 5-7 10-7 10S5 14 5 9a7 7 0 0 1 14 0Zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
    arrow: "M4 12h15m-5-5 5 5-5 5",
    check: "m4 12 5 5L20 6",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.compass} />
    </svg>
  );
}

function MiniMap({ profile }: { profile: Profile }) {
  const w = worldById.get(profile.world)!;
  const dot = (p: Point) => ({
    x: (p.x / w.width) * 100,
    y: (p.y / w.height) * 62,
  });
  const here = dot(profile.position);
  return (
    <svg className="mini" viewBox="-4 -4 108 70" aria-hidden="true">
      <rect
        x="0"
        y="0"
        width="100"
        height="62"
        rx="8"
        fill="#223846"
        stroke="#7fb5ac"
        strokeWidth="1.5"
      />
      {w.entities
        .filter((e) => e.label)
        .map((e) => {
          const p = dot(e);
          const fill =
            e.kind === "npc"
              ? "#ffcf78"
              : e.kind === "portal"
                ? "#7cc4ff"
                : "#5eead4";
          return <circle key={e.id} cx={p.x} cy={p.y} r="2.5" fill={fill} />;
        })}
      <circle cx={here.x} cy={here.y} r="6" fill="#f6c478" opacity=".28" />
      <circle
        cx={here.x}
        cy={here.y}
        r="3.5"
        fill="#fff8e8"
        stroke="#1c6e63"
        strokeWidth="1.2"
      />
    </svg>
  );
}

let sessionSerial = 0;

function App({
  experience,
  onChangeExperience,
}: {
  experience: Experience;
  onChangeExperience: (id: ExperienceId) => void;
}) {
  const beijing = experience.id === "beijing";
  const offlineSupport = useOfflineSupport();
  const [profile, setProfile] = useState<Profile>(() =>
      fresh(experience.start),
    ),
    [loaded, setLoaded] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [panel, setPanel] = useState<Panel | null>(null),
    [dialog, setDialog] = useState<Entity | null>(null),
    [dialogTab, setDialogTab] = useState<DialogTab>("all"),
    [nearbyEntity, setNearbyEntity] = useState<Entity | undefined>(undefined),
    [notice, setNotice] = useState(""),
    [storageOk, setStorageOk] = useState(true);
  const [stationTicketState, setStationTicketState] =
    useState<StationTicketState>("idle");
  const [quests, setQuests] = useState(loadQuests);
  const [questStorage, setQuestStorage] = useState(true);
  const questRef = useRef(quests);
  const signals = useRef<ReturnType<typeof createJourneySignals> | null>(null);
  const marketQuest = useRef<ReturnType<typeof createMarketQuest> | null>(null);
  const [, updateMarketQuest] = useState(0);
  const [routeHint, setRouteHint] = useState<string>();
  function keepQuests(progress: QuestProgress, completed?: string) {
    const before = questRef.current;
    questRef.current = progress;
    if (progress.active && progress.active !== before.active)
      signals.current?.quest("start", progress.active);
    if (completed) signals.current?.quest("complete", completed);
    setQuests(progress);
    setQuestStorage(saveQuests(progress));
  }
  const [study, setStudy] = useState<Study>(() => loadStudy(experience.id));
  const [studyFilter, setStudyFilter] = useState<
    "all" | "saved" | "review" | "mastered"
  >("all");
  const [studyQuery, setStudyQuery] = useState("");
  const [sceneWord, setSceneWord] = useState<string | null>(null);
  const [reviewWord, setReviewWord] = useState<string | null>(null);
  const studyRef = useRef(study);
  const [attempt, setAttempt] = useState(0);
  const [inventory, setInventory] = useState<InventoryState>();
  const [inventoryDurable, setInventoryDurable] = useState(true);
  const shop = useRef<ReturnType<typeof openAdventureInventory>>(undefined);
  const [shopQuantity, setShopQuantity] = useState(1);
  const [shopFeedback, setShopFeedback] = useState("");
  const [, refreshAppleOrder] = useState(0);
  const [appleFeedback, setAppleFeedback] = useState("");
  function appleAction(
    action: () => boolean | undefined,
    success: string,
    failure = "Không thể lưu đơn táo. Bạn hãy tải lại trang rồi thử lại.",
  ) {
    if (action()) {
      setAppleFeedback(success);
      refreshAppleOrder((value) => value + 1);
      game.current?.showPackedApples(
        shop.current?.appleOrder()?.phase === "pay",
      );
    } else setAppleFeedback(failure);
  }
  const [correctingOrder, setCorrectingOrder] = useState(false);
  const [clueFeedback, setClueFeedback] = useState("");
  const [bagMark, setBagMark] = useState<"ask" | "inspect" | "return">();
  const [bagFeedback, setBagFeedback] = useState("");
  const [guideFeedback, setGuideFeedback] = useState("");
  const [weightStage, setWeightStage] = useState<
    "initial" | "correct" | "final"
  >();
  const [weightFeedback, setWeightFeedback] = useState("");
  const [orderFeedback, setOrderFeedback] = useState("");
  const [marketEventFeedback, setMarketEventFeedback] = useState("");
  const marketHudPoint = useRef<Point | undefined>(undefined);
  const marketMarker = useRef<SVGGElement>(null);
  function paintMarketHudPoint(position: Point) {
    marketHudPoint.current = position;
    marketMarker.current?.setAttribute(
      "transform",
      marketMarkerTransform(position),
    );
    marketMarker.current?.setAttribute("visibility", "visible");
  }

  const [runtime, setRuntime] = useState<{
    world: string;
    targets: Entity[];
  }>();
  const authoredMessage = dialog?.id.startsWith("dyn:")
    ? dialog.message
    : undefined;
  const staticDialog = dialog?.id.startsWith("dyn:") ? undefined : dialog;
  const viewingCatalog = panel === "vocabulary" || panel === "practice";
  const learning = useReleasedLanguage(
    experience.locale,
    profile.world,
    staticDialog
      ? staticDialog.id + ":" + attempt
      : viewingCatalog
        ? "notebook:" + attempt
        : "",
    staticDialog?.id,
    viewingCatalog,
  );
  const wordsById = learning.words;

  function studyChange(
    id: string,
    action: "seen" | "save" | "known" | "review",
  ) {
    const next = updateStudy(
      studyRef.current,
      id,
      action,
      Date.now(),
      new Set(wordsById.keys()),
    );
    studyRef.current = next;
    setStudy(next);
    if (!persistStudy(next, experience.id))
      setNotice("Không lưu được sổ từ trên thiết bị.");
  }
  const current = useRef(profile),
    host = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLElement>(null),
    mealAnchor = useRef(""),
    mealViewport = useRef({ width: 0, height: 0, stageHeight: 0 }),
    game = useRef<ReturnType<typeof createGame> | null>(null),
    paused = useRef(false),
    timer = useRef<number | undefined>(undefined);
  const section = useRef<HTMLDialogElement>(null),
    nearbyTrigger = useRef<HTMLButtonElement>(null),
    previous = useRef<HTMLElement | null>(null);
  const [pilotControls, setPilotControls] = useState({
    zoom: defaultRestaurantZoom,
    running: false,
  });
  const [pilotSeat, setPilotSeat] = useState<PilotSeatId>();
  const [physicalSeat, setPhysicalSeat] = useState<Entity>();
  const [practiceLamp, setPracticeLamp] = useState(false);
  const [hotelCheckIn, setHotelCheckIn] = useState<HotelCheckIn>("awaiting");
  const [pilotMeal, setPilotMeal] = useState<RestaurantMeal>();
  const pilotMealRef = useRef<RestaurantMeal>(undefined);
  const [mealStorageFailed, setMealStorageFailed] = useState(false);
  const [paymentError, setPaymentError] =
    useState<Exclude<RestaurantMealPaymentResult, "paid">>();
  const [showGreeting, setShowGreeting] = useState(false);
  const [greeting, setGreeting] = useState(createGreetingState);
  const greetingRef = useRef(greeting);
  paused.current = !!(dialog || panel || showGreeting);

  function savePilotMeal(next: RestaurantMeal) {
    try {
      localStorage.setItem(restaurantMealStorageKey, JSON.stringify(next));
      pilotMealRef.current = next;
      setPilotMeal(next);
      setMealStorageFailed(false);
      return true;
    } catch {
      setMealStorageFailed(true);
      return false;
    }
  }

  function beginOrResumeMeal() {
    try {
      const raw = localStorage.getItem(restaurantMealStorageKey);
      const saved = raw ? readRestaurantMeal(JSON.parse(raw)) : undefined;
      if (raw && !saved) {
        setMealStorageFailed(true);
        setPilotMeal(undefined);
        pilotMealRef.current = undefined;
        return;
      }
      if (saved) {
        setPilotMeal(saved);
        pilotMealRef.current = saved;
        const bill = restaurantMealBill(saved);
        if (
          saved.phase === "bill" &&
          bill &&
          shop.current?.restaurantReceipt(bill.id, bill.amountFen)
        ) {
          savePilotMeal(
            advanceRestaurantMeal(saved, { type: "payment-confirmed" }),
          );
        }
      } else {
        savePilotMeal(createRestaurantMeal(crypto.randomUUID()));
      }
    } catch {
      setMealStorageFailed(true);
    }
  }

  function performMealAction(action: RestaurantMealAction) {
    const previous = pilotMealRef.current;
    if (!pilotSeat || !previous || action.type === "payment-confirmed") return;
    const next = advanceRestaurantMeal(previous, action);
    if (next === previous || !savePilotMeal(next)) return;
    if (action.type === "eat") game.current?.pilotEat();
  }

  function payPilotBill(bill: RestaurantMealBill) {
    const previous = pilotMealRef.current;
    if (!pilotSeat || !previous || previous.phase !== "bill") return;
    const expected = restaurantMealBill(previous);
    if (
      !expected ||
      expected.id !== bill.id ||
      expected.amountFen !== bill.amountFen
    )
      return;
    try {
      const raw = localStorage.getItem(restaurantMealStorageKey);
      const saved = raw ? readRestaurantMeal(JSON.parse(raw)) : undefined;
      if (saved?.id !== previous.id || saved.phase !== "bill") {
        setPaymentError("unavailable");
        return;
      }
    } catch {
      setPaymentError("unavailable");
      return;
    }
    const result = shop.current?.payRestaurantMeal(expected) ?? "unavailable";
    if (result !== "paid") setPaymentError(result);
    else {
      setPaymentError(undefined);
      savePilotMeal(
        advanceRestaurantMeal(previous, { type: "payment-confirmed" }),
      );
    }
  }

  function openPilotGreeting(open: boolean) {
    greetingRef.current = createGreetingState();
    setGreeting(greetingRef.current);
    setShowGreeting(open);
  }

  function performGreeting(action: GreetingAction) {
    const previous = greetingRef.current;
    const next = applyRestaurantGreeting(previous, action, {
      npcId: restaurantGreetingNpc.id,
      nearby: game.current?.pilotGreetingNear() ?? false,
      handsFree: !pilotSeat,
    });
    if (next === previous) return;
    if (next.gesture) game.current?.pilotGesture(next.gesture);
    greetingRef.current = next;
    setGreeting(next);
  }

  useEffect(() => {
    let valid = true;
    void restore(experience.id).then((p) => {
      if (valid) {
        current.current = p;
        setProfile(p);
        setLoaded(true);
      }
    });
    return () => {
      valid = false;
    };
  }, [experience.id]);
  function update(p: Profile, immediate = false) {
    current.current = p;
    setProfile(p);
    clearTimeout(timer.current);
    if (immediate) void persist(p, experience.id).then(setStorageOk);
    else
      timer.current = window.setTimeout(
        () => void persist(p, experience.id).then(setStorageOk),
        250,
      );
  }
  const goal = beijing ? nextGoal(quests) : undefined;
  const questTargetRef = useRef<string | undefined>(undefined);
  const currentQuestPath = goal
    ? questPath(profile.world, goal.goal.world)
    : [];
  questTargetRef.current = goal
    ? goal.goal.world === profile.world
      ? goal.goal.npc
      : currentQuestPath[0]?.id
    : undefined;

  useEffect(() => {
    if (!loaded || !host.current) return;
    let disposed = false;
    const localSession = "session-" + ++sessionSerial;
    const journey = createJourneySignals(experience.id, localSession);
    signals.current = journey;
    const stopSignals = journey.subscribe((entry) => {
      // Non-sensitive readiness/ordering marker for integration tests and diagnostics.
      if (stage.current)
        stage.current.dataset.gameSequence = String(entry.sequence);
      marketQuest.current?.observe(entry);
    });
    void import("./scene.ts")
      .then(({ createGame }) => {
        if (disposed || !host.current) return;
        let storage: Storage | undefined;
        try {
          storage = window.localStorage;
        } catch {
          /* only this session */
        }
        const adventureInventory = openAdventureInventory(
          current.current,
          experience.id,
          storage,
          (stock, durable) => {
            setInventory(stock);
            setInventoryDurable(durable);
          },
          journey.marketAction,
          journey.marketPurchase,
          journey.marketDelivery,
          () => current.current.world,
        );
        shop.current = adventureInventory;
        if (beijing && adventureInventory) {
          marketQuest.current = createMarketQuest(
            storage,
            () => localSession,
            adventureInventory.claimMarketPostcard,
            () => updateMarketQuest((x) => x + 1),
            () => adventureInventory.loadMarket().step,
            () => adventureInventory.canBuyMarketApples(2),
          );
          updateMarketQuest((x) => x + 1);
        }
        function resumeDelivery(world: string) {
          const receipt = marketAppleDelivery;
          if (
            world !== receipt.world ||
            !marketQuest.current?.canHandoff(world, receipt.npcId)
          )
            return;
          const actionId = adventureInventory?.committedHutongAppleDelivery();
          if (actionId) journey.marketDelivery(actionId);
        }
        game.current = createGame(host.current, {
          experience: experience.id,
          inventory: adventureInventory,
          dynamicTargets: (world, targets) => setRuntime({ world, targets }),
          observeInteractions: (world, listener) =>
            journey.subscribe((entry) => {
              if (entry.type === "PLAYER_INTERACT")
                listener(entry.payload.entityId);
            }, world),
          get: () => current.current,
          paused: () => paused.current,
          stationTicket: setStationTicketState,
          stationTicketBlocked: setNotice,
          pilotControls: setPilotControls,
          pilotGreeting: openPilotGreeting,
          pilotMealAnchor: (width, height, x, y, zoom) => {
            const world = stage.current;
            if (!world) return;
            const viewport = mealViewport.current;
            if (viewport.width !== width || viewport.height !== height) {
              // Mobile already reserves a strip below the Phaser canvas.
              // Lay out the card against the whole stage, not the shorter canvas.
              mealViewport.current = {
                width,
                height,
                stageHeight: world.clientHeight,
              };
            }
            const point = restaurantMealOverlay(
              width,
              mealViewport.current.stageHeight,
              x,
              y,
              zoom,
            );
            const values = [point.x, point.y, point.width, point.height].map(
              Math.round,
            );
            const key = [...values, point.above].join(":");
            if (key === mealAnchor.current) return;
            mealAnchor.current = key;
            ["x", "y", "w", "h"].forEach((part, i) =>
              world.style.setProperty(`--meal-${part}`, `${values[i]}px`),
            );
            world.style.setProperty(
              "--meal-offset",
              point.above ? "-100%" : "0%",
            );
            world.dataset.mealAnchor = "ready";
          },
          physicalSeat: setPhysicalSeat,
          practiceLamp: setPracticeLamp,
          pilotSeat: (seat) => {
            if (!seat && stage.current) {
              delete stage.current.dataset.mealAnchor;
              mealAnchor.current = "";
            }
            setPilotSeat(seat);
            setPaymentError(undefined);
            if (seat) beginOrResumeMeal();
          },
          questTarget: () => questTargetRef.current,
          nearby: (entity) => {
            journey.near(entity);
            setNearbyEntity(entity);
          },
          ready: (position) => {
            const p = current.current;
            journey.visit(p.world, position ?? p.position);
            if (position && usesMarketFloor(p.world, window.location.search))
              paintMarketHudPoint(position);
            resumeDelivery(p.world);
            game.current?.showPackedApples(
              adventureInventory?.appleOrder()?.phase === "pay",
            );
            setReady(true);
          },
          move: (position, persist = true) => {
            journey.move(position);
            if (persist) update({ ...current.current, position });
            else paintMarketHudPoint(position);
          },
          visit: (world, position) => {
            marketHudPoint.current = undefined;
            const p = current.current;
            journey.visit(world, position);
            resumeDelivery(world);
            const firstVisit = !p.visited.includes(world);
            update(
              {
                ...p,
                world,
                position,
                visited: [...new Set([...p.visited, world])],
                ...(isBeijingWorld(world)
                  ? { journey: p.journey ?? starterKit() }
                  : {}),
              },
              true,
            );
            setNearbyEntity(undefined);
            const title = worldById.get(world)?.title;
            setNotice(
              firstVisit && title ? `Đã khám phá khu mới: ${title}` : "",
            );
          },
          open: (entity) => {
            setAppleFeedback("");
            if (
              canPlayMarketOrder(current.current.world, window.location.search)
            ) {
              const order = adventureInventory?.appleOrder();
              if (entity.id === marketOrderScale && order?.phase === "weigh")
                game.current?.showOrderScale(order.quantity);
              else game.current?.showOrderScale(0);
            }
            setClueFeedback("");
            setBagFeedback("");
            setGuideFeedback("");
            setWeightFeedback("");
            setOrderFeedback("");
            setMarketEventFeedback("");
            const p = current.current;
            setWeightStage(marketQuest.current?.weightAt(p.world, entity.id));
            const mark = marketQuest.current?.bagAt(p.world, entity.id);
            setBagMark(mark);
            if (
              mark === "inspect" &&
              !adventureInventory?.prepareMarketBags()
            ) {
              setNotice("Chưa thể kiểm tra túi giấy. Bạn hãy thử lại.");
              return;
            }
            const correction = marketQuest.current?.correctionAt(
              p.world,
              entity.id,
            );
            setCorrectingOrder(correction === "conversation");
            setRouteHint(
              correction === "tray"
                ? orderCorrection.clue
                : marketQuest.current?.hint(p.world, entity.id),
            );
            journey.interact(entity.id);
            const delivered = game.current?.takeMarketHandoff(entity.id);
            if (delivered) setRouteHint(delivered);
            if (!entity.id.startsWith("dyn:"))
              update(
                {
                  ...p,
                  interactions: [
                    ...new Set([...p.interactions, p.world + "-" + entity.id]),
                  ],
                },
                true,
              );
            setSceneWord(null);
            setDialogTab("all");
            setAttempt((n) => n + 1);
            setDialog(entity);
          },
          blocked: () =>
            setNotice("Chưa tới được điểm này. Thử chọn lối khác."),
        });
      })
      .catch(() => {
        if (!disposed)
          setError("Không mở được game. Tải lại trang để thử lại.");
      });
    const flush = () => {
      clearTimeout(timer.current);
      void persist(current.current, experience.id);
    };
    const hidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      disposed = true;
      stopSignals();
      journey.dispose();
      signals.current = null;
      marketQuest.current = null;
      shop.current = undefined;
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
      clearTimeout(timer.current);
      game.current?.destroy();
      game.current = null;
    };
  }, [loaded]);
  useEffect(() => {
    const el = section.current;
    if ((panel || dialog) && el && !el.open) {
      previous.current = document.activeElement as HTMLElement;
      el.showModal();
    }
    if (panel && el?.open) el.scrollTop = 0;
    if (!panel && !dialog && el?.open) {
      el.close();
      const target = previous.current;
      // A nearby actor can move or disappear before the dialogue closes.
      // Restore the launcher only when it is still usable; otherwise return
      // the player to the stable Nearby control rather than the document body.
      if (target?.isConnected && target !== document.body)
        target.focus({ preventScroll: true });
      if (document.activeElement === document.body)
        nearbyTrigger.current?.focus({ preventScroll: true });
      previous.current = null;
    }
  }, [panel, dialog]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  const w = worldById.get(profile.world)!;
  const layoutQuery = window.location.search;
  const worldObjects = useMemo(() => {
    const authored = w.entities;
    if (!physicalSeatPreview(layoutQuery)) return authored;
    const extra =
      w.id === "london-cafe"
        ? londonCafeInterior(w).entities
        : w.id === "london-tube"
          ? londonTubePlatform(w).entities
          : w.id === "station"
            ? tutorialStation(w).entities
            : [];
    return authored.concat(
      extra.filter(
        (e) =>
          physicalSeatTarget(w.id, e.id, layoutQuery) &&
          !authored.some((base) => base.id === e.id),
      ),
    );
  }, [w, layoutQuery]);

  useEffect(() => {
    const phase = pilotMeal?.phase;
    const plate = !pilotSeat
      ? undefined
      : phase === "served" && pilotMeal && "dishId" in pilotMeal
        ? pilotMeal.dishId
        : phase === "eaten" || phase === "bill" || phase === "paid"
          ? pilotMeal &&
            "dishId" in pilotMeal &&
            pilotMeal.dishId === "beefNoodles"
            ? "noodles-empty"
            : "empty"
          : undefined;
    game.current?.pilotPlate(plate);
  }, [pilotSeat, pilotMeal]);

  const interiorMiniMapWorld = useMemo(
    () =>
      selectSpatialInteriorMiniMapWorld(w, layoutQuery) ??
      selectSpatialBeijingInteriorMiniMapWorld(w, layoutQuery) ??
      selectBeijingOutdoorMiniMapWorld(w, layoutQuery) ??
      selectLondonTutorialMiniMapWorld(w, layoutQuery),
    [w, layoutQuery],
  );
  const applePreview =
    beijing && canPlayMarketOrder(w.id, window.location.search);
  const appleOrder = applePreview ? shop.current?.appleOrder() : undefined;
  const orderOnScale =
    appleOrder?.phase === "weigh" && dialog?.id === marketOrderScale;
  const orderLabel = dialog && marketQuest.current?.orderAt(w.id, dialog.id);
  const marketEventQuestion = dialog && game.current?.marketQuestion(dialog.id);
  const marketEventStatus =
    w.id === "market" ? game.current?.marketEventStatus() : undefined;
  const atmosphere = atmosphereFor(w.theme);
  const note = dialog
    ? (worldNote(w.id, dialog.id, dialog.kind) ??
      ((w.id === "hotel-guest-room" || w.id === stationTrainIds.room) &&
      dialog.kind === "object"
        ? dialog.message
        : undefined))
    : undefined;
  const sceneWords = dialog ? (learning.byPoint.get(dialog.id) ?? []) : [];
  const selectedSceneWord =
    sceneWord && sceneWords.includes(sceneWord) ? sceneWord : sceneWords[0];
  const releasedDialogue = dialog
    ? learning.messages.get(dialog.id)
    : undefined;
  const conversation =
    correctingOrder &&
    dialog?.id === orderCorrection.npc &&
    w.id === orderCorrection.world
      ? orderCorrectionConversation
      : findConversation(w.id, dialog, releasedDialogue?.id);
  const entityExercises = dialog
    ? (learning.exercises.get(dialog.id) ?? [])
    : [];
  function creditQuest() {
    if (!dialog || !conversation) return;
    signals.current?.completeConversation(dialog.id, conversation.id);
    if (
      w.id === hotelCheckInTargets.world &&
      dialog.id === hotelCheckInTargets.reception &&
      conversation.id === hotelCheckInTargets.conversation &&
      hotelCheckInPreview(window.location.search)
    )
      setHotelCheckIn((state) =>
        advanceHotelCheckIn(state, "reservation-confirmed"),
      );

    if (conversation.id === orderCorrectionConversation.id)
      return marketQuest.current?.view(w.id).postcard
        ? "Bạn đã sửa đơn gọi nhầm và nhận một bưu thiếp khu phố."
        : undefined;
    const done = finishQuestGoal(questRef.current, {
      world: w.id,
      npc: dialog.id,
      scenarioId: conversation.id,
      outcome: "complete",
    });
    if (!done) return;
    keepQuests(done.progress, done.reward ? goal?.route.id : undefined);
    return done.reward
      ? "Bạn đã hoàn thành tuyến và nhận huy hiệu “" + done.reward + "”."
      : "Bạn đã hoàn thành " +
          done.count +
          "/" +
          done.total +
          " mục tiêu của tuyến.";
  }
  const seenInteraction = useRef("");
  useEffect(() => {
    const key = attempt + ":" + selectedSceneWord;
    if (
      key !== seenInteraction.current &&
      selectedSceneWord &&
      wordsById.has(selectedSceneWord)
    ) {
      seenInteraction.current = key;
      studyChange(selectedSceneWord, "seen");
    }
    // Record only the card rendered for this interaction.
  }, [selectedSceneWord, wordsById, attempt]);
  const word = dialog
    ? selectedSceneWord
      ? wordsById.get(selectedSceneWord)
      : undefined
    : reviewWord
      ? wordsById.get(reviewWord)
      : undefined;
  const query = normalizeWordSearch(studyQuery);
  const notebookEntries =
    panel === "vocabulary" && !word
      ? Object.values(study)
          .filter((e) => {
            if (studyFilter === "saved" && !e.saved) return false;
            if (studyFilter === "review" && e.mastered) return false;
            if (studyFilter === "mastered" && !e.mastered) return false;
            const card = wordsById.get(e.id);
            return (
              card &&
              [card.zh, card.pinyin, card.vi, card.topic].some((value) =>
                normalizeWordSearch(value).includes(query),
              )
            );
          })
          .sort((a, b) => b.lastSeen - a.lastSeen)
      : [];
  const close = () => {
    setRouteHint(undefined);
    setShopQuantity(1);
    setShopFeedback("");
    if (panel === "nearby") game.current?.cancelNavigation();
    setSceneWord(null);
    setReviewWord(null);
    setDialogTab("all");
    setDialog(null);
    setPanel(null);
  };
  function interact(e: Entity) {
    // When a menu closes, Phaser may tick before the new interaction's frame.
    // Clear the old tap target while the scene is still paused.
    game.current?.cancelNavigation();
    close();
    requestAnimationFrame(() => game.current?.interact(e.id));
  }
  const full = () => {
    const el = stage.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      void el
        .requestFullscreen()
        .catch(() => setNotice("Trình duyệt không hỗ trợ toàn màn hình."));
    } else setNotice("Trình duyệt không hỗ trợ toàn màn hình.");
  };
  const visitedWorlds = profile.visited.filter((id) =>
    experience.worlds.some((q) => q.id === id),
  );
  const switchExperience = (target: string) => {
    const next = experienceId(target);
    if (next === experience.id) return;
    void persist(current.current, experience.id);
    onChangeExperience(next);
  };
  const reviews = loadReviews(experience.id);
  const nowClock = Date.now();
  const wallet = inventory
    ? new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(
        inventory.fen / 100,
      )
    : String(profile.journey?.wallet ?? 0);
  const belongings = inventory
    ? inspectInventory(inventory).filter(
        ({ line }) => line.item !== "passport" && line.item !== "travelBag",
      )
    : [];
  const dueCount = Object.keys(study).filter(
    (id) => !reviews[id] || reviews[id].due <= nowClock,
  ).length;
  useEffect(() => {
    if (ready) signals.current?.reviews(dueCount);
  }, [ready, dueCount]);
  const localQuest = marketQuest.current?.view(profile.world);
  const hasTalkSection = !!(
    routeHint ||
    note ||
    conversation ||
    releasedDialogue ||
    authoredMessage
  );
  const hasVocabSection = sceneWords.length > 0 || !!word;
  const hasExerciseSection = entityExercises.length > 0;
  const sectionCount =
    Number(hasTalkSection) +
    Number(hasVocabSection) +
    Number(hasExerciseSection);
  const activeDialogTab =
    dialogTab === "talk" && !hasTalkSection
      ? "all"
      : dialogTab === "vocab" && !hasVocabSection
        ? "all"
        : dialogTab === "exercise" && !hasExerciseSection
          ? "all"
          : dialogTab;
  const spatialMarket = usesMarketFloor(w.id, window.location.search);
  const offlineLearning = learning.state === "unavailable" && !navigator.onLine;
  const canPracticeHotelCheckIn =
    w.id === hotelCheckInTargets.world &&
    hotelCheckInPreview(layoutQuery) &&
    hotelPreview(layoutQuery);
  const showDemoKeyGuide =
    canPracticeHotelCheckIn &&
    dialog?.id === hotelCheckInTargets.reception &&
    hotelCheckIn === "ready";
  const showDemoKeyStand =
    canPracticeHotelCheckIn &&
    dialog?.id === hotelCheckInTargets.keyStand &&
    hotelCheckIn !== "awaiting";
  function routeToHotelPracticeTarget(id: string) {
    if (
      current.current.world !== hotelCheckInTargets.world ||
      !canPracticeHotelCheckIn
    )
      return;
    const target = w.entities.find((entity) => entity.id === id);
    if (target) interact(target);
  }
  const showHotelFloorSelector =
    w.id === "hotel" &&
    dialog?.id === "floor-directory" &&
    dialog.kind === "object" &&
    hotelPreview(window.location.search);
  const mapAction =
    dialog?.kind === "object"
      ? previewActionAt(w.id, dialog.id, window.location.search)
      : undefined;
  const stationTicketAction =
    dialog?.kind === "object" &&
    stationTicketPreview(w.id, window.location.search) &&
    (dialog.id === stationTicketMachine || dialog.id === stationTicketGate);
  const seatAction =
    dialog?.kind === "object" && physicalSeatTexture(profile.avatar)
      ? physicalSeatTarget(w.id, dialog.id, window.location.search)
      : undefined;
  const lampAction =
    w.id === "hotel-guest-room" &&
    dialog?.id === "guest-room-lamp" &&
    physicalSeatPreview(layoutQuery);
  const pointLearningMessage =
    learning.state === "loading"
      ? "Đang kiểm tra học liệu…"
      : (authoredMessage ??
        (offlineLearning
          ? spatialMarket && dialog?.id === "fruit-crate"
            ? "Bạn đang ngoại tuyến. Hãy kết nối mạng để mở thẻ từ ở sạp trái cây."
            : routeHint
              ? undefined
              : "Bạn đang ngoại tuyến. Hãy kết nối mạng để kiểm tra học liệu tại điểm này."
          : showHotelFloorSelector ||
              showDemoKeyStand ||
              mapAction ||
              seatAction ||
              stationTicketAction
            ? undefined
            : "Điểm này hiện chỉ để khám phá."));

  const vendorDock = dialog?.id === "sun" && spatialMarket;
  const conversationCard =
    dialog &&
    conversation &&
    (activeDialogTab === "all" || activeDialogTab === "talk") ? (
      <ConversationCard
        key={conversation.id + ":" + attempt}
        scenario={conversation}
        npcLabel={dialog.role || "Nhân viên"}
        locale={experience.locale}
        onComplete={creditQuest}
        onQuest={() => {
          close();
          setPanel("quests");
        }}
      />
    ) : null;
  const vocabularyDock =
    spatialMarket &&
    dialog?.id === "fruit-crate" &&
    Boolean(word) &&
    !orderLabel &&
    !marketEventQuestion &&
    activeDialogTab !== "exercise";
  const dialoguePortraitUrl = vendorDock
    ? marketFloorRaster.sun.url
    : dialog && usesLayeredMarket(w.id, window.location.search)
      ? getMarketCastArt(dialog.id)?.url
      : undefined;
  const isWideDialog = !!dialog || (panel !== null && widePanels.has(panel));
  const modernHud =
    new URLSearchParams(window.location.search).get("hud") !== "legacy";
  const compactSceneDialogue =
    dialog &&
    usesCompactSceneDialogue({
      worldId: w.id,
      modernHud,
      layeredScene: !!interiorMiniMapWorld,
      entityKind: dialog.kind,
      overlaidPanel: panel,
      existingSceneDock: vendorDock || vocabularyDock,
      learningPending: learning.state === "loading",
      conversationOrSample: !!(conversation || releasedDialogue),
      specialActivity: !!(
        showHotelFloorSelector ||
        showDemoKeyGuide ||
        showDemoKeyStand ||
        orderLabel ||
        (applePreview &&
          (dialog.id === marketOrderScale ||
            dialog.id === marketOrderPacking)) ||
        marketEventQuestion ||
        marketEventFeedback ||
        marketQuest.current?.guideAt(w.id, dialog.id) ||
        guideFeedback ||
        marketQuest.current?.decodeAt(w.id, dialog.id) ||
        clueFeedback ||
        marketQuest.current?.collectAt(w.id, dialog.id) ||
        bagMark ||
        weightFeedback
      ),
      vocabularyCount: Math.max(sceneWords.length, Number(Boolean(word))),
      exerciseCount: entityExercises.length,
      sectionCount,
      plainText: [routeHint, note, note ? undefined : pointLearningMessage]
        .filter(Boolean)
        .join(" "),
    });

  return (
    <main
      className={profile.settings.largeText ? "app large" : "app"}
      data-hud={modernHud ? "modern" : undefined}
      data-visual-hud={
        usesRestaurantPremiumPilot(w.id, layoutQuery)
          ? "restaurant-3d"
          : undefined
      }
    >
      <header className="top">
        <div className="brand">
          <img src="/icon.svg" alt="" width="40" height="40" />
          <div>
            <strong>
              Lingo<span>Trip</span>
            </strong>
            <small>NHẬT KÝ VIỄN DU</small>
          </div>
        </div>
        <div className="top-actions">
          <label className="trip-switcher">
            <span className="dot" aria-hidden="true" />
            <select
              aria-label="Chuyển hành trình nhanh"
              value={experience.id}
              disabled={!loaded}
              onChange={(event) => switchExperience(event.target.value)}
            >
              {experienceList.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.title}
                </option>
              ))}
            </select>
          </label>
          <button
            className="player"
            aria-label="Hồ sơ lữ khách"
            type="button"
            disabled={!loaded}
            onClick={() => setPanel("profile")}
          >
            <span className="avatar">
              <ClayPortrait look={profile.avatar} />
            </span>
            <span>
              <b>{profile.name}</b>
              <small>Chế độ khách</small>
            </span>
            <Icon name="profile" size={16} />
          </button>
        </div>
      </header>
      <div className="intro">
        <div className="intro-copy">
          <span className="eyebrow">
            <span>01</span> / {experience.region.toUpperCase()}
          </span>
          <h1>
            {modernHud ? (
              w.title
            ) : (
              <>
                Chào,{" "}
                <em>
                  {profile.name === "Lữ khách" ? "lữ khách" : profile.name}.
                </em>
              </>
            )}
          </h1>
          <p>
            {beijing && !profile.journey
              ? "Một chuyến đi mới bắt đầu ở sân ga nhỏ."
              : experience.intro}
          </p>
        </div>
        <button
          className="progress"
          aria-label={profile.journey ? "Túi đồ và hộ chiếu" : "Số điểm đã ghé"}
          type="button"
          onClick={() => setPanel(profile.journey ? "bag" : "journal")}
        >
          <Icon name={profile.journey ? "bag" : "pin"} />
          <div>
            <strong>
              {profile.journey
                ? wallet + " CNY"
                : visitedWorlds.length + " / " + experience.worlds.length}
            </strong>
            <small>
              {profile.journey
                ? `VÍ · ${visitedWorlds.length}/${experience.worlds.length} KHU`
                : "ĐIỂM ĐÃ GHÉ"}
            </small>
          </div>
        </button>
      </div>
      <section
        className="stage"
        ref={stage}
        aria-label="Thế giới trò chơi"
        data-world={w.id}
        data-atmosphere={atmosphere?.sound}
        data-still={profile.settings.reducedMotion ? "true" : undefined}
        data-position={`${profile.position.x.toFixed(2)},${profile.position.y.toFixed(2)}`}
      >
        <div className="world" ref={host} />
        {ready &&
          !dialog &&
          !panel &&
          usesRestaurantPremiumPilot(w.id, layoutQuery) && (
            <div
              className="pilot-action-bar"
              role="group"
              aria-label="Góc nhìn và di chuyển"
            >
              <button
                type="button"
                aria-label="Thu nhỏ"
                disabled={pilotControls.zoom === 0}
                onClick={() => game.current?.pilotCommand("out")}
              >
                −
              </button>
              <button
                type="button"
                aria-label="Phóng to"
                disabled={pilotControls.zoom === restaurantZoomSteps.length - 1}
                onClick={() => game.current?.pilotCommand("in")}
              >
                +
              </button>
              <button
                type="button"
                disabled={!!pilotSeat || showGreeting}
                aria-pressed={pilotControls.running}
                onClick={() => game.current?.pilotCommand("run")}
              >
                Chạy
              </button>
              <button
                type="button"
                disabled={!!pilotSeat || showGreeting}
                onClick={() => game.current?.pilotCommand("jump")}
              >
                Nhảy
              </button>
            </div>
          )}
        {ready &&
          !dialog &&
          !panel &&
          !showGreeting &&
          !pilotSeat &&
          usesRestaurantPremiumPilot(w.id, layoutQuery) && (
            <div
              className="pilot-life-actions"
              role="group"
              aria-label="Tương tác đời sống"
            >
              <button
                type="button"
                onClick={() => game.current?.pilotFindSeat()}
              >
                Tìm ghế ngồi
              </button>
              <button
                type="button"
                onClick={() => game.current?.pilotVisitGreeting()}
              >
                Chào Cao Giai
              </button>
            </div>
          )}
        {ready && physicalSeat && !dialog && !panel && (
          <div
            className="pilot-life-actions"
            role="group"
            aria-label="Chỗ ngồi trong map"
          >
            <button type="button" onClick={() => game.current?.standFromSeat()}>
              Đứng dậy
            </button>
          </div>
        )}
        {ready && pilotSeat && !dialog && !panel && (
          <div className="pilot-meal-overlay">
            {pilotMeal && (
              <RestaurantMealDock
                state={pilotMeal}
                balanceFen={inventory?.fen}
                paymentError={paymentError}
                onAction={performMealAction}
                onPay={payPilotBill}
                onStand={() => game.current?.pilotStand()}
                onRestart={
                  pilotMeal.phase === "paid" && !mealStorageFailed
                    ? () =>
                        savePilotMeal(createRestaurantMeal(crypto.randomUUID()))
                    : undefined
                }
              />
            )}
            {mealStorageFailed && (
              <div className="pilot-meal-storage" role="alert">
                Không lưu được bữa ăn trên thiết bị.
                {!pilotMeal && (
                  <button
                    type="button"
                    onClick={() => game.current?.pilotStand()}
                  >
                    Đứng dậy
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {atmosphere && <div className="scene-light" aria-hidden="true" />}
        {!ready && (
          <div className="loading" role="status">
            {error || `Đang mở ${w.title}…`}
          </div>
        )}
        {!modernHud && (
          <div className="location">
            <Icon name="pin" size={18} />
            <div>
              <strong>{w.title}</strong>
              <small>{atmosphere?.caption || w.subtitle}</small>
            </div>
          </div>
        )}
        <button
          className="map-box map-button"
          type="button"
          aria-label="Bản đồ hành trình"
          onClick={() => setPanel("map")}
        >
          {spatialMarket ? (
            <MarketMiniMap
              position={marketHudPoint.current}
              marker={marketMarker}
              objective={questTargetRef.current}
              dynamic={runtime?.world === w.id ? runtime.targets : []}
            />
          ) : interiorMiniMapWorld ? (
            <SpatialInteriorMiniMap
              world={interiorMiniMapWorld}
              position={profile.position}
              objective={questTargetRef.current}
            />
          ) : (
            <MiniMap profile={profile} />
          )}
          <small>
            BẢN ĐỒ · {visitedWorlds.length}/{experience.worlds.length}
          </small>
        </button>
        {/* Native modal inertness prevents interaction without unmounting the
            contextual launcher (which would discard keyboard focus). */}
        {nearbyEntity && ready && (
          <button
            type="button"
            key={nearbyEntity.id}
            className="proximity-chip"
            aria-label={"Mở nhanh: " + nearbyEntity.label}
            onClick={() => interact(nearbyEntity)}
          >
            <Icon
              name={nearbyEntity.kind === "portal" ? "arrow" : "compass"}
              size={16}
            />
            <span>{nearbyEntity.label}</span>
            <kbd>E</kbd>
          </button>
        )}
        <div className="game-controls">
          <WorldAmbience
            theme={w.theme}
            paused={!ready || !!dialog || !!panel}
          />
          <button
            type="button"
            title="Toàn màn hình"
            aria-label="Toàn màn hình"
            onClick={full}
          >
            <Icon name="full" />
          </button>
          <button
            type="button"
            ref={nearbyTrigger}
            className="explore-btn"
            title="Tương tác quanh đây"
            aria-label="Tương tác quanh đây"
            disabled={!ready}
            onClick={() => {
              game.current?.cancelNavigation();
              setPanel("nearby");
            }}
          >
            <Icon name="compass" />
            <span>{modernHud ? "Quanh đây" : "Tương tác"}</span>
          </button>
        </div>
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
      </section>
      {usesRestaurantPremiumPilot(w.id, layoutQuery) &&
        !dialog &&
        !panel &&
        showGreeting && (
          <div className="pilot-life-dock">
            <RestaurantGreetingDock
              npc={restaurantGreetingNpc.id}
              state={greeting}
              onAction={performGreeting}
              onClose={() => openPilotGreeting(false)}
            />
          </div>
        )}

      <footer className="hud">
        <div className="hints">
          {nearbyEntity && ready ? (
            <button
              type="button"
              key={nearbyEntity.id}
              className="proximity-chip-inline"
              aria-label={"Mở nhanh: " + nearbyEntity.label}
              onClick={() => interact(nearbyEntity)}
            >
              <Icon
                name={
                  nearbyEntity.kind === "npc"
                    ? "chat"
                    : nearbyEntity.kind === "portal"
                      ? "arrow"
                      : "compass"
                }
                size={18}
              />
              <span className="quick-action-copy">
                <strong>
                  {nearbyEntity.kind === "npc"
                    ? "Nói chuyện"
                    : nearbyEntity.kind === "portal"
                      ? "Đi qua"
                      : "Xem điểm này"}
                </strong>
                <span>{nearbyEntity.label}</span>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          ) : (
            <>
              <span className="touch-tip">
                Chạm sàn để đi. Chạm nhân vật hoặc đồ vật để tương tác.
              </span>
              <span className="mouse-tip">
                <kbd>WASD</kbd> / bấm sàn để đi · <kbd>E</kbd> mở điểm gần nhất
              </span>
            </>
          )}
          <span className="mouse-tip">
            {nearbyEntity && ready && !dialog && !panel
              ? `Đứng cạnh: ${nearbyEntity.label} · bấm E để mở`
              : null}
          </span>
        </div>
        <div className="tools">
          {beijing && (
            <button
              type="button"
              disabled={!loaded}
              className="quests-tool"
              aria-label="Nhiệm vụ"
              aria-pressed={panel === "quests"}
              onClick={() => setPanel("quests")}
            >
              <Icon name="quest" /> <span>Nhiệm vụ</span>
              {goal && (
                <span className="tool-badge" aria-hidden="true">
                  {goal.index}/{goal.route.goals.length}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            aria-pressed={panel === "journal"}
            onClick={() => setPanel("journal")}
          >
            <Icon name="stamp" /> <span>Nhật ký</span>
          </button>
          <button
            type="button"
            aria-label="Sổ từ"
            aria-pressed={panel === "vocabulary" || panel === "practice"}
            onClick={() => {
              setAttempt((n) => n + 1);
              setPanel("vocabulary");
            }}
          >
            <Icon name="journal" /> <span>Sổ từ</span>
            {dueCount > 0 && (
              <span className="tool-badge" aria-hidden="true">
                {dueCount}
              </span>
            )}
          </button>
          {profile.journey && (
            <button
              type="button"
              aria-pressed={panel === "bag"}
              onClick={() => setPanel("bag")}
            >
              <Icon name="bag" /> <span>Túi đồ</span>
            </button>
          )}
          <button
            type="button"
            aria-pressed={panel === "settings"}
            onClick={() => setPanel("settings")}
          >
            <Icon name="settings" /> <span>Cài đặt</span>
          </button>
        </div>
      </footer>
      {goal && (
        <button
          type="button"
          className="quest-tracker"
          onClick={() => setPanel("quests")}
        >
          <Icon name="quest" size={18} />
          <span>
            <strong>
              {goal.route.title} ({goal.index}/{goal.route.goals.length})
            </strong>
            {goal.goal.text}
          </span>
          <Icon name="arrow" size={16} />
        </button>
      )}
      <div className="footnote">
        <span>
          <Icon name={storageOk ? "check" : "sun"} size={15} />{" "}
          {storageOk
            ? "Tiến độ lưu trên thiết bị"
            : "Không thể lưu trên thiết bị này"}
        </span>
        <span role="status">
          LingoTrip{offlineSupport ? " · Hỗ trợ ngoại tuyến đang bật" : ""}
        </span>
      </div>
      <dialog
        ref={section}
        className={
          vendorDock
            ? "dialog-scene dialog-vendor-dock"
            : vocabularyDock
              ? "dialog-scene dialog-vocab-dock"
              : dialog?.id === "dyn:market-attendant" &&
                  usesLayeredMarket(w.id, window.location.search)
                ? "dialog-scene"
                : compactSceneDialogue
                  ? "dialog-scene-compact"
                  : isWideDialog
                    ? "dialog-wide"
                    : undefined
        }
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        aria-labelledby="panel-title"
      >
        {dialog ? (
          <>
            <div className="dialog-top">
              <div className="dialog-hero">
                {!mapAction &&
                  !seatAction &&
                  !lampAction &&
                  !stationTicketAction && (
                    <DialogPortrait
                      key={dialoguePortraitUrl ?? dialog.id}
                      url={dialoguePortraitUrl}
                      look={
                        dialog.kind === "npc" ? dialog.look || "npc" : "object"
                      }
                    />
                  )}
                <div className="dialog-hero-text">
                  <div className="eyebrow">
                    {dialog.role ||
                      (dialog.kind === "npc"
                        ? "GẶP GỠ"
                        : mapAction || stationTicketAction
                          ? "THAO TÁC THỬ"
                          : "KHÁM PHÁ")}
                  </div>
                  <h2 id="panel-title">{dialog.label}</h2>
                </div>
              </div>
              <button
                className="close"
                type="button"
                aria-label="Đóng"
                onClick={close}
              >
                <Icon name="close" />
              </button>
            </div>
            {/* The dock opens on the authored conversation; shop and other
                activities remain below it in the same scroll container. */}
            {vendorDock && conversationCard}
            {routeHint && (
              <section className="word-card" aria-label="Chỉ dẫn nhiệm vụ">
                <p>{routeHint}</p>
              </section>
            )}
            {beijing &&
              w.id === "market" &&
              dialog.id === marketAppleOffer.npc &&
              inventory && (
                <details className="word-card market-shop">
                  <summary>Mở quầy trái cây</summary>
                  <p>
                    Còn {marketAppleStock(inventory)} quả táo. Giá 2 CNY mỗi
                    quả, dùng tiền trong trò chơi.
                  </p>
                  {(!appleOrder ||
                    appleOrder.phase === "paid" ||
                    !applePreview) && (
                    <label>
                      Số quả táo
                      <select
                        value={shopQuantity}
                        onChange={(e) =>
                          setShopQuantity(Number(e.target.value))
                        }
                      >
                        {[1, 2, 3, 4, 5].map((count) => (
                          <option value={count} key={count}>
                            {count} quả táo
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {applePreview ? (
                    <section aria-label="Đơn mua táo">
                      {appleOrder?.phase === "weigh" && (
                        <p>
                          Bạn hãy mang {appleOrder.quantity} quả táo đến cân ở
                          quầy tính tiền.
                        </p>
                      )}
                      {appleOrder?.phase === "pack" && (
                        <p>Bạn hãy mang táo đến bàn đóng gói.</p>
                      )}
                      {appleOrder?.phase === "pay" && (
                        <>
                          <p>
                            Túi có {appleOrder.quantity} quả táo. Tổng cộng{" "}
                            {(appleOrder.quantity * marketAppleOffer.unitFen) /
                              100}{" "}
                            CNY.
                          </p>
                          <button
                            type="button"
                            className="primary"
                            onClick={() =>
                              appleAction(
                                () => shop.current?.payAppleOrder(),
                                "",
                                "Không thể thanh toán. Bạn hãy kiểm tra số dư, hàng còn lại hoặc tải lại trang.",
                              )
                            }
                          >
                            Thanh toán và nhận táo
                          </button>
                        </>
                      )}
                      {appleOrder?.phase === "paid" && (
                        <p role="status">
                          Bạn đã thanh toán{" "}
                          {(appleOrder.quantity * marketAppleOffer.unitFen) /
                            100}{" "}
                          CNY. {appleOrder.quantity} quả táo đã được cất vào
                          hành lý.
                        </p>
                      )}
                      {!appleOrder || appleOrder.phase === "paid" ? (
                        <button
                          type="button"
                          className="primary"
                          disabled={
                            !inventoryDurable ||
                            !shop.current?.canBuyMarketApples(shopQuantity)
                          }
                          onClick={() =>
                            appleAction(
                              () => shop.current?.startAppleOrder(shopQuantity),
                              "",
                            )
                          }
                        >
                          Bắt đầu đơn táo
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            appleAction(
                              () => shop.current?.cancelAppleOrder(),
                              "Bạn đã hủy đơn. Ví và hàng trong túi không thay đổi.",
                            )
                          }
                        >
                          Hủy đơn táo
                        </button>
                      )}
                      {!inventoryDurable && (
                        <p>Không thể lưu đơn trên thiết bị này.</p>
                      )}
                      {appleFeedback && <p role="status">{appleFeedback}</p>}
                    </section>
                  ) : (
                    <button
                      type="button"
                      className="primary"
                      disabled={!shop.current?.canBuyMarketApples(shopQuantity)}
                      onClick={() => {
                        if (shop.current?.buyMarketApples(shopQuantity))
                          setShopFeedback(
                            `Bạn đã mua ${shopQuantity} quả táo và cất vào hành lý.`,
                          );
                      }}
                    >
                      Mua táo
                    </button>
                  )}
                  {shopFeedback && <p role="status">{shopFeedback}</p>}
                </details>
              )}
            {applePreview &&
              dialog.id === marketOrderScale &&
              (orderOnScale || appleFeedback) && (
                <section
                  className="word-card"
                  aria-label="Cân táo cho đơn hàng"
                >
                  <h3>Cân táo cho đơn hàng</h3>
                  {orderOnScale && (
                    <>
                      <p>
                        Cân hiển thị {marketOrderGrams(appleOrder.quantity)} g.
                        Bạn đọc được khối lượng nào?
                      </p>
                      <p lang="zh-Hans">请问，这些苹果有多重？</p>
                      {[
                        marketOrderGrams(appleOrder.quantity) - 20,
                        marketOrderGrams(appleOrder.quantity),
                        marketOrderGrams(appleOrder.quantity) + 30,
                      ].map((grams) => (
                        <button
                          type="button"
                          key={grams}
                          onClick={() =>
                            appleAction(
                              () => shop.current?.weighAppleOrder(grams),
                              "Bạn đã cân xong. Hãy mang táo đến bàn đóng gói.",
                              grams === marketOrderGrams(appleOrder.quantity)
                                ? undefined
                                : "Chưa đúng số trên cân. Bạn hãy đọc lại số gam.",
                            )
                          }
                        >
                          {grams} g
                        </button>
                      ))}
                    </>
                  )}
                  {appleFeedback && <p role="status">{appleFeedback}</p>}
                </section>
              )}
            {applePreview &&
              dialog.id === marketOrderPacking &&
              (appleOrder?.phase === "pack" || appleFeedback) && (
                <section className="word-card" aria-label="Đóng gói đơn táo">
                  <h3>Đóng gói đơn táo</h3>
                  {appleOrder?.phase === "pack" && (
                    <>
                      <p>
                        Bạn hãy cho {appleOrder.quantity} quả táo đã cân vào túi
                        giấy.
                      </p>
                      <button
                        type="button"
                        className="primary"
                        onClick={() =>
                          appleAction(
                            () => shop.current?.packAppleOrder(),
                            "Bạn đã đóng túi. Hãy gặp Tôn Mỹ để thanh toán và nhận táo.",
                          )
                        }
                      >
                        Đóng gói táo
                      </button>
                    </>
                  )}
                  {appleFeedback && <p role="status">{appleFeedback}</p>}
                </section>
              )}
            {(marketQuest.current?.guideAt(w.id, dialog.id) ||
              guideFeedback) && (
              <section
                className="word-card"
                aria-label="Chỉ đường đến ga Đông Trực Môn"
              >
                <h3>Chỉ đường đến ga Đông Trực Môn</h3>
                <p lang="zh-Hans">{stationGuidance.requestZh}</p>
                <p>{stationGuidance.requestVi}</p>
                {marketQuest.current?.guideAt(w.id, dialog.id) &&
                  stationGuidance.options.map((option) => (
                    <button
                      type="button"
                      className="secondary"
                      key={option.id}
                      onClick={() => {
                        if (!marketQuest.current?.guideAt(w.id, dialog.id))
                          return;
                        const result = interpretStationGuidance(option.id);
                        if (!result) return;
                        setGuideFeedback(result.feedback);
                        signals.current?.answer(
                          result.correct ? "correct" : "wrong",
                          stationGuidance.id,
                          stationGuidance.skill,
                        );
                      }}
                    >
                      <span lang="zh-Hans">{option.zh}</span>
                      <small>{option.vi}</small>
                    </button>
                  ))}
                {guideFeedback && <p role="status">{guideFeedback}</p>}
              </section>
            )}
            {(marketEventQuestion || marketEventFeedback) && (
              <section className="word-card" aria-label="Câu hỏi của sự kiện">
                {marketEventQuestion && (
                  <>
                    <p>{marketEventQuestion.prompt}</p>
                    {marketEventQuestion.options.map((option) => (
                      <button
                        type="button"
                        className="secondary"
                        lang="zh-Hans"
                        key={option.id}
                        onClick={() => {
                          const result = game.current?.answerMarketQuestion(
                            dialog.id,
                            option.id,
                          );
                          if (result) setMarketEventFeedback(result.feedback);
                        }}
                      >
                        {option.zh}
                      </button>
                    ))}
                  </>
                )}
                {marketEventFeedback && (
                  <p role="status">{marketEventFeedback}</p>
                )}
              </section>
            )}
            {(orderLabel || orderFeedback) && (
              <section
                className="word-card"
                aria-label="Đối chiếu nhãn trên phiếu"
              >
                <h3>Đối chiếu nhãn trên phiếu</h3>
                {orderLabel && (
                  <>
                    <p>
                      Bạn hãy chọn nhãn tiếng Trung cho món ghi trên phiếu:{" "}
                      <strong>{orderLabel.vi}</strong>.
                    </p>
                    {orderLabel.choices.map((option) => (
                      <button
                        type="button"
                        className="secondary"
                        key={option.id}
                        lang="zh-Hans"
                        onClick={() => {
                          const currentLabel = marketQuest.current?.orderAt(
                            w.id,
                            dialog.id,
                          );
                          if (!currentLabel) return;
                          const correct = checkMarketOrderLabel(
                            currentLabel.id,
                            option.id,
                          );
                          if (correct === undefined) return;
                          setOrderFeedback(
                            correct
                              ? `Bạn đã đối chiếu đúng món: ${currentLabel.vi}.`
                              : "Nhãn này không khớp với món trên phiếu. Bạn hãy thử lại.",
                          );
                          signals.current?.answer(
                            correct ? "correct" : "wrong",
                            currentLabel.id,
                            marketOrder.skill,
                          );
                        }}
                      >
                        {option.zh}
                      </button>
                    ))}
                  </>
                )}
                {orderFeedback && <p role="status">{orderFeedback}</p>}
              </section>
            )}
            {weightStage && (
              <section className="word-card" aria-label="Cân lại túi táo">
                {weightStage !== "correct" ? (
                  <p>
                    Cân đang hiển thị{" "}
                    <strong>
                      {weightStage === "initial"
                        ? marketWeight.initialGrams
                        : marketWeight.targetGrams}{" "}
                      gam
                    </strong>{" "}
                    táo.
                  </p>
                ) : (
                  <>
                    <p>
                      Túi táo đang nặng 750 gam. Bạn sẽ nhờ Tôn Mỹ cân lại đúng
                      500 gam bằng câu nào?
                    </p>
                    {marketQuest.current?.weightAt(w.id, dialog.id) ===
                      "correct" &&
                      marketWeight.options.map((option) => (
                        <button
                          type="button"
                          className="secondary"
                          key={option.id}
                          onClick={() => {
                            if (
                              marketQuest.current?.weightAt(w.id, dialog.id) !==
                              "correct"
                            )
                              return;
                            const result = interpretMarketWeight(option.id);
                            if (!result) return;
                            setWeightFeedback(result.feedback);
                            signals.current?.answer(
                              result.correct ? "correct" : "wrong",
                              marketWeight.id,
                              marketWeight.skill,
                            );
                          }}
                        >
                          <span lang="zh-Hans">{option.zh}</span>
                          <small>{option.vi}</small>
                        </button>
                      ))}
                    {weightFeedback && <p role="status">{weightFeedback}</p>}
                  </>
                )}
              </section>
            )}
            {bagMark && (
              <section className="word-card" aria-label="Hai túi giấy">
                {bagMark !== "inspect" && (
                  <>
                    <p lang="zh-Hans">{marketBagOwnership.clue}</p>
                    {bagMark === "ask" && (
                      <p>{marketBagOwnership.translation}</p>
                    )}
                  </>
                )}
                {bagMark === "inspect" && (
                  <ul>
                    {marketBagOwnership.options.map((bag) => (
                      <li key={bag.id}>{bag.label}</li>
                    ))}
                  </ul>
                )}
                {bagMark === "return" &&
                  marketQuest.current?.bagAt(w.id, dialog.id) === "return" &&
                  marketBagOwnership.options.map((bag) => (
                    <button
                      type="button"
                      className="secondary"
                      key={bag.id}
                      onClick={() => {
                        if (
                          marketQuest.current?.bagAt(w.id, dialog.id) !==
                          "return"
                        )
                          return;
                        const receipt = shop.current?.returnMarkedMarketBag(
                          bag.id,
                        );
                        if (receipt) {
                          signals.current?.marketBagHandoff(receipt);
                          setBagFeedback(
                            "Bạn đã trả đúng túi giấy cho Tôn Mỹ.",
                          );
                        } else if (bag.id !== marketBagOwnership.correct)
                          setBagFeedback(
                            "Túi dây xanh không phải túi của Tôn Mỹ. Bạn hãy xem lại màu dây bà mô tả.",
                          );
                        else
                          setBagFeedback(
                            "Bạn chưa thể trả túi này. Hãy kiểm tra lại bàn đóng gói.",
                          );
                      }}
                    >
                      {bag.label}
                    </button>
                  ))}
                {bagFeedback && <p role="status">{bagFeedback}</p>}
              </section>
            )}
            {(marketQuest.current?.decodeAt(w.id, dialog.id) ||
              clueFeedback) && (
              <section className="word-card" aria-label="Lời nhắn tiếng Trung">
                <h3>Lời nhắn tiếng Trung</h3>
                <p lang="zh-Hans">{hutongClue.zh}</p>
                {marketQuest.current?.decodeAt(w.id, dialog.id) && (
                  <>
                    <p>{hutongClue.prompt}</p>
                    {hutongClue.options.map((option) => (
                      <button
                        type="button"
                        className="secondary"
                        key={option.id}
                        onClick={() => {
                          if (!marketQuest.current?.decodeAt(w.id, dialog.id))
                            return;
                          const result = interpretHutongClue(option.id);
                          if (!result) return;
                          setClueFeedback(result.feedback);
                          signals.current?.answer(
                            result.correct ? "correct" : "wrong",
                            hutongClue.id,
                            hutongClue.skill,
                          );
                        }}
                      >
                        {option.text}
                      </button>
                    ))}
                  </>
                )}
                {clueFeedback && <p role="status">{clueFeedback}</p>}
              </section>
            )}
            {marketQuest.current?.collectAt(w.id, dialog.id) && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  const provision = marketQuest.current?.collectAt(
                    w.id,
                    dialog.id,
                  );
                  const receipt =
                    provision && shop.current?.collectMarketVoucher(dialog.id);
                  if (receipt) {
                    signals.current?.marketCollect(receipt);
                    setShopFeedback(
                      `Bạn đã cất ${provision.label} vào hành lý.`,
                    );
                  }
                }}
              >
                Lấy phiếu dành sẵn
              </button>
            )}
            {w.id === "market" && dialog.kind === "object" && shopFeedback && (
              <p role="status">{shopFeedback}</p>
            )}
            {dialog.id === "chen" &&
              w.id === "hutong" &&
              marketQuest.current?.canHandoff(w.id, dialog.id) && (
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    if (shop.current?.deliverHutongApples())
                      setShopFeedback("Bạn đã giao hai quả táo cho Trần Tú.");
                    else setShopFeedback("Bạn chưa có đủ hai quả táo để giao.");
                  }}
                >
                  Giao hai quả táo
                </button>
              )}
            {dialog.id === "chen" && w.id === "hutong" && shopFeedback && (
              <p role="status">{shopFeedback}</p>
            )}
            {sectionCount > 1 && (
              <div
                className="dialog-tabs"
                role="group"
                aria-label="Phần học tại điểm này"
              >
                <button
                  type="button"
                  aria-pressed={activeDialogTab === "all"}
                  onClick={() => setDialogTab("all")}
                >
                  Tất cả
                </button>
                {hasTalkSection && (
                  <button
                    type="button"
                    aria-pressed={activeDialogTab === "talk"}
                    onClick={() => setDialogTab("talk")}
                  >
                    Hội thoại
                  </button>
                )}
                {hasVocabSection && (
                  <button
                    type="button"
                    aria-pressed={activeDialogTab === "vocab"}
                    onClick={() => setDialogTab("vocab")}
                  >
                    Từ vựng ({sceneWords.length || 1})
                  </button>
                )}
                {hasExerciseSection && (
                  <button
                    type="button"
                    aria-pressed={activeDialogTab === "exercise"}
                    onClick={() => setDialogTab("exercise")}
                  >
                    Bài tập ({entityExercises.length})
                  </button>
                )}
              </div>
            )}
            {(showDemoKeyGuide || showDemoKeyStand) && (
              <section className="dialog-stack" aria-label="Nhận thẻ phòng mẫu">
                {showDemoKeyGuide ? (
                  <>
                    <p>
                      Lễ tân đã xác nhận đặt phòng trong bài tập. Bạn có thể đến
                      khay thẻ để nhận một thẻ phòng mẫu.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        routeToHotelPracticeTarget(hotelCheckInTargets.keyStand)
                      }
                    >
                      Đi đến khay thẻ phòng
                    </button>
                  </>
                ) : hotelCheckIn === "ready" ? (
                  <>
                    <p>
                      Thẻ mẫu chỉ dùng để thực hành. Bạn không cần cung cấp
                      thông tin cá nhân.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setHotelCheckIn((state) =>
                          advanceHotelCheckIn(state, "collect-card"),
                        )
                      }
                    >
                      Nhận một thẻ phòng mẫu
                    </button>
                  </>
                ) : (
                  <>
                    <p role="status">
                      Bạn đã nhận một thẻ phòng mẫu. Phòng nghỉ nằm ở tầng 2.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        routeToHotelPracticeTarget(
                          hotelCheckInTargets.directory,
                        )
                      }
                    >
                      Đi đến bảng chọn tầng
                    </button>
                  </>
                )}
              </section>
            )}
            {showHotelFloorSelector && (
              <>
                <p>Chọn tầng để đi đến cửa phòng nghỉ.</p>
                <HotelElevatorPanel
                  currentWorldId={w.id}
                  onChoose={({ from, portalId, target }) => {
                    if (
                      current.current.world !== from ||
                      from !== "hotel" ||
                      !hotelPreview(window.location.search) ||
                      portalId !== hotelGuestRoomPortal.id ||
                      target !== hotelGuestRoomPortal.target
                    )
                      return;
                    interact(hotelGuestRoomPortal);
                  }}
                />
              </>
            )}
            <div className="dialog-stack">
              {lampAction && (
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    if (game.current?.togglePracticeLamp()) close();
                    else setNotice("Hãy tới cạnh đèn để bật công tắc.");
                  }}
                >
                  {practiceLamp ? "Tắt đèn" : "Bật đèn"}
                </button>
              )}
              {seatAction && (
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    const id = dialog.id;
                    close();
                    requestAnimationFrame(() => {
                      if (!game.current?.sitAt(id))
                        setNotice(
                          "Chưa thể tới chỗ ngồi này từ vị trí hiện tại.",
                        );
                    });
                  }}
                >
                  Ngồi xuống
                </button>
              )}
              {stationTicketAction && (
                <StationTicketPractice
                  key={dialog.id}
                  entity={dialog.id}
                  state={stationTicketState}
                  onAction={(action) => {
                    if (!game.current?.stationTicketAction(action))
                      setNotice(
                        "Thao tác chưa thực hiện được. Hãy đến sát đồ vật và thử lại.",
                      );
                  }}
                />
              )}
              {mapAction && !stationTicketAction && !orderOnScale && (
                <MapActionPreview
                  key={w.id + ":" + dialog.id}
                  action={mapAction}
                  onStepChange={
                    mapAction.world === "market" &&
                    mapAction.entity === "market-scale"
                      ? (step) => game.current?.showPracticeScale(step)
                      : undefined
                  }
                  onViewInScene={
                    mapAction.world === "market" &&
                    mapAction.entity === "market-scale"
                      ? close
                      : undefined
                  }
                />
              )}

              {(activeDialogTab === "all" || activeDialogTab === "talk") && (
                <>
                  {note && <p className="world-clue">{note}</p>}
                  {!vendorDock && conversationCard}
                  {releasedDialogue ? (
                    <div className="word-card">
                      <header>
                        <span className="eyebrow">HỘI THOẠI MẪU</span>
                      </header>
                      <ol className="dialogue-sample-list">
                        {releasedDialogue.payload.turns.map((turn, i) => (
                          <li key={i}>
                            <b>{turn.speaker}:</b>{" "}
                            <span lang={releasedDialogue.locale}>
                              {turn.text}
                            </span>
                            <br />
                            <small>{turn.translationVi}</small>
                          </li>
                        ))}
                      </ol>
                      <ListeningDisclosure title="Nghe đoạn hội thoại mẫu">
                        <LocalListening
                          key={
                            releasedDialogue.id + "@" + releasedDialogue.version
                          }
                          text={releasedDialogue.payload.turns
                            .map((turn) => turn.text)
                            .join(" ")}
                          locale={releasedDialogue.locale}
                          label="hội thoại mẫu"
                        />
                      </ListeningDisclosure>
                    </div>
                  ) : (
                    !word &&
                    !conversation &&
                    !note &&
                    pointLearningMessage && <p>{pointLearningMessage}</p>
                  )}
                </>
              )}
              {(activeDialogTab === "all" || activeDialogTab === "vocab") && (
                <>
                  {sceneWords.length > 1 && (
                    <label className="filter-word point-words">
                      Từ tại điểm này ({sceneWords.length})
                      <select
                        value={selectedSceneWord}
                        onChange={(e) => {
                          const id = e.target.value;
                          if (!sceneWords.includes(id)) return;
                          setSceneWord(id);
                        }}
                      >
                        {sceneWords.map((id) => {
                          const item = wordsById.get(id);
                          return (
                            item && (
                              <option key={id} value={id}>
                                {item.zh} · {item.vi}
                              </option>
                            )
                          );
                        })}
                      </select>
                    </label>
                  )}
                  {word && (
                    <VocabularyCard
                      key={word.id}
                      word={word}
                      entry={study[word.id]}
                      compact={vocabularyDock}
                      onSave={() => studyChange(word.id, "save")}
                      onReview={(known) =>
                        studyChange(word.id, known ? "known" : "review")
                      }
                    />
                  )}
                </>
              )}
              {(activeDialogTab === "all" || activeDialogTab === "exercise") &&
                entityExercises.map((ex) => (
                  <ExerciseCard
                    key={ex.id + "@" + ex.version}
                    exercise={ex}
                    onEvidence={(grade) =>
                      signals.current?.answer(
                        grade,
                        ex.id,
                        ex.objectiveIds[0] ?? "written-response",
                      )
                    }
                  />
                ))}
            </div>
            <button
              className="primary dialog-footer-cta"
              type="button"
              onClick={close}
            >
              Tiếp tục chuyến đi <Icon name="arrow" />
            </button>
          </>
        ) : (
          <>
            <div className="dialog-top">
              <div className="dialog-hero-text">
                {panel === "profile" && (
                  <>
                    <div className="eyebrow">HỒ SƠ KHÁCH</div>
                    <h2 id="panel-title">Lữ khách của bạn</h2>
                  </>
                )}
                {panel === "life-creator" && (
                  <>
                    <div className="eyebrow">CUỘC SỐNG MỚI</div>
                    <h2 id="panel-title">Tạo nhân vật</h2>
                  </>
                )}
                {panel === "settings" && (
                  <>
                    <div className="eyebrow">TRẢI NGHIỆM</div>
                    <h2 id="panel-title">Cài đặt chuyến đi</h2>
                  </>
                )}
                {panel === "journal" && (
                  <>
                    <div className="eyebrow">CẨM NANG</div>
                    <h2 id="panel-title">Nhật ký hành trình</h2>
                  </>
                )}
                {panel === "bag" && (
                  <>
                    <div className="eyebrow">ĐỒ DÙNG KHỞI HÀNH</div>
                    <h2 id="panel-title">Hành lý của bạn</h2>
                  </>
                )}
                {panel === "map" && (
                  <>
                    <div className="eyebrow">
                      {beijing
                        ? "TỪ SÂN BAY ĐẾN PHỐ CỔ"
                        : "TỪ NHÀ GA ĐẾN QUÁN CÀ PHÊ"}
                    </div>
                    <h2 id="panel-title">Bản đồ hành trình</h2>
                  </>
                )}
                {panel === "vocabulary" && (
                  <>
                    <div className="eyebrow">TỪ GẶP TRÊN HÀNH TRÌNH</div>
                    <h2 id="panel-title">Sổ từ vựng</h2>
                  </>
                )}
                {panel === "nearby" && (
                  <>
                    <div className="eyebrow">{w.title}</div>
                    <h2 id="panel-title">Tương tác quanh đây</h2>
                  </>
                )}
                {panel === "quests" && (
                  <>
                    <div className="eyebrow">HÀNH TRÌNH BẮC KINH</div>
                    <h2 id="panel-title">Nhiệm vụ</h2>
                  </>
                )}
                {panel === "practice" && (
                  <>
                    <div className="eyebrow">LUYỆN TẬP VÀ GHI NHỚ</div>
                    <h2 id="panel-title">Ôn tập</h2>
                  </>
                )}
              </div>
              <button
                className="close"
                type="button"
                aria-label="Đóng"
                onClick={close}
              >
                <Icon name="close" />
              </button>
            </div>
            {panel === "profile" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = String(
                    new FormData(e.currentTarget).get("name") || "",
                  );
                  const p = readProfile({ ...current.current, name });
                  if (!p) {
                    setNotice("Dùng tên 2–28 ký tự, chữ hoặc số.");
                    return;
                  }
                  update(p, true);
                  close();
                }}
              >
                <label>
                  Tên hiển thị
                  <input
                    name="name"
                    defaultValue={profile.name}
                    minLength={2}
                    maxLength={28}
                    required
                  />
                </label>
                <div className="avatar-group">
                  <p className="avatar-group-title">Nhân vật Chibi</p>
                  <div className="avatar-options">
                    {chibiAvatars.map((a) => (
                      <button
                        type="button"
                        key={a}
                        aria-pressed={profile.avatar === a}
                        onClick={() =>
                          update({ ...current.current, avatar: a }, true)
                        }
                      >
                        <ClayPortrait look={a} />
                        <span>{avatarNames[a]}</span>
                      </button>
                    ))}
                  </div>
                  <p className="avatar-group-title">Trang phục cổ điển</p>
                  <div className="avatar-options">
                    {classicAvatars.map((a) => (
                      <button
                        type="button"
                        key={a}
                        aria-pressed={profile.avatar === a}
                        onClick={() =>
                          update({ ...current.current, avatar: a }, true)
                        }
                      >
                        <ClayPortrait look={a} />
                        <span>{avatarNames[a]}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <button className="primary dialog-footer-cta" type="submit">
                  Lưu hồ sơ <Icon name="check" />
                </button>
                {notice && <small role="alert">{notice}</small>}
                <button
                  type="button"
                  className="life-profile-launch"
                  onClick={() => setPanel("life-creator")}
                >
                  Tạo nhân vật cho hành trình mới
                </button>
                <a className="life-preview-link" href="/?mode=life">
                  Vào chế độ Life
                </a>
              </form>
            )}
            {panel === "life-creator" && (
              <LifeCharacterCreator
                destination={experience.id === "london" ? "uk" : "china"}
                name={profile.name}
                look={
                  profile.avatar === "traveler-male"
                    ? "traveler-male"
                    : "traveler-female"
                }
                onBack={() => setPanel("profile")}
              />
            )}
            {panel === "settings" && (
              <>
                <label className="filter-word experience-choice">
                  Ngôn ngữ và hành trình
                  <select
                    value={experience.id}
                    disabled={!loaded}
                    onChange={(event) => switchExperience(event.target.value)}
                  >
                    {experienceList.map((destination) => (
                      <option key={destination.id} value={destination.id}>
                        {destination.title}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="small">
                  Mỗi hành trình có sổ từ và tiến độ riêng trên thiết bị.
                </p>
                {(
                  [
                    ["largeText", "Hiển thị chữ lớn"],
                    ["reducedMotion", "Giảm chuyển động"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="toggle">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={profile.settings[key]}
                      onChange={(e) =>
                        update(
                          {
                            ...current.current,
                            settings: {
                              ...current.current.settings,
                              [key]: e.target.checked,
                            },
                          },
                          true,
                        )
                      }
                    />
                  </label>
                ))}
                <div className="settings-note">
                  Chế độ ngoại tuyến: AI {featureFlags.ai ? "Bật" : "Tắt"}.
                  Không yêu cầu microphone hoặc tài khoản. Chạm trực tiếp sàn
                  hoặc dùng WASD để di chuyển.
                </div>
                <a
                  className="source-link"
                  href="/audio/credits.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  Tác giả bản thu
                </a>
              </>
            )}
            {panel === "journal" && (
              <>
                <p>
                  Những địa danh bạn đã đặt chân tới trong{" "}
                  <strong>{experience.region}</strong>:
                </p>
                <ul className="stamp-grid visited">
                  {profile.visited.map((id) => (
                    <li key={id} className="stamp-card">
                      <Icon name="stamp" />
                      <span>{worldById.get(id)?.title}</span>
                    </li>
                  ))}
                </ul>
                <p className="small">
                  {profile.interactions.length} cuộc gặp hoặc vật thể đã khám
                  phá.
                </p>
              </>
            )}
            {panel === "bag" && profile.journey && (
              <>
                <ul className="visited">
                  <li>
                    <Icon name="stamp" /> Hộ chiếu trong game
                  </li>
                  <li>
                    <Icon name="bag" /> Một kiện hành lý
                  </li>
                  <li>
                    <Icon name="check" /> {wallet} CNY trong game
                  </li>
                </ul>
                <h3>Vật phẩm mang theo</h3>
                {belongings.length ? (
                  <ul
                    className="inventory-items"
                    aria-label="Vật phẩm mang theo"
                  >
                    {belongings.map(({ line, definition }) => (
                      <li
                        key={
                          line.kind === "instance" ? line.instanceId : line.item
                        }
                      >
                        <img src={"/art/" + definition.asset + ".svg"} alt="" />
                        <span>
                          <strong>{definition.label}</strong>
                          <small>
                            {definition.category === "quest"
                              ? "Vật phẩm nhiệm vụ"
                              : "Đồ dùng trong chuyến đi"}
                          </small>
                        </span>
                        <span aria-label="Số lượng">
                          {line.kind === "stack" ? line.count : 1}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="small">
                    Bạn chưa có vật phẩm nào khác trong hành lý.
                  </p>
                )}
                {!inventoryDurable && (
                  <p role="status" className="small">
                    Hành lý chỉ lưu trong phiên này. Trình duyệt không thể lưu
                    thay đổi vào thiết bị.
                  </p>
                )}
                <p className="small">
                  Không dùng giấy tờ thật. Số dư là vật phẩm trong trò chơi,
                  không phải giá hoặc tiền thật.
                </p>
              </>
            )}
            {panel === "quests" && (
              <>
                {marketEventStatus && (
                  <section className="word-card" aria-label="Sự kiện ở chợ">
                    <h3>{marketEventStatus.title}</h3>
                    <p>{marketEventStatus.hint}</p>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => game.current?.cancelMarketEvent()}
                    >
                      Để sự kiện này sau
                    </button>
                  </section>
                )}
                {localQuest &&
                  (localQuest.canAccept ||
                    localQuest.canPractice ||
                    localQuest.canShop ||
                    localQuest.canWrite ||
                    localQuest.canFind ||
                    localQuest.canDeliver ||
                    localQuest.canCollectItems ||
                    localQuest.canCorrectOrder ||
                    localQuest.canDecode ||
                    localQuest.canReturnOwner ||
                    localQuest.canGuide ||
                    localQuest.canReweigh ||
                    localQuest.canPackOrder ||
                    localQuest.status === "active" ||
                    localQuest.status === "completed") && (
                    <section
                      className="word-card"
                      aria-label="Nhiệm vụ quanh đây"
                    >
                      <h3>Nhiệm vụ quanh đây</h3>
                      {localQuest.instruction && (
                        <p>{localQuest.instruction}</p>
                      )}
                      {localQuest.next && <p>{localQuest.next}</p>}
                      {localQuest.orderList && (
                        <ul aria-label="Phiếu hàng">
                          {localQuest.orderList.map((row) => (
                            <li key={row.point} data-point={row.point}>
                              {row.label} (
                              {worldById
                                .get(marketOrder.world)
                                ?.entities.find(
                                  (entity) => entity.id === row.point,
                                )?.label ?? row.point}
                              ){row.checked ? " · Đã đối chiếu" : ""}
                            </li>
                          ))}
                        </ul>
                      )}
                      {localQuest.status === "completed" && (
                        <p role="status">
                          {localQuest.completedOrder
                            ? localQuest.postcard
                              ? "Bạn đã đối chiếu đủ hai món và bàn giao phiếu."
                              : "Bạn đã bàn giao phiếu. Kết quả chưa được ghi nhận."
                            : localQuest.postcard
                              ? "Bạn đã hoàn thành nhiệm vụ và nhận một bưu thiếp khu phố."
                              : "Bạn đã hoàn thành nhiệm vụ. Hành lý chưa nhận được bưu thiếp."}
                        </p>
                      )}
                      {localQuest.canAccept && (
                        <button
                          className="primary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world)
                          }
                        >
                          Nhận nhiệm vụ quanh đây
                        </button>
                      )}
                      {localQuest.canPackOrder && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "pack-order",
                            )
                          }
                        >
                          Nhận phiếu chuẩn bị hàng
                        </button>
                      )}
                      {localQuest.canReweigh && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "reweigh",
                            )
                          }
                        >
                          Nhận nhiệm vụ cân lại táo
                        </button>
                      )}
                      {localQuest.canGuide && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, "guide")
                          }
                        >
                          Nhận nhiệm vụ chỉ đường đến ga
                        </button>
                      )}
                      {localQuest.canReturnOwner && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "return-owner",
                            )
                          }
                        >
                          Nhận nhiệm vụ trả túi đúng chủ
                        </button>
                      )}
                      {localQuest.canDecode && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, "decode")
                          }
                        >
                          Nhận nhiệm vụ giải lời nhắn
                        </button>
                      )}
                      {localQuest.canCorrectOrder && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "correct-order",
                            )
                          }
                        >
                          Nhận nhiệm vụ sửa món nhầm
                        </button>
                      )}
                      {localQuest.canCollectItems && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "collect",
                            )
                          }
                        >
                          Nhận nhiệm vụ thu gom phiếu
                        </button>
                      )}
                      {localQuest.canDeliver && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(
                              profile.world,
                              "deliver",
                            )
                          }
                        >
                          Nhận nhiệm vụ giao táo
                        </button>
                      )}
                      {localQuest.canFind && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, "find")
                          }
                        >
                          Nhận nhiệm vụ tìm người
                        </button>
                      )}
                      {localQuest.canWrite && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, "write")
                          }
                        >
                          Nhận nhiệm vụ luyện câu
                        </button>
                      )}
                      {localQuest.canShop && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, "buy")
                          }
                        >
                          Nhận nhiệm vụ mua táo
                        </button>
                      )}
                      {localQuest.canPractice && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() =>
                            marketQuest.current?.accept(profile.world, true)
                          }
                        >
                          Nhận nhiệm vụ hội thoại
                        </button>
                      )}
                      {localQuest.status === "active" && (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() => marketQuest.current?.cancel()}
                        >
                          Bỏ nhiệm vụ quanh đây
                        </button>
                      )}
                      {localQuest.status === "completed" &&
                        !localQuest.postcard && (
                          <button
                            className="primary"
                            type="button"
                            onClick={() => marketQuest.current?.reward()}
                          >
                            Nhận bưu thiếp
                          </button>
                        )}
                    </section>
                  )}
                <QuestPanel
                  progress={quests}
                  world={w.id}
                  ready={ready}
                  storageOk={questStorage}
                  onGuide={interact}
                  onSelect={(id) =>
                    keepQuests(selectQuest(questRef.current, id))
                  }
                />
              </>
            )}
            {panel === "map" && (
              <>
                <TripMap
                  profile={profile}
                  experience={experience}
                  questWorldId={goal?.goal.world}
                  onPortal={interact}
                />
                <p className="small">
                  Bạn đang ở <b>{w.title}</b>. Chọn một cổng ở khu vực hiện tại
                  để đi tiếp.
                </p>
                <ul className="nearby">
                  {w.entities
                    .filter((e) => e.kind === "portal")
                    .map((e) => (
                      <li key={e.id}>
                        <button type="button" onClick={() => interact(e)}>
                          <span>{e.label}</span>
                          <Icon name="arrow" />
                        </button>
                      </li>
                    ))}
                </ul>
                <details>
                  <summary>
                    Các khu ở {experience.region} ({visitedWorlds.length}/
                    {experience.worlds.length})
                  </summary>
                  <ul className="world-list">
                    {experience.worlds.map((q) => (
                      <li key={q.id}>
                        <span>{q.title}</span>
                        <small>
                          {w.id === q.id
                            ? "Đang ở đây"
                            : profile.visited.includes(q.id)
                              ? "Đã ghé"
                              : "Chưa ghé"}
                        </small>
                      </li>
                    ))}
                  </ul>
                </details>
                {w.source && (
                  <a
                    className="source-link"
                    href={w.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Nguồn tham khảo địa danh
                  </a>
                )}
              </>
            )}
            {panel === "practice" && (
              <PracticePanel
                experience={experience}
                study={study}
                words={wordsById}
                state={learning.state}
                onBack={() => setPanel("vocabulary")}
              />
            )}
            {panel === "vocabulary" && (
              <>
                {word ? (
                  <>
                    <button
                      className="back-word"
                      type="button"
                      onClick={() => setReviewWord(null)}
                    >
                      Về danh sách
                    </button>
                    <VocabularyCard
                      key={word.id}
                      word={word}
                      entry={study[word.id]}
                      onSave={() => studyChange(word.id, "save")}
                      onReview={(known) =>
                        studyChange(word.id, known ? "known" : "review")
                      }
                    />
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="primary dialog-footer-cta"
                      onClick={() => setPanel("practice")}
                    >
                      Mở buổi ôn{" "}
                      {dueCount > 0 ? `(${dueCount} từ tới hạn)` : ""}
                    </button>
                    <label className="filter-word">
                      Lọc từ đã gặp
                      <select
                        value={studyFilter}
                        onChange={(e) =>
                          setStudyFilter(e.target.value as typeof studyFilter)
                        }
                      >
                        <option value="all">Tất cả</option>
                        <option value="saved">Đã lưu</option>
                        <option value="review">Cần ôn</option>
                        <option value="mastered">Tự đánh dấu đã nhớ</option>
                      </select>
                    </label>
                    <label className="filter-word study-search">
                      Tìm từ đã gặp
                      <input
                        type="search"
                        value={studyQuery}
                        placeholder={
                          beijing
                            ? "Chữ Hán, Pinyin, nghĩa hoặc chủ đề"
                            : "Từ tiếng Anh, nghĩa hoặc chủ đề"
                        }
                        onChange={(e) => setStudyQuery(e.target.value)}
                      />
                    </label>
                    {!Object.keys(study).length && (
                      <p>Từ bạn gặp trong chuyến đi sẽ xuất hiện ở đây.</p>
                    )}
                    {!!Object.keys(study).length && !notebookEntries.length && (
                      <p role="status">
                        {learning.state === "loading"
                          ? "Đang kiểm tra học liệu…"
                          : !wordsById.size
                            ? "Chưa mở được từ đã gặp. Tiến độ cũ vẫn được lưu."
                            : "Không có từ khớp với tìm kiếm hoặc bộ lọc."}
                      </p>
                    )}
                    <ul className="nearby">
                      {notebookEntries.map((e) => {
                        const entry = wordsById.get(e.id);
                        return (
                          entry && (
                            <li key={e.id}>
                              <button
                                type="button"
                                onClick={() => setReviewWord(e.id)}
                              >
                                <span className="nearby-row-text">
                                  <span className="nearby-row-title">
                                    <b lang={experience.locale}>{entry.zh}</b> ·{" "}
                                    {entry.vi}
                                  </span>
                                  {entry.pinyin && (
                                    <span className="nearby-row-meta">
                                      <span>{entry.pinyin}</span>
                                    </span>
                                  )}
                                </span>
                                <Icon name="arrow" />
                              </button>
                            </li>
                          )
                        );
                      })}
                    </ul>
                  </>
                )}
              </>
            )}
            {panel === "nearby" && (
              <NearbyPanel
                key={w.id}
                entities={worldObjects
                  .map((entity): Entity => {
                    const seat = physicalSeatTarget(
                      w.id,
                      entity.id,
                      layoutQuery,
                    );
                    return seat &&
                      (!entity.label || entity.id === "waiting-area") &&
                      physicalSeatTexture(profile.avatar)
                      ? { ...entity, kind: "object", label: seat.label }
                      : entity;
                  })
                  .concat(
                    w.id === "hotel" && hotelPreview(window.location.search)
                      ? [hotelGuestRoomPortal]
                      : usesLayeredStation(w.id, window.location.search)
                        ? [stationTrainBoardPortal]
                        : [],
                    runtime?.world === w.id ? runtime.targets : [],
                  )}
                position={profile.position}
                worldId={w.id}
                interactions={profile.interactions}
                questNpcId={
                  goal?.goal.world === w.id ? goal.goal.npc : undefined
                }
                onChoose={interact}
                arrow={<Icon name="arrow" />}
              />
            )}
          </>
        )}
      </dialog>
    </main>
  );
}

function DestinationApp() {
  const [id, setId] = useState(loadExperience);
  return (
    <App
      key={id}
      experience={experiences[id]}
      onChangeExperience={(next) => {
        saveExperience(next);
        setId(next);
      }}
    />
  );
}

const root = createRoot(document.getElementById("root")!);
const entryStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};
const entry = resolveLifeEntry(
  location.pathname,
  location.search,
  entryStorage,
);
if (entry.view === "travel") root.render(<DestinationApp />);
else {
  const { view, destination, standard } = entry;
  if (view === "walk" && standard)
    rememberLifeDestination(destination, entryStorage);
  void import("./LifeWalk.tsx")
    .then(({ LifeWalk, LifeStudio }) =>
      root.render(
        view === "walk" ? (
          <LifeWalk destination={destination} standard={standard} />
        ) : (
          <LifeStudio destination={destination} standard={standard} />
        ),
      ),
    )
    .catch(() =>
      root.render(
        <main>
          <p>Không thể mở chế độ Life.</p>
          <a href={travelEntryHref}>Chơi chế độ Du lịch</a>
        </main>,
      ),
    );
}
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
