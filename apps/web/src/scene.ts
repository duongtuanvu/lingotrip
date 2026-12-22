import { advanceWorldWalk, ForegroundWalkClock } from "./walk-frame.ts";
import type { Stage3D } from "./world3d/view.js";
import { attachMapActor } from "./avatar/map-actor.ts";
import type { ActorStyle } from "./avatar/actor.js";
import {
  lifeHomePlant,
  previewHomePlant,
  type LifeHomeDecorSlot,
} from "../../../packages/core/life-home-decor.ts";
import { officeStoryReviewTargets } from "../../../packages/core/life-office-story-review.ts";
import { canvasDensity, type CanvasDensity } from "./canvas-density.ts";
import {
  lifeWalkFrame,
  lifeWalkRest,
  type LifeWalkArt,
} from "./life-walk-appearance.ts";
import { useMapActions } from "./visual-defaults.ts";
import {
  canPlayMarketOrder,
  isAppleQuantity,
  marketOrderGrams,
  marketOrderPacking,
} from "./market-order.ts";
import {
  nextStationTicket,
  stationTicketGate,
  stationTicketMachine,
  stationTicketNotice,
  stationTicketPreview,
  type StationTicketAction,
  type StationTicketState,
} from "./station-ticket.ts";
import { drawPracticeScale } from "./practice-scale.ts";
import {
  physicalSeatApproach,
  physicalSeatAvailable,
  physicalSeatTarget,
  physicalSeatPreview,
  physicalSeatTexture,
} from "./physical-seat.ts";
import type { RestaurantDishId } from "./restaurant-meal.ts";
import {
  restaurantGreetingNpc,
  type GreetingGesture,
} from "./restaurant-greeting.ts";
import {
  isPilotSeat,
  pilotSeatApproach,
  pilotSeatIds,
  seatTransitionMs,
  seatedRenderPoint,
  type PilotSeatId,
} from "./restaurant-seat.ts";
import {
  defaultRestaurantZoom,
  isRestaurantDoubleTap,
  restaurantJumpDuration,
  restaurantJumpHeight,
  restaurantTapWindow,
  restaurantZoomSteps,
  stepRestaurantZoom,
} from "./restaurant-pilot-controls.ts";
import {
  marketCartoonProp,
  marketCartoonProps,
  usesMarketCartoon,
} from "./market-cartoon.ts";
import {
  loadRestaurantPilotArt,
  restaurantPilotProp,
  restaurantPilotBadge,
} from "./restaurant-pilot-art.ts";
import { sceneLayout } from "./scene-layout.ts";
import {
  paintTutorialStation,
  tutorialStation,
  tutorialStationArrival,
  tutorialStationFurniture,
} from "./tutorial-station.ts";
import {
  courtyardArrival,
  courtyardFurniture,
  paintTutorialCourtyard,
  tutorialCourtyard,
} from "./tutorial-courtyard.ts";
import {
  beihaiArrival,
  beihaiFurniture,
  beihaiPark,
  paintBeihaiPark,
} from "./beihai-park.ts";
import {
  palaceArrival,
  palaceCourtyard,
  palaceFurniture,
  paintPalaceCourtyard,
} from "./palace-courtyard.ts";
import {
  hutongArrival,
  hutongFurniture,
  hutongLane,
  paintHutongLane,
} from "./hutong-lane.ts";
import {
  dongchengArrival,
  dongchengFurniture,
  dongchengStreet,
  paintDongchengStreet,
} from "./dongcheng-street.ts";
import {
  londonTubePlatform,
  londonTubeFurniture,
  paintLondonTube,
} from "./london-tube-platform.ts";
import {
  londonCafeCartoonImage,
  loadLondonCafeCartoonArt,
  usesLondonCafeCartoon,
} from "./london-cafe-cartoon.ts";
import {
  londonCafeInterior,
  londonCafeFurniture,
  paintLondonCafe,
} from "./london-cafe-interior.ts";
import {
  airportCartoonImage,
  loadAirportCartoonArt,
  usesAirportCartoon,
} from "./airport-cartoon.ts";
import {
  airportArrivals,
  airportFurniture,
  paintAirportArrivals,
} from "./airport-arrivals.ts";
import {
  convenienceDeparture,
  convenienceEntry,
  convenienceExterior,
  convenienceFixtureDepth,
  convenienceFixtureHeight,
  convenienceFurniture,
  convenienceInsideDoor,
  convenienceInterior,
  isConvenienceDoor,
  paintConvenienceInterior,
} from "./convenience-interior.ts";
import {
  paintStationPlatform,
  stationFurniture,
  stationPlatform,
  usesLayeredStation,
} from "./station-platform.ts";
import {
  paintStationTrainThreshold,
  paintStationTrainVestibule,
  stationTrainArrival,
  stationTrainBoardArt,
  stationTrainFurniture,
  stationTrainIds,
  stationTrainVestibule,
  withStationTrainBoarding,
} from "./station-train-vestibule.ts";
import {
  restaurantFurniture,
  restaurantPremiumFurniture,
} from "./restaurant-furniture.ts";
import {
  hotelCartoonImage,
  loadHotelCartoonArt,
  usesHotelCartoon,
} from "./hotel-cartoon.ts";
import {
  hotelFurnitureImage,
  paintFurnitureContact,
} from "./hotel-furniture.ts";
import {
  hotelArrival,
  hotelAssets,
  hotelDoor,
  hotelDoorApproach,
  hotelInterior,
  hotelInsideDoor,
  hotelPreview,
  hotelProp,
  hotelFixtureHeight,
  hotelFixtureDepth,
  hotelTower,
  isHotelDoor,
  paintHotelInterior,
} from "./hotel-interior.ts";
import {
  guestRoomCartoonImage,
  loadGuestRoomCartoonArt,
  usesGuestRoomCartoon,
} from "./guest-room-cartoon.ts";
import {
  hotelGuestRoom,
  hotelGuestRoomFurniture,
  hotelGuestRoomGrounded,
  paintHotelGuestRoom,
} from "./hotel-guest-room.ts";
import {
  marketAppointment,
  type MarketAppointmentInput,
} from "../../../packages/core/life-market-appointment.ts";
import {
  desiredMarketMeetingPlace,
  startMarketMeetingMotion,
  stepMarketMeetingMotion,
} from "./life-market-meeting-motion.ts";
import type { LifeWeather } from "../../../packages/core/life-weather.ts";
import {
  moveStreetRainActor,
  positionStreetRainActor,
  streetRainActor,
} from "./life-street-rain-actor.ts";
import { createLifeRainCardRuntime } from "./life-rain-card-runtime.ts";
import { rainPattern, weatherLayerAlpha } from "./life-weather-render.ts";
import { attachMarketActorContact } from "./market-actor-contact.ts";
import {
  marketContactPatch,
  marketGroundProfile,
  paintMarketGroundContacts,
  type ContactPatch,
} from "./market-ground-contact.ts";
import {
  paintMarketAisleLight,
  usesMarketAisleLight,
} from "./market-aisle-light.ts";
import { marketContactLight, marketPropContact } from "./market-lighting.ts";
import {
  chibiRearDiagonalAtlases,
  rearDiagonalAtlasFor,
  chibiRearDiagonalFrames,
  rearDiagonalFrame,
} from "./chibi-rear-diagonal-walk.ts";
import {
  chibiFrontDiagonalAtlases,
  chibiFrontDiagonalFrames,
  frontDiagonalAtlasFor,
  frontDiagonalFrame,
} from "./chibi-diagonal-walk.ts";
import {
  advanceSideFootLock,
  carrySideSupportPilot,
  restFootLock,
  sideFootLockPilot,
} from "./side-foot-lock.ts";
import {
  chibiSideAtlases,
  chibiSideFrames,
  clearSidePilotSegment,
  sideAtlasFor,
  sideSoleMarker,
  sideWalkFrame,
  sideWalkPilot,
  traceSideFeet,
} from "./chibi-side-walk.ts";
import {
  designMarketFloor,
  marketFloorActors,
  marketFloorEventPoint,
} from "./market-floor-plan.ts";
import { marketFloorPosition } from "./market-floor-position.ts";
import {
  isRestaurantDoor,
  paintRestaurantInterior,
  restaurantArrival,
  restaurantDoor,
  restaurantDoorApproach,
  restaurantDaylightFraming,
  restaurantExterior,
  restaurantInterior,
  restaurantFixtureDepth,
  restaurantFixtureHeight,
  restaurantOpenDoor,
  restaurantPreview,
  restaurantPropAssets,
  usesRestaurantPremiumPilot,
  restaurantServiceAt,
} from "./restaurant-interior.ts";
import {
  lifeRestaurantCompanionSeat,
  withLifeRestaurantCompanionSeat,
} from "./life-restaurant-companion-layout.ts";
import { marketFloorRaster, marketTextureNames } from "./world-art-registry.ts";
import {
  marketFreshFurniture,
  marketFreshFixtureLooks,
  type MarketFreshFixtureId,
} from "./market-fresh-fixture-assets.ts";
import {
  followLayerCamera,
  layerCamera,
  layerProject,
  layerUnproject,
  marketDistantRoofs,
  marketProp,
  paintLayeredMarket,
} from "./layered-market.ts";
import {
  layeredMarketEventPoint,
  marketNavigation,
  recoverMarketPosition,
} from "./market-navigation.ts";
import { createMarketNpc, marketWalker } from "./market-npc-routine.ts";
import { createMarketRuleEvent } from "./market-rule-event.ts";
import Phaser from "phaser";
import type { ExperienceId } from "../../../packages/core/experiences.ts";
import {
  createMarketPilot,
  marketBagActors,
  type MarketStep,
} from "./market-pilot.ts";
import { getMarketCastArt, marketCastAssets } from "./market-cast.ts";
import { renderRuntimeEntity } from "./runtime-entity-art.ts";
import { spriteBodyOpaque, worldHit, type WorldHit } from "./world-hit.ts";
import {
  modernTheme,
  paintedShadow,
  paintGround,
  paintVista,
} from "./art-direction.ts";
import { chibiArt, getChibi } from "./chibi-art.ts";
import {
  ensureMarketGreetingFrames,
  ensureMarketPackingFrames,
  marketPackingAtlas,
  marketPackingFrame,
  ensureMarketNpcWalkFrames,
  marketGreetingAtlas,
  marketGreetingFrame,
  marketNpcWalkAtlas,
} from "./npc-walk-art.ts";
import {
  advanceWalk,
  chibiWalkAtlas,
  chibiWalkFrames,
  chibiWalkRow,
  idleWalk,
} from "./chibi-walk.ts";
import {
  horizontalFollow,
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  surfaceUnproject,
  worldSurface,
} from "./world-perspective.ts";
import { applyClay, loadDioramaSprites, sceneFrames } from "./scene-sprites.ts";
import { worldById } from "../../../packages/core/content.ts";
import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import type { FactoryQuarantineRecord } from "../../../packages/core/life-factory-quarantine.ts";
import {
  factoryFurniture,
  factoryLayout,
  factoryCartonImage,
  factoryCartonPlacements,
  hitsLifeFactoryDoor,
  paintLifeFactory,
} from "./life-factory-layout.ts";
import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import {
  hitsLifeOfficeDoor,
  officeFurniture,
  officeLayout,
  officeStoryDeskApproach,
  paintLifeOffice,
} from "./life-office-layout.ts";
import { homeSofaRepair } from "../../../packages/core/life-home-sofa-repair.ts";
import type {
  LifeCafePresence,
  LifeCafeTarget,
} from "./life-cafe-visit-storage.ts";
import type { LifeCafeVisit } from "./life-cafe-visit.ts";
import type { LifeBistroVisit } from "./life-bistro-visit.ts";
import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import {
  lifeBistroInterior,
  lifeBistroFurniture,
  lifeBistroExteriorFurniture,
  paintLifeBistro,
} from "./life-bistro-interior.ts";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import {
  lifeCafeInterior,
  lifeCafeExteriorFurniture,
  lifeCafeFurniture,
  paintLifeCafe,
} from "./life-cafe-interior.ts";
import { lifeHome, lifeWorldById } from "../../../packages/core/life-worlds.ts";
import {
  lifeApartmentFurniture,
  lifeApartmentLayout,
  lifeApartmentSofaAppearance,
  paintLifeApartment,
} from "./life-apartment.ts";
import {
  canStand,
  distance,
  interactionRoute,
  project,
  route,
  unproject,
  type Entity,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { themes, art, modernProps } from "./scene-art.ts";
import { type Profile } from "../../../packages/core/profile.ts";

import { createLogisticsParcel } from "./life-logistics-parcel-art.ts";

import { readLifeNpcSchedule } from "../../../packages/core/life-npc-schedule.ts";
import {
  pulseFactoryWork,
  pulseWorkProp,
  type FactoryWorkFrame,
  type FactoryWorkPulse,
} from "./life-factory-work-cycle.ts";
import { readLifeSchedule } from "../../../packages/core/life-schedule.ts";
import {
  airportOverheard,
  airportOverheardView,
  initialAirportOverheard,
  joinAirportOverheard,
  pulseAirportOverheard,
  type AirportOverheardContext,
} from "../../../packages/core/life-overheard-scene.ts";
import type { AirportConversationView } from "./LifeAirportOverheard.tsx";
import {
  lifeConvenienceHours,
  lifeOfficeHours,
  lifeRestaurantHours,
  lifeHourVenues,
  type LifeHourVenue,
  type LifePlaceHoursDisplay,
  readLifePlaceHours,
  resolveLifeShopEntry,
  type LifePlaceHoursView,
} from "../../../packages/core/life-place-hours.ts";
import {
  lifeStationDemo,
  readLifeStationDeparture,
  type LifeStationDeparture,
} from "../../../packages/core/life-station-departures.ts";
import type { LifeClock } from "../../../packages/core/life-clock.ts";
import {
  factoryNpcDesiredRegion,
  finishFactoryNpcTransfer,
  loadFactoryNpcRegion,
  readFactoryNpcTransfer,
  type FactoryNpcTransfer,
} from "../../../packages/core/life-factory-npc-handoff.ts";
import {
  factoryStreetArrivalPoint,
  factoryStreetRestPoint,
  positionFactoryStreetSupervisor,
} from "./life-factory-street-npc.ts";
import type { LifeDayPhase } from "../../../packages/core/life-clock-policy.ts";
import {
  LIFE_AMBIENT_DEPTH,
  lifeAmbientBounds,
  lifeAmbientPalette,
} from "./life-ambient-light.ts";

import { planNpcPath, pulseNpcPath } from "../../../packages/core/npc-path.ts";
import {
  factoryLunchPoint,
  positionFactorySupervisor,
} from "./life-factory-npc-position.ts";

import { beihaiWeekend } from "../../../packages/core/life-beihai-weekend.ts";
import {
  lifeBadmintonCourt,
  beihaiBadmintonCourt,
  paintBeihaiBadmintonCourt,
  paintBeihaiBadmintonTarget,
} from "./life-beihai-badminton-court.ts";
import type { LifeBadmintonPresence } from "./life-beihai-badminton.ts";
import {
  lifeSunBirthdayMarket,
  withLifeSunBirthdayMarket,
  paintLifeSunBirthdayCard,
} from "./life-sun-birthday-market.ts";
import type { LifeSunBirthdayPresence } from "./life-sun-birthday.ts";
import { lifeOfficeFriendshipFixture } from "./life-office-friendship-copy.ts";
import type { LifeOfficeFriendshipPresence } from "./life-office-friendship.ts";
import {
  initialBeihaiWalkPose,
  moveBeihaiWalker,
} from "./life-beihai-weekend-motion.ts";

type HomeMealStage = "prepped" | "cooked" | "served" | "eaten" | "cleaned";
type HomeMealScene = {
  player: Point;
  approach?: Point;
  navigating: boolean;
  objects: readonly (Point & { id: string; kind: string; visible: boolean })[];
};
type MarketFoodScene = {
  world: World;
  player: Point;
  actors: (Point & { id: string; kind: string; visible: boolean })[];
  navigating: boolean;
  approach?: Point;
};

type BeihaiPresence = { player: Point; actor: Point };

export type LifeBistroSceneTarget =
  | typeof lifeBistro.host
  | typeof lifeBistro.tray
  | typeof lifeBistro.table;
type LifeRefreshmentCupView = {
  world: typeof lifeCafe.world | typeof lifeBistro.world;
  pickup: string;
  table: string;
  dataset: "lifeCafeDrink" | "lifeBistroDrink";
  pickupY: number;
  tableY: number;
  tableOffset?: Point;
};
const lifeCafeCupView: LifeRefreshmentCupView = {
  world: lifeCafe.world,
  pickup: lifeCafe.pickup,
  table: lifeCafe.table,
  dataset: "lifeCafeDrink",
  pickupY: 30,
  tableY: 17,
};
const lifeBistroCupView: LifeRefreshmentCupView = {
  world: lifeBistro.world,
  pickup: lifeBistro.tray,
  table: lifeBistro.table,
  dataset: "lifeBistroDrink",
  pickupY: 30,
  tableY: 33,
  // Place the returned cup on the visible edge, not the table's centerpiece.
  tableOffset: { x: 0, y: 0.14 },
};

type Hooks = {
  experience: ExperienceId;
  isolatedWalk?: boolean;
  lifeAmbientPreview?: boolean;
  lifeMarketFoodPreview?: boolean;
  lifeMixedFood?: boolean;
  lifeHomeMealPreview?: boolean;
  lifeApartmentRenewalPreview?: boolean;
  lifeCafePreview?: boolean;
  lifeBistroPreview?: boolean;
  lifeRestaurantDiningPreview?: boolean;
  isLifeRestaurantCompanionDue?: () => boolean;
  lifeCompanionPoseChanged?: () => void;
  lifeHomeCleaningPreview?: boolean;
  getLifeHomeSofaRepaired?: () => boolean;
  lifeHomeWardrobePreview?: boolean;
  lifeHomeCarePreview?: boolean;
  lifeHomeLaundryPreview?: boolean;
  getLifeHomeDecorSlot?: () => LifeHomeDecorSlot | undefined;
  lifeBeihaiReady?: () => void;
  lifeBadmintonPreview?: boolean;
  lifeSunBirthdayPreview?: boolean;
  lifeWeeklyPayPreview?: boolean;
  lifeOfficeFriendshipPreview?: boolean;
  lifeOfficeStoryReviewPreview?: boolean;
  lifeRainCardReady?: (ready: boolean) => void;
  lifeStationDeparture?: (view: LifeStationDeparture | undefined) => void;
  lifeTransitLeaving?: (
    portal: "east-street" | "back-airport" | "station-train-board",
  ) => void;
  lifeRetailStaff?: boolean;
  lifeShopClosed?: () => void;
  lifePlaceHours?: (view: LifePlaceHoursDisplay | undefined) => void;
  lifeOverheard?: (view: AirportConversationView | undefined) => void;
  lifeOverheardBlocked?: () => boolean;
  lifeFactoryClock?: () => LifeClock | undefined;
  lifeLogisticsPanelOpen?: () => boolean;
  lifeOfficePanelOpen?: () => boolean;
  lifeFactoryPanelOpen?: () => boolean;
  lifeLogisticsParcel?: () => "salt" | "sugar" | undefined;
  lifeFactoryQuarantine?: () => FactoryQuarantineRecord | undefined;
  lifeAppearance?: LifeWalkArt;
  actorStyle?: ActorStyle;
  stationTicket?: (state: StationTicketState) => void;
  stationTicketBlocked?: (notice: string) => void;
  inventory?: {
    loadMarket: () => unknown;
    advanceMarket: (step: MarketStep) => boolean;
    grantMarketEventItem: (
      item: string,
      count: number,
      effectId: string,
    ) => boolean;
  };
  dynamicTargets?: (world: string, targets: Entity[]) => void;
  observeInteractions?: (
    world: string,
    onInteract: (entityId: string) => void,
  ) => () => void;
  get: () => Profile;
  move: (p: Point, persist?: boolean) => void;
  visit: (world: string, p: Point) => void;
  open: (entity: Entity) => void;
  ready: (p?: Point) => void;
  blocked: () => void;
  paused: () => boolean;
  pilotGreeting?: (open: boolean) => void;
  pilotMealAnchor?: (
    width: number,
    height: number,
    x: number,
    y: number,
    zoom: number,
  ) => void;
  physicalSeat?: (entity: Entity | undefined) => void;
  practiceLamp?: (on: boolean) => void;
  pilotSeat?: (seat: PilotSeatId | undefined) => void;
  pilotControls?: (state: { zoom: number; running: boolean }) => void;
  questTarget?: () => string | undefined;
  nearby?: (entity: Entity | undefined) => void;
};
type SceneWithHooks = Phaser.Scene & {
  refreshLifeAmbient: () => void;
  updateFactoryDuty: () => void;
  refreshPlaceHours: () => void;
  refreshStationDemo: () => void;
  getMarketUrgentPoint: () => Point | undefined;
  getMarketFoodScene: (id: string) => MarketFoodScene | undefined;
  getLifeOfficeFriendshipScene: (
    id: string,
  ) => Omit<LifeOfficeFriendshipPresence, "sceneEpoch"> | undefined;
  getLifeSunBirthdayScene: (
    id: string,
  ) => Omit<LifeSunBirthdayPresence, "sceneEpoch"> | undefined;
  getHomeMealScene: (id: string) => HomeMealScene | undefined;
  getLifeHomeCheckinPoint: () => Point | undefined;
  lifeSavingsSceneReady: () => boolean;
  renderHomeMeal: () => void;
  refreshHomeDecor: () => void;
  refreshHomeSofa: () => void;
  setMarketUrgentTag: (mode?: "active" | "ready") => void;
  getTransitPresence: () =>
    | { board: boolean; agent: boolean; layered: boolean }
    | undefined;
  setRainCardVisible: (visible: boolean) => boolean;
  getBeihaiPresence: () => BeihaiPresence | undefined;
  getLifeBadmintonPresence: () => LifeBadmintonPresence | undefined;
  isLifeBadmintonShuttleReady: () => boolean;
  showLifeBadmintonRally: (
    rally?: { index: number; side: "left" | "right" },
    returnedFrom?: Point,
  ) => void;
  setBeihaiWalking: (active: boolean) => void;
  getRainCardPresence: () =>
    | {
        actor: { id: string; world: string; at: Point; settled: boolean };
        player: Point;
      }
    | undefined;
  marketMeetingPresence: () =>
    | { actor: Point; player: Point; settled: boolean }
    | undefined;
  joinOverheard: () => void;
  dismissOverheard: () => void;
  toggleOverheard: () => void;
  showPracticeScale: (step: number) => void;
  showOrderScale: (quantity: number) => void;
  showPackedApples: (visible: boolean) => void;
  togglePracticeLamp: () => boolean;
  interact: (id: string) => void;
  getLifeCafeScene: (
    id: LifeCafeTarget,
  ) => Omit<LifeCafePresence, "sceneEpoch"> | undefined;
  showLifeCafeDrink: (visit?: LifeCafeVisit) => void;
  getLifeBistroScene: (id: LifeBistroSceneTarget) =>
    | (Omit<LifeCafePresence, "sceneEpoch" | "target"> & {
        target: LifeBistroSceneTarget;
      })
    | undefined;
  showLifeBistroDrink: (visit?: LifeBistroVisit) => void;
  setLifeCafeEvening: (open: boolean) => void;
  cancelNavigation: () => void;
  stationTicketAction: (action: StationTicketAction) => boolean;
  sitAt: (id: string) => boolean;
  standFromSeat: () => void;
  pilotFindSeat: () => void;
  pilotVisitGreeting: () => void;
  pilotGreetingNear: () => boolean;
  pilotGesture: (gesture: GreetingGesture) => void;
  pilotStand: () => void;
  refreshLifeRestaurantCompanion: () => boolean;
  canTalkToLifeRestaurantCompanion: () => boolean;
  isLifeRestaurantCompanionSeated: () => boolean;
  showLifeCompanionOrder: (visible: boolean) => void;
  getLifeRestaurantSeat: () =>
    | {
        seatId: PilotSeatId;
        player: Point;
        chair: Point & { visible: boolean };
      }
    | undefined;
  pilotEat: () => void;
  pilotPlate: (dish?: RestaurantDishId | "empty" | "noodles-empty") => void;
  pilotCommand: (command: "in" | "out" | "run" | "jump") => void;
  marketQuestion: ReturnType<typeof createMarketRuleEvent>["question"];
  takeMarketHandoff: ReturnType<typeof createMarketRuleEvent>["takeHandoff"];
  marketEventStatus: ReturnType<typeof createMarketRuleEvent>["status"];
  cancelMarketEvent: ReturnType<typeof createMarketRuleEvent>["cancel"];
  answerMarketQuestion: ReturnType<typeof createMarketRuleEvent>["answer"];
  nearest: () => Entity | undefined;
};
const view = (x: number, y: number) => project({ x, y });
const lifeBistroHostArt = "life-bistro-host-v1";
const lifeCafeBaristaArt = "life-cafe-barista-v1";
const surfaceTexture = (id: string) => "walkable-scene:" + id;

const actionable = (e: Entity) => !!e.label;
const chibiPlayerHeight = 81;
const chibiPlayerSizeRatio = chibiPlayerHeight / 87;
const perspectiveChibiPlayerHeight = 87;

export function createGame(parent: HTMLElement, hooks: Hooks) {
  let scene!: SceneWithHooks;
  const ambientPreview =
    hooks.isolatedWalk === true &&
    hooks.experience === "beijing" &&
    hooks.lifeAmbientPreview === true;
  let lifeLight: LifeDayPhase | undefined;
  let factoryLunch = false;
  let factoryClock = hooks.lifeFactoryClock?.();
  const factoryScope = { mode: "life", destination: "china" } as const;
  function factoryWorkActivity(): FactoryWorkPulse["activity"] {
    const schedule = readLifeNpcSchedule(
      {
        ...factoryScope,
        world: lifeFactory.world,
        npcId: lifeFactory.supervisor,
      },
      factoryClock,
    );
    return schedule.state === "ready" ? schedule.activity.code : undefined;
  }
  let factoryActivity = factoryWorkActivity();
  function officeOnDuty() {
    const schedule = readLifeNpcSchedule(
      {
        ...factoryScope,
        world: lifeOffice.world,
        npcId: lifeOffice.coworker,
      },
      factoryClock,
    );
    return (
      schedule.state === "ready" &&
      schedule.activity.code === "office-coordinating-meetings"
    );
  }
  let officeWorking = officeOnDuty();
  let logisticsWorking =
    !!factoryClock &&
    readLifeSchedule("logistics", factoryClock).dayStatus === "active";
  let marketMeetingInput: MarketAppointmentInput | undefined;
  let weather: LifeWeather | undefined;
  const motionPreference = ambientPreview
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;
  let airportConversation = initialAirportOverheard;
  let lastOverheardKey: string | undefined;
  function showOverheard(view?: AirportConversationView) {
    const key = !view
      ? undefined
      : "paused" in view
        ? "paused"
        : "joined" in view
          ? "joined"
          : "turn" in view
            ? view.turn?.zh
            : "join";
    if (key === lastOverheardKey) return;
    lastOverheardKey = key;
    hooks.lifeOverheard?.(view);
  }
  const densityEnabled =
    new URLSearchParams(window.location.search).get("canvas-density") !== "1";
  // Keep Phaser's normal RESIZE path on low-DPI/explicit classic screens.
  const customScale = densityEnabled && window.devicePixelRatio >= 2;
  let homeMealStage: HomeMealStage | undefined;
  class Trip extends Phaser.Scene {
    private world!: World;
    private placeSigns = new Map<
      string,
      {
        sign: Phaser.GameObjects.Text;
        approach: Point;
        venue: LifeHourVenue;
        view?: LifePlaceHoursView;
      }
    >();
    private publishedHours?: LifePlaceHoursView;
    private foodSunSprites: Phaser.GameObjects.Image[] = [];
    private foodMarketReady = false;

    private homeMealReady = false;
    private homeMealObjects: {
      entity: Entity;
      sprite: Phaser.GameObjects.Image;
    }[] = [];
    private homeMealPlate?: Phaser.GameObjects.Graphics;

    lifeSavingsSceneReady() {
      return (
        hooks.isolatedWalk === true &&
        hooks.experience === "beijing" &&
        this.world?.id === hooks.get().world &&
        this.scene.isActive() &&
        this.player?.active === true &&
        this.player.visible &&
        !document.hidden &&
        !hooks.paused() &&
        !this.target &&
        this.path.length === 0 &&
        !Object.entries(this.controls ?? {}).some(
          ([key, button]) =>
            ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
              key.toUpperCase(),
            ) && button.isDown,
        )
      );
    }

    getLifeHomeCheckinPoint(): Point | undefined {
      if (
        !hooks.isolatedWalk ||
        hooks.experience !== "beijing" ||
        !this.layered ||
        this.world?.id !== lifeHome.world ||
        hooks.get().world !== lifeHome.world ||
        !this.scene.isActive() ||
        document.hidden ||
        !this.player?.active ||
        !this.player.visible ||
        this.path.length > 0 ||
        this.target ||
        !canStand(this.collision, this.point)
      )
        return;
      return { ...this.point };
    }

    getHomeMealScene(id: string): HomeMealScene | undefined {
      if (
        !(id === lifeHome.wardrobe
          ? hooks.lifeHomeWardrobePreview
          : id === lifeHome.careDoor
            ? hooks.lifeHomeCarePreview
            : id === lifeHome.laundry
              ? hooks.lifeHomeLaundryPreview
              : id === lifeHome.leaseDesk
                ? !!hooks.getLifeHomeDecorSlot ||
                  hooks.lifeApartmentRenewalPreview
                : id === homeSofaRepair.target
                  ? !!hooks.getLifeHomeSofaRepaired
                  : hooks.lifeHomeMealPreview ||
                    (id === lifeHome.table && hooks.lifeHomeCleaningPreview)) ||
        !this.homeMealReady ||
        !this.layered ||
        document.hidden
      )
        return;
      const approach = this.world.navigation?.approaches[id];
      return {
        player: { ...this.point },
        approach: approach && { ...approach },
        objects: this.homeMealObjects.map(({ entity, sprite }) => ({
          id: entity.id,
          kind: entity.kind,
          x: entity.x,
          y: entity.y,
          visible: sprite.active && sprite.visible,
        })),
        navigating:
          !!this.target ||
          this.path.length > 0 ||
          Object.entries(this.controls ?? {}).some(
            ([key, button]) =>
              ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
                key.toUpperCase(),
              ) && button.isDown,
          ),
      };
    }

    refreshHomeDecor() {
      if (hooks.getLifeHomeDecorSlot && this.world?.id === lifeHome.world)
        this.scene.restart();
    }

    refreshHomeSofa() {
      if (
        !hooks.getLifeHomeSofaRepaired ||
        !this.homeMealReady ||
        this.world.id !== lifeHome.world
      )
        return;
      const sprite = this.homeMealObjects.find(
        ({ entity }) => entity.id === homeSofaRepair.target,
      )?.sprite;
      if (!sprite?.active) return;
      const repaired = hooks.getLifeHomeSofaRepaired();
      const state = repaired ? "repaired" : "needs-repair";
      if (this.game.canvas.dataset.lifeHomeSofaState === state) return;
      const rendered = lifeApartmentFurniture.image(
        this,
        lifeApartmentSofaAppearance(repaired),
        { x: sprite.x, y: sprite.y },
        0,
      );
      if (!rendered) return;
      sprite.setTexture(rendered.texture.key);
      rendered.destroy();
      this.game.canvas.dataset.lifeHomeSofaState = state;
    }

    renderHomeMeal() {
      if (!this.homeMealReady || !hooks.lifeHomeMealPreview) return;
      const canvas = this.game.canvas.dataset;
      this.homeMealPlate?.clear();
      delete canvas.lifeHomeDish;
      if (!homeMealStage || homeMealStage === "cleaned") return;
      const onTable = homeMealStage === "served" || homeMealStage === "eaten";
      const prepped = homeMealStage === "prepped";
      const full = homeMealStage !== "eaten";
      const projected = this.project(
        onTable
          ? { x: 6.67, y: 5.95 }
          : prepped
            ? { x: 7.03, y: 0.75 }
            : { x: 7.66, y: 0.74 },
      );
      const furniture = this.project(
        onTable ? { x: 6.9, y: 5.98 } : { x: 7.1, y: 0.73 },
      );
      const h = onTable ? 17 : 32;
      const plate = (this.homeMealPlate ??= this.add.graphics());
      plate
        .setPosition(projected.x, projected.y - h)
        .setDepth(furniture.y + 0.22);
      plate.fillStyle(0x473b34, 0.28).fillEllipse(1, 3, 27, 12);
      plate.fillStyle(0xfaf3df, 1).fillEllipse(0, 0, 27, 14);
      plate.lineStyle(1.3, 0x528780, 1).strokeEllipse(0, 0, 24, 11);
      if (full) {
        plate.fillStyle(0xe7963c, 1).fillEllipse(-2, 0, 18, 8);
        plate.fillStyle(0xf7cf60, 1).fillEllipse(-4, 0, 9, 5);
        plate
          .fillStyle(0xc94935, 1)
          .fillEllipse(4, -1, 8, 5)
          .fillEllipse(2, 2, 5, 3);
        plate.fillStyle(0x55824d, 1).fillEllipse(-1, -2, 3, 1.5);
      }
      canvas.lifeHomeDish = prepped
        ? "counter-bowl"
        : onTable
          ? full
            ? "table-full"
            : "table-empty"
          : "kitchen-full";
    }

    private clearHomeMeal() {
      this.homeMealReady = false;
      this.homeMealObjects = [];
      this.homeMealPlate?.destroy();
      this.homeMealPlate = undefined;
      delete this.game.canvas.dataset.lifeHomeDish;
      delete this.game.canvas.dataset.lifeHomeKitchenBadge;
      delete this.game.canvas.dataset.lifeHomeTableBadge;
      delete this.game.canvas.dataset.lifeHomeSofaBadge;
      delete this.game.canvas.dataset.lifeHomeSofaState;
      delete this.game.canvas.dataset.lifeHomeWardrobeBadge;
      delete this.game.canvas.dataset.lifeHomeCareDoorBadge;
      delete this.game.canvas.dataset.lifeHomeLaundryBadge;
      delete this.game.canvas.dataset.lifeHomeDecorDeskBadge;
      delete this.game.canvas.dataset.lifeApartmentRenewalDeskBadge;
      delete this.game.canvas.dataset.lifeHomePlantPosition;
      delete this.game.canvas.dataset.lifeHomeRoutePortal;
    }

    private officeFriendshipViews = new Map<string, Phaser.GameObjects.Image>();

    getLifeOfficeFriendshipScene(
      id: string,
    ): Omit<LifeOfficeFriendshipPresence, "sceneEpoch"> | undefined {
      const friendshipTarget =
        hooks.lifeOfficeFriendshipPreview &&
        (id === lifeOffice.coworker || id === lifeOfficeFriendshipFixture.id);
      const reviewTarget =
        hooks.lifeOfficeStoryReviewPreview &&
        (id === officeStoryReviewTargets.coworker ||
          id === officeStoryReviewTargets.workstation);
      if (
        (!friendshipTarget && !reviewTarget) ||
        !hooks.isolatedWalk ||
        hooks.experience !== "beijing" ||
        !this.layered ||
        this.world?.id !== lifeOffice.world ||
        this.world.id !== hooks.get().world ||
        !this.scene.isActive() ||
        hooks.paused() ||
        document.hidden
      )
        return;
      const sprite = this.officeFriendshipViews.get(id);
      const entity = this.entity(id);
      const approach = this.world.navigation?.approaches[id];
      if (!sprite?.active || !sprite.visible || !entity || !approach) return;
      return {
        mode: "life",
        destination: "china",
        world: lifeOffice.world,
        role: "office",
        preview: true,
        active: true,
        layered: true,
        navigating:
          !!this.target ||
          this.path.length > 0 ||
          Object.entries(this.controls ?? {}).some(
            ([k, key]) =>
              ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
                k.toUpperCase(),
              ) && key.isDown,
          ),
        player: { ...this.point },
        approach: { ...approach },
        target: { id, x: entity.x, y: entity.y, visible: true, settled: true },
      };
    }

    private sunBirthdayViews = new Map<string, Phaser.GameObjects.Image>();

    getLifeSunBirthdayScene(
      id: string,
    ): Omit<LifeSunBirthdayPresence, "sceneEpoch"> | undefined {
      if (
        !(
          hooks.lifeSunBirthdayPreview ||
          (hooks.lifeWeeklyPayPreview && id === lifeSunBirthdayMarket.npc)
        ) ||
        !hooks.isolatedWalk ||
        hooks.experience !== "beijing" ||
        !this.layered ||
        this.world?.id !== lifeSunBirthdayMarket.world ||
        this.world.id !== hooks.get().world ||
        !this.scene.isActive() ||
        hooks.paused() ||
        document.hidden ||
        (id !== lifeSunBirthdayMarket.npc && id !== lifeSunBirthdayMarket.card)
      )
        return;
      const sprite = this.sunBirthdayViews.get(id);
      const entity = this.entity(id);
      const approach = this.world.navigation?.approaches[id];
      if (!sprite?.active || !sprite.visible || !entity || !approach) return;
      const meeting =
        id === lifeSunBirthdayMarket.npc ? this.marketMeeting : undefined;
      const actor = meeting?.motion.at ?? entity;
      return {
        mode: "life",
        destination: "china",
        world: lifeSunBirthdayMarket.world,
        role: "logistics",
        preview: true,
        active: true,
        layered: true,
        navigating:
          !!this.target ||
          this.path.length > 0 ||
          Object.entries(this.controls ?? {}).some(
            ([key, button]) =>
              ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
                key.toUpperCase(),
              ) && button.isDown,
          ),
        player: { ...this.point },
        approach: { ...approach },
        target: {
          id,
          x: actor.x,
          y: actor.y,
          visible: true,
          settled: !meeting?.motion.path,
        },
      };
    }

    getMarketFoodScene(id: string): MarketFoodScene | undefined {
      if (
        !hooks.lifeMarketFoodPreview ||
        !this.foodMarketReady ||
        this.world.id !== "market" ||
        !this.layered ||
        document.hidden
      )
        return;
      const sun = this.world.entities.find(({ id }) => id === "sun");
      const approach = this.world.navigation?.approaches[id];
      return {
        world: this.world,
        player: { ...this.point },
        actors: sun
          ? this.foodSunSprites.map((sprite) => ({
              id: sun.id,
              kind: sun.kind,
              x: sun.x,
              y: sun.y,
              visible: sprite.active && sprite.visible,
            }))
          : [],
        approach: approach ? { ...approach } : undefined,
        navigating:
          !!this.target ||
          this.path.length > 0 ||
          Object.entries(this.controls ?? {}).some(
            ([key, button]) =>
              ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
                key.toUpperCase(),
              ) && button.isDown,
          ),
      };
    }

    private marketUrgentParcel?: ReturnType<typeof createLogisticsParcel>;
    private marketUrgentMode?: "active" | "ready";

    getMarketUrgentPoint() {
      return ambientPreview && this.layered && this.world?.id === "market"
        ? { ...this.point }
        : undefined;
    }

    setMarketUrgentTag(mode?: "active" | "ready") {
      if (!this.getMarketUrgentPoint() || mode === this.marketUrgentMode)
        return;
      this.marketUrgentMode = mode;
      const data = this.game.canvas.dataset;
      if (!mode) {
        this.marketUrgentParcel?.container.setVisible(false);
        delete data.lifeMarketUrgentTag;
        return;
      }
      this.marketUrgentParcel ??= createLogisticsParcel(this);
      const parcel = this.marketUrgentParcel;
      const bench = this.world.entities.find(
        ({ id }) => id === "packing-station",
      );
      if (!bench) return;
      const at = this.project(bench);
      parcel.container
        .setPosition(at.x + 9, at.y - 27)
        .setDepth(at.y + 0.3)
        .setScale(0.82)
        .setVisible(true);
      parcel.label
        .setText(mode === "ready" ? "蓝色" : "待核")
        .setBackgroundColor(mode === "ready" ? "#cfe8fb" : "#ffe3a9");
      data.lifeMarketUrgentTag = mode;
    }

    private stationDemo?: {
      sign: Phaser.GameObjects.Text;
      approach: Point;
      value?: LifeStationDeparture;
      reported?: LifeStationDeparture;
    };
    private airportSpeech?: Phaser.GameObjects.Text;
    private airportTalkMs = 0;
    private airportTalkFrozen = false;
    private airportManualPause = false;
    private airportLean?: Phaser.GameObjects.Image;
    private airportActors = new Map<string, Phaser.GameObjects.Image>();
    private logisticsWork?: {
      sprite: Phaser.GameObjects.Image;
      parcel: Phaser.GameObjects.Container;
      rest: Point;
      frame?: FactoryWorkFrame;
    };
    private officeWork?: {
      sprite: Phaser.GameObjects.Image;
      agenda: Phaser.GameObjects.Graphics;
      frame?: FactoryWorkFrame;
    };
    private factoryNpc?: {
      base: World;
      home: Point;
      point: Point;
      active: boolean;
      destination?: Point;
      transfer?: FactoryNpcTransfer;
      path?: NonNullable<ReturnType<typeof planNpcPath>>;
      elapsed: number;
      sprite?: Phaser.GameObjects.Image;
      shadow?: Phaser.GameObjects.Image;
      contact?: ReturnType<typeof attachMarketActorContact>;
      badge?: Phaser.GameObjects.Arc;
      speech?: Phaser.GameObjects.Graphics;
      speechAnchor?: Point;
      workLabel?: Phaser.GameObjects.Graphics;
      workFrame?: FactoryWorkFrame;
      hit?: WorldHit;
    };

    private marketMeeting?: {
      base: World;
      home: Point;
      motion: ReturnType<typeof startMarketMeetingMotion>;
      sprite?: Phaser.GameObjects.Image;
      contact?: ReturnType<typeof attachMarketActorContact>;
      shadow?: Phaser.GameObjects.Image;
      badge?: Phaser.GameObjects.Arc;
      speech?: Phaser.GameObjects.Graphics;
      speechAnchor?: Point;
      hit?: WorldHit;
      settled: boolean;
    };

    marketMeetingPresence() {
      const m = this.marketMeeting;
      if (
        !m?.sprite?.active ||
        !m.sprite.visible ||
        !m.hit ||
        !marketMeetingInput
      )
        return;
      return {
        actor: { ...m.motion.at },
        player: { ...this.point },
        settled: m.settled,
      };
    }

    private collisionForWorld(): World {
      const surface = this.runtime?.registry.collisionSurface();
      if (!surface) return this.world;
      if (!this.marketMeeting) return { ...this.world, ...surface };
      const moving = this.world.entities.find(
        ({ id }) => id === marketAppointment.npc,
      );
      return {
        ...this.world,
        entities: surface.entities.map((entity) =>
          moving && entity.id === moving.id ? moving : entity,
        ),
      };
    }

    private recordMarketMeetingPosition() {
      const m = this.marketMeeting;
      if (!m?.hit) return;
      const data = this.game.canvas.dataset;
      data.lifeMarketMeetingPosition = `${m.motion.at.x.toFixed(3)},${m.motion.at.y.toFixed(3)}`;
      data.lifeMarketMeetingBadge = `${m.hit.badge.x.toFixed(3)},${m.hit.badge.y.toFixed(3)}`;
      if (hooks.lifeSunBirthdayPreview)
        data.lifeSunBirthdaySunBadge = data.lifeMarketMeetingBadge;
    }

    private stepMarketMeeting(delta: number, reduced: boolean) {
      const m = this.marketMeeting;
      if (!m?.sprite || !m.hit) return;
      const frame = stepMarketMeetingMotion(
        m.base,
        m.home,
        this.point,
        m.motion,
        desiredMarketMeetingPlace(marketMeetingInput),
        delta,
        hooks.paused() || !!hooks.lifeLogisticsPanelOpen?.() || document.hidden,
      );
      const before = this.project(m.motion.at);
      m.motion = frame.journey;
      m.settled = frame.settledAtMeeting;
      if (!frame.world) {
        if (m.sprite.angle !== 0) m.sprite.setAngle(0);
        return;
      }
      const p = this.project(m.motion.at);
      const dx = p.x - before.x;
      const dy = p.y - before.y;
      this.world = frame.world;
      this.collision = this.collisionForWorld();
      m.sprite.setPosition(p.x, p.y).setDepth(p.y);
      if (Math.abs(dx) > 0.05) m.sprite.setFlipX(dx < 0);
      m.sprite.setAngle(
        reduced || !m.motion.path ? 0 : Math.sin(m.motion.elapsed / 75) * 1.5,
      );
      if (m.shadow) m.shadow.setPosition(m.shadow.x + dx, m.shadow.y + dy);
      m.contact?.update();
      if (m.badge) m.badge.setPosition(m.badge.x + dx, m.badge.y + dy);
      if (m.speech && m.speechAnchor)
        m.speech.setPosition(p.x - m.speechAnchor.x, p.y - m.speechAnchor.y);
      m.hit.badge = { x: m.hit.badge.x + dx, y: m.hit.badge.y + dy };
      m.hit.body = m.sprite.getBounds();
      m.hit.depth = m.sprite.depth;
      this.badgeAnchors.set(marketAppointment.npc, m.hit.badge);
      this.recordMarketMeetingPosition();
    }

    private beihaiWalker?: {
      base: World;
      pose: ReturnType<typeof initialBeihaiWalkPose>;
      following: boolean;
      sprite?: Phaser.GameObjects.Image;
      hit?: WorldHit;
      shadow?: Phaser.GameObjects.Image;
      contact?: ReturnType<typeof attachMarketActorContact>;
      badge?: Phaser.GameObjects.Arc;
      speech?: Phaser.GameObjects.Graphics;
      speechAnchor?: Point;
    };

    getBeihaiPresence(): BeihaiPresence | undefined {
      const walker = this.beihaiWalker;
      if (
        this.world.id !== beihaiWeekend.world ||
        !walker?.sprite?.active ||
        !walker.sprite.visible ||
        !walker.hit
      )
        return;
      return { player: { ...this.point }, actor: { ...walker.pose.at } };
    }

    setBeihaiWalking(active: boolean) {
      if (this.beihaiWalker) this.beihaiWalker.following = active;
    }

    private recordBeihaiWalker() {
      const w = this.beihaiWalker;
      if (!w?.hit) return;
      const d = this.game.canvas.dataset;
      d.lifeBeihaiMartaBadge = `${w.hit.badge.x},${w.hit.badge.y}`;
      d.lifeBeihaiMartaPoint = `${w.pose.at.x.toFixed(3)},${w.pose.at.y.toFixed(3)}`;
    }

    private resetBeihaiWalker() {
      this.beihaiWalker = undefined;
      const d = this.game.canvas.dataset;
      delete d.lifeBeihaiMartaBadge;
      delete d.lifeBeihaiMartaPoint;
      delete d.lifeBeihaiLookoutBadge;
    }

    private stepBeihaiWalker(delta: number, reduced: boolean) {
      const w = this.beihaiWalker;
      if (!w?.hit || !w.sprite || this.world.id !== beihaiWeekend.world) return;
      const before = this.project(w.pose.at);
      const next = moveBeihaiWalker(
        w.base,
        w.pose,
        this.point,
        delta,
        w.following,
        hooks.paused() || document.hidden,
      );
      w.pose = next.pose;
      if (!next.world) {
        if (w.sprite.angle) {
          w.sprite.setAngle(0);
          w.hit.body = w.sprite.getBounds();
        }
        return;
      }
      this.world = next.world;
      this.collision = this.collisionForWorld();
      const at = this.project(w.pose.at);
      const dx = at.x - before.x;
      const dy = at.y - before.y;
      w.sprite.setPosition(w.sprite.x + dx, w.sprite.y + dy).setDepth(at.y);
      if (Math.abs(dx) > 0.05) w.sprite.setFlipX(dx < 0);
      w.sprite.setAngle(
        reduced || !w.pose.path ? 0 : Math.sin(w.pose.elapsed / 75) * 1.4,
      );
      if (w.shadow) w.shadow.setPosition(w.shadow.x + dx, w.shadow.y + dy);
      w.contact?.update();
      if (w.badge) w.badge.setPosition(w.badge.x + dx, w.badge.y + dy);
      if (w.speech && w.speechAnchor)
        w.speech.setPosition(at.x - w.speechAnchor.x, at.y - w.speechAnchor.y);
      w.hit.badge = { x: w.hit.badge.x + dx, y: w.hit.badge.y + dy };
      w.hit.body = w.sprite.getBounds();
      w.hit.depth = w.sprite.depth;
      this.badgeAnchors.set(beihaiWeekend.npc, w.hit.badge);
      this.recordBeihaiWalker();
      if (!w.pose.path) hooks.lifeBeihaiReady?.();
    }

    private rainActor?: {
      home: Point;
      motion: Parameters<typeof moveStreetRainActor>[4];
      sprite?: Phaser.GameObjects.Image;
      hit?: WorldHit;
      shadow?: Phaser.GameObjects.Image;
      contact?: ReturnType<typeof attachMarketActorContact>;
      badge?: Phaser.GameObjects.Arc;
      speech?: Phaser.GameObjects.Graphics;
      speechAnchor?: Point;
      umbrella?: Phaser.GameObjects.Graphics;
    };

    private rainCardRuntime?: ReturnType<typeof createLifeRainCardRuntime>;
    private rainCardVisual?: ReturnType<typeof renderRuntimeEntity>;
    private rainCardReady = false;

    getRainCardPresence() {
      const actor = this.rainActor;
      if (
        !actor?.sprite?.visible ||
        !actor.sprite.active ||
        this.world.id !== streetRainActor.world
      )
        return;
      return {
        actor: {
          id: streetRainActor.id,
          world: this.world.id,
          at: { ...actor.motion.point },
          settled:
            weather?.condition === "rain" &&
            distance(actor.motion.point, streetRainActor.waitingPoint) < 1e-6,
        },
        player: { ...this.point },
      };
    }

    setRainCardVisible(visible: boolean) {
      if (!visible) {
        if (this.rainCardVisual?.hit)
          this.badgeAnchors.delete(this.rainCardVisual.hit.id);
        this.rainCardVisual?.destroy();
        this.rainCardVisual = undefined;
        this.rainCardRuntime?.hide();
        delete this.game.canvas.dataset.lifeRainCardBadge;
        return true;
      }
      if (!this.getRainCardPresence()?.actor.settled) return false;
      if (this.rainCardVisual) return true;
      this.rainCardRuntime ??= createLifeRainCardRuntime(this.world);
      if (!this.rainCardRuntime?.show()) return false;
      const row = this.rainCardRuntime.item();
      if (!row) return false;
      const next = renderRuntimeEntity(
        this,
        row,
        this.project(row),
        0.62,
        this.frameSet,
        hooks.get().settings.reducedMotion,
      );
      if (!next.hit) {
        next.destroy();
        this.rainCardRuntime.hide();
        return false;
      }
      this.rainCardVisual = next;
      this.badgeAnchors.set(row.id, next.hit.badge);
      this.game.canvas.dataset.lifeRainCardBadge = `${next.hit.badge.x},${next.hit.badge.y}`;
      return true;
    }

    private checkRainCardReadiness() {
      const ready = this.getRainCardPresence()?.actor.settled === true;
      if (this.rainCardReady === ready) return;
      this.rainCardReady = ready;
      if (!ready) this.setRainCardVisible(false);
      hooks.lifeRainCardReady?.(ready);
    }

    private markRainActor() {
      const actor = this.rainActor;
      if (!actor?.hit) return;
      const data = this.game.canvas.dataset;
      data.lifeRainActorPosition = `${actor.motion.point.x.toFixed(3)},${actor.motion.point.y.toFixed(3)}`;
      data.lifeRainActorBadge = `${actor.hit.badge.x.toFixed(3)},${actor.hit.badge.y.toFixed(3)}`;
    }

    private stepRainActor(delta: number, reduced: boolean) {
      const actor = this.rainActor;
      if (!actor?.sprite || !actor.hit) return;
      const rainy = weather?.condition === "rain";
      if (actor.umbrella && actor.umbrella.visible !== rainy)
        actor.umbrella.setVisible(rainy);
      const paused =
        hooks.paused() || this.target === streetRainActor.id || document.hidden;
      const current = actor.motion.point;
      const next = moveStreetRainActor(
        this.world,
        actor.home,
        weather,
        this.point,
        actor.motion,
        delta,
        paused,
      );
      actor.motion = next.motion;
      if (!next.world) {
        if (actor.sprite.angle !== 0) {
          actor.sprite.setAngle(0);
          actor.hit.body = actor.sprite.getBounds();
        }
        return;
      }
      this.world = next.world;
      this.collision = this.collisionForWorld();
      const before = this.project(current);
      const at = this.project(actor.motion.point);
      const dx = at.x - before.x;
      const dy = at.y - before.y;
      actor.sprite.setPosition(at.x, at.y).setDepth(at.y);
      if (Math.abs(dx) > 0.05) actor.sprite.setFlipX(dx < 0);
      actor.sprite.setAngle(
        reduced || !actor.motion.path
          ? 0
          : Math.sin(actor.motion.elapsed / 75) * 1.4,
      );
      if (actor.shadow)
        actor.shadow.setPosition(actor.shadow.x + dx, actor.shadow.y + dy);
      actor.contact?.update();
      if (actor.umbrella)
        actor.umbrella.setPosition(at.x, at.y).setDepth(at.y + 0.15);
      if (actor.badge)
        actor.badge.setPosition(actor.badge.x + dx, actor.badge.y + dy);
      if (actor.speech && actor.speechAnchor)
        actor.speech.setPosition(
          at.x - actor.speechAnchor.x,
          at.y - actor.speechAnchor.y,
        );
      actor.hit.badge = {
        x: actor.hit.badge.x + dx,
        y: actor.hit.badge.y + dy,
      };
      actor.hit.body = actor.sprite.getBounds();
      actor.hit.depth = actor.sprite.depth;
      this.badgeAnchors.set(streetRainActor.id, actor.hit.badge);
      this.markRainActor();
      if (
        this.hoveredId === streetRainActor.id ||
        this.nearEntityId === streetRainActor.id
      )
        this.refreshLabel();
    }

    private factoryWorld(base: World, point?: Point) {
      if (base.id === lifeFactory.street) {
        const rain = this.rainActor;
        const alongside = rain
          ? (positionStreetRainActor(base, rain.motion.point) ?? this.world)
          : base;
        return positionFactoryStreetSupervisor(alongside, point);
      }
      if (point) return positionFactorySupervisor(base, point);
      const id = lifeFactory.supervisor;
      if (!base.navigation) return base;
      const footprints = { ...base.navigation.footprints };
      const approaches = { ...base.navigation.approaches };
      delete footprints[id];
      delete approaches[id];
      return {
        ...base,
        entities: base.entities.filter((e) => e.id !== id),
        navigation: { ...base.navigation, footprints, approaches },
      };
    }

    private showFactoryNpc(active: boolean) {
      const npc = this.factoryNpc;
      if (!npc) return;
      npc.active = active;
      npc.sprite?.setVisible(active);
      npc.shadow?.setVisible(active);
      npc.badge?.setVisible(active);
      npc.speech?.setVisible(active);
      npc.contact?.update();
      if (npc.hit) {
        npc.hit.blocksOnly = !active;
        npc.hit.body =
          active && npc.sprite
            ? npc.sprite.getBounds()
            : { x: Infinity, y: Infinity, width: 0, height: 0 };
      }
      const data = this.game.canvas.dataset;
      if (active) {
        data.lifeFactoryNpcPosition = `${npc.point.x.toFixed(3)},${npc.point.y.toFixed(3)}`;
        data.lifeFactoryNpcPhase =
          npc.base.id === lifeFactory.world ? "inside" : "outside";
        if (npc.hit) {
          this.badgeAnchors.set(lifeFactory.supervisor, npc.hit.badge);
          data.lifeFactoryNpcBadge = `${npc.hit.badge.x.toFixed(3)},${npc.hit.badge.y.toFixed(3)}`;
        }
      } else {
        this.badgeAnchors.delete(lifeFactory.supervisor);
        delete data.lifeFactoryNpcPosition;
        delete data.lifeFactoryNpcPhase;
        delete data.lifeFactoryNpcBadge;
      }
    }

    updateFactoryDuty() {
      const npc = this.factoryNpc;
      if (!npc || !npc.sprite) return;
      const region =
        npc.base.id === lifeFactory.world
          ? lifeFactory.world
          : lifeFactory.street;
      if (!npc.active) {
        if (
          factoryNpcDesiredRegion(factoryClock) !== region ||
          hooks.paused() ||
          hooks.lifeFactoryPanelOpen?.() ||
          document.hidden
        )
          return;
        const nextWorld = this.factoryWorld(npc.base, npc.point);
        if (!canStand(nextWorld, this.point)) return;
        this.world = this.collision = nextWorld;
        this.showFactoryNpc(true);
      }
      const transfer = readFactoryNpcTransfer(
        factoryScope,
        factoryClock,
        region,
        region,
      );
      const destination =
        transfer?.target ??
        (region === lifeFactory.world && factoryLunch
          ? factoryLunchPoint
          : npc.home);
      if (npc.destination && distance(npc.destination, destination) < 0.001)
        return;
      npc.transfer = transfer;
      npc.destination = destination;
      npc.elapsed = 0;
      npc.path = planNpcPath(
        npc.base,
        lifeFactory.supervisor,
        npc.point,
        destination,
        1.2,
      );
    }

    private readScenePlaceHours(
      venue: LifeHourVenue,
      clock: LifeClock | undefined,
    ) {
      return readLifePlaceHours(
        {
          ...factoryScope,
          preview: ambientPreview,
          layered: this.layered,
          world: this.world.id,
          portal: venue.portal,
          target: venue.target,
        },
        clock,
      );
    }

    refreshPlaceHours() {
      for (const entry of this.placeSigns.values()) {
        const { sign, venue } = entry;
        entry.view = this.readScenePlaceHours(venue, factoryClock);
        const { state } = entry.view;
        sign.setText(
          state === "open"
            ? "营业中 · Mở cửa"
            : state === "closed"
              ? "休息中 · Đóng cửa"
              : `${venue.opensAt / 60}:00–${venue.closesAt / 60}:00`,
        );
        sign.setBackgroundColor(
          state === "open"
            ? "#def6e5"
            : state === "closed"
              ? "#fff0cd"
              : "#fffef5",
        );
      }
    }

    private reportPlaceHours() {
      let nearby: LifePlaceHoursDisplay | undefined;
      let best = 2.2;
      for (const { approach, view, venue } of this.placeSigns.values()) {
        const gap = distance(this.point, approach);
        if (view && gap <= best) {
          best = gap;
          nearby = { venue, view };
        }
      }
      if (this.publishedHours === nearby?.view) return;
      this.publishedHours = nearby?.view;
      hooks.lifePlaceHours?.(nearby);
    }

    getTransitPresence() {
      if (
        !ambientPreview ||
        !this.stationDemo ||
        this.world.id !== lifeStationDemo.world ||
        !this.layered
      )
        return;
      const agent = this.world.entities.find(
        ({ id, kind }) => id === "he" && kind === "npc",
      );
      const agentApproach = this.world.navigation?.approaches.he;
      return {
        board: distance(this.stationDemo.approach, this.point) <= 0.34,
        agent:
          !!agent &&
          (agentApproach
            ? distance(agentApproach, this.point) <= 0.35
            : distance(agent, this.point) <= 1.29),
        layered: true,
      };
    }

    refreshStationDemo() {
      const board = this.stationDemo;
      if (!board) return;
      board.value = readLifeStationDeparture(
        {
          ...factoryScope,
          world: this.world.id,
          board: lifeStationDemo.board,
          preview: ambientPreview,
          layered: this.layered,
        },
        factoryClock,
      );
      const value = board.value;
      const minute =
        value.state === "scheduled" ? value.minuteOfDay : undefined;
      const next =
        minute === undefined
          ? "—"
          : `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      board.sign.setText(`Tàu mô phỏng · ${next}`);
    }

    private reportStationDemo() {
      const board = this.stationDemo;
      if (!board) return;
      const visible =
        distance(this.point, board.approach) <= 2.15 ? board.value : undefined;
      if (board.reported === visible) return;
      board.reported = visible;
      hooks.lifeStationDeparture?.(visible);
    }

    private airportTalkContext(): AirportOverheardContext {
      const camera = this.logicalCamera(this.cameras.main);
      const zoom = this.displayZoom();
      const mid = this.cameras.main.midPoint;
      const visible = (sprite: Phaser.GameObjects.Image) =>
        sprite.visible &&
        Math.abs(sprite.x - mid.x) * zoom <= camera.width / 2 &&
        Math.abs(sprite.y - sprite.displayHeight / 2 - mid.y) * zoom <=
          camera.height / 2;
      return {
        ...factoryScope,
        world: this.world.id,
        opted: ambientPreview,
        clock: factoryClock,
        player: this.point,
        actors: this.world.entities.filter(({ kind }) => kind === "npc"),
        clear:
          this.airportActors.size === 2 &&
          [...this.airportActors.values()].every(visible),
        hidden: document.hidden,
        modal: hooks.paused() || !!hooks.lifeOverheardBlocked?.(),
      };
    }

    joinOverheard() {
      if (!ambientPreview || !this.airportSpeech) return;
      const joined = joinAirportOverheard(
        airportConversation,
        this.airportTalkContext(),
      );
      if (!joined) return;
      airportConversation = joined.state;
      showOverheard({ joined: true });
    }

    toggleOverheard() {
      if (airportConversation.stage !== "running") return;
      this.airportManualPause = !this.airportManualPause;
      this.airportTalkMs = 0;
      this.airportTalkFrozen = true;
      this.stepAirportTalk(0, hooks.get().settings.reducedMotion);
    }

    private clearAirportGesture() {
      this.airportLean?.setAngle(0);
      this.airportLean = undefined;
      delete this.game.canvas.dataset.lifeOverheardGesture;
    }

    dismissOverheard() {
      airportConversation = { stage: "closed" };
      this.clearAirportGesture();
      this.airportSpeech?.setVisible(false);
      delete this.game.canvas.dataset.lifeOverheardSpeaker;
      showOverheard();
    }

    private stepAirportTalk(delta: number, reduced: boolean) {
      if (
        !ambientPreview ||
        !this.airportSpeech ||
        airportConversation.stage === "closed"
      )
        return;
      this.airportTalkMs += delta <= 250 ? delta : 0;
      const frozen =
        document.hidden || hooks.paused() || !!hooks.lifeOverheardBlocked?.();
      if (!frozen && this.airportTalkMs < 100 && !this.airportTalkFrozen)
        return;
      const context = this.airportTalkContext();
      const advance = this.airportTalkFrozen ? 0 : this.airportTalkMs;
      this.airportTalkMs = 0;
      this.airportTalkFrozen = frozen || this.airportManualPause;
      if (this.airportManualPause && !frozen) {
        if (!airportOverheardView(airportConversation, context)) {
          this.dismissOverheard();
          return;
        }
        this.clearAirportGesture();
        this.airportSpeech.setVisible(false);
        delete this.game.canvas.dataset.lifeOverheardSpeaker;
        showOverheard({ paused: true });
        return;
      }
      const wasJoined =
        airportConversation.stage === "finished" && airportConversation.joined;
      airportConversation = pulseAirportOverheard(
        airportConversation,
        context,
        advance,
      );
      const view = airportOverheardView(airportConversation, context);
      const line = view && "turn" in view ? view.turn : undefined;
      const actor = line && this.airportActors.get(line.speaker);
      if (line && actor) {
        const bubble = this.airportSpeech;
        if (bubble.text !== line.zh) bubble.setText(line.zh);
        bubble
          .setPosition(actor.x, actor.y - actor.displayHeight - 18)
          .setVisible(true);
        this.game.canvas.dataset.lifeOverheardSpeaker = line.speaker;
        if (!reduced) {
          if (this.airportLean !== actor) this.clearAirportGesture();
          this.airportLean = actor;
          const partner = this.airportActors.get(
            line.speaker === "liu" ? "zhang" : "liu",
          );
          const sign = partner && partner.x < actor.x ? -1 : 1;
          actor.setAngle(sign * 1.4);
          this.game.canvas.dataset.lifeOverheardGesture = line.speaker;
        } else this.clearAirportGesture();
      } else {
        this.clearAirportGesture();
        this.airportSpeech.setVisible(false);
        delete this.game.canvas.dataset.lifeOverheardSpeaker;
      }
      if (wasJoined && airportConversation.stage === "finished" && !frozen)
        showOverheard({ joined: true });
      else showOverheard(view);
    }

    private stepLogisticsWork(delta: number, reduced: boolean) {
      const work = this.logisticsWork;
      if (!work) return;
      const previous = work.frame;
      const meeting = this.marketMeeting;
      const atPost =
        !meeting ||
        (!meeting.motion.path &&
          distance(meeting.motion.at, meeting.home) < 1e-6 &&
          desiredMarketMeetingPlace(marketMeetingInput) === "post");
      const frame = pulseWorkProp(previous, logisticsWorking && atPost, {
        settledAtWork: atPost,
        paused:
          hooks.paused() ||
          !!hooks.lifeLogisticsPanelOpen?.() ||
          document.hidden ||
          this.target === "sun",
        reducedMotion: reduced,
        deltaMs: delta,
      });
      work.frame = frame;
      if (previous?.pose === frame.pose) return;
      const data = this.game.canvas.dataset;
      if (frame.pose === "idle") {
        work.parcel.setVisible(false);
        delete data.lifeLogisticsWorkPose;
        return;
      }
      const held = frame.pose === "read-label";
      work.parcel
        .setPosition(
          held ? work.sprite.x - 14 : work.rest.x,
          held ? work.sprite.y - work.sprite.displayHeight * 0.46 : work.rest.y,
        )
        .setAngle(held ? -12 : frame.pose === "pick-label" ? 8 : 0)
        .setDepth(work.sprite.depth + 0.2)
        .setVisible(true);
      data.lifeLogisticsWorkPose = held
        ? "fold-parcel"
        : frame.pose === "pick-label"
          ? "pick-parcel"
          : "return-parcel";
    }

    private stepOfficeWork(delta: number, reduced: boolean) {
      const work = this.officeWork;
      if (!work) return;
      const previous = work.frame;
      const frame = pulseWorkProp(previous, officeWorking, {
        settledAtWork: true,
        paused:
          hooks.paused() ||
          !!hooks.lifeOfficePanelOpen?.() ||
          document.hidden ||
          this.target === lifeOffice.coworker,
        reducedMotion: reduced,
        deltaMs: delta,
      });
      work.frame = frame;
      if (previous?.pose === frame.pose) return;
      const canvas = this.game.canvas;
      if (frame.pose === "idle") {
        work.agenda.setVisible(false);
        delete canvas.dataset.lifeOfficeWorkPose;
        return;
      }
      const held = frame.pose === "read-label";
      const sprite = work.sprite;
      work.agenda
        .setPosition(
          sprite.x + (held ? 12 : 20),
          sprite.y - sprite.displayHeight * (held ? 0.56 : 0.41),
        )
        .setDepth(sprite.depth + 0.1)
        .setAngle(held ? -10 : frame.pose === "pick-label" ? 24 : 10)
        .setVisible(true);
      canvas.dataset.lifeOfficeWorkPose = held
        ? "read-schedule"
        : frame.pose === "pick-label"
          ? "pick-schedule"
          : "return-schedule";
    }

    private stepFactoryWork(delta: number, reduced: boolean) {
      const npc = this.factoryNpc;
      if (!npc?.sprite || !npc.workLabel || npc.base.id !== lifeFactory.world)
        return;
      const previous = npc.workFrame;
      const next = pulseFactoryWork(previous, {
        activity: factoryActivity,
        settledAtWork:
          npc.active && !npc.path && distance(npc.point, npc.home) < 0.01,
        paused:
          hooks.paused() ||
          !!hooks.lifeFactoryPanelOpen?.() ||
          document.hidden ||
          this.target === lifeFactory.supervisor,
        reducedMotion: reduced,
        deltaMs: delta,
      });
      npc.workFrame = next;
      if (previous?.pose === next.pose) return;
      const label = npc.workLabel;
      const data = this.game.canvas.dataset;
      if (next.pose === "idle") {
        label.setVisible(false);
        delete data.lifeFactoryWorkPose;
        return;
      }
      const sprite = npc.sprite;
      const sign = sprite.flipX ? -1 : 1;
      const held = next.pose === "read-label";
      label
        .setPosition(
          sprite.x + sign * (held ? 13 : 20),
          sprite.y - sprite.displayHeight * (held ? 0.56 : 0.39),
        )
        .setAngle(sign * (held ? -12 : next.pose === "pick-label" ? 25 : 12))
        .setDepth(sprite.depth + 0.1)
        .setVisible(true);
      data.lifeFactoryWorkPose = next.pose;
    }

    private stepFactoryNpc(delta: number, reduced: boolean) {
      const npc = this.factoryNpc;
      if (!npc?.active) {
        if (npc) this.updateFactoryDuty();
        return;
      }
      if (!npc.path || !npc.sprite || !npc.hit) return;
      const paused =
        hooks.paused() ||
        hooks.lifeFactoryPanelOpen?.() ||
        document.hidden ||
        this.target === lifeFactory.supervisor;
      const next = pulseNpcPath(
        npc.path,
        this.rainActor ? this.world : npc.base,
        npc.elapsed,
        delta,
        {
          paused,
          player: this.point,
        },
      );
      if (!next) return;
      const sprite = npc.sprite;
      if (next.state === "paused" || next.state === "blocked") {
        sprite.setAngle(0);
        return;
      }
      const nextWorld = this.factoryWorld(npc.base, next.at);
      const placed = this.rainActor
        ? nextWorld.entities.find(({ id }) => id === lifeFactory.supervisor)
        : next.at;
      if (
        !placed ||
        distance(placed, next.at) > 1e-6 ||
        !canStand(nextWorld, this.point)
      ) {
        sprite.setAngle(0);
        return;
      }
      npc.elapsed = next.elapsedMs;
      if (next.state === "arrived") npc.path = undefined;
      const before = this.project(npc.point);
      npc.point = next.at;
      this.world = nextWorld;
      this.collision = this.world;
      const p = this.project(next.at);
      const dx = p.x - before.x;
      const dy = p.y - before.y;
      sprite.setPosition(p.x, p.y).setDepth(p.y);
      if (Math.abs(dx) > 0.05) sprite.setFlipX(dx < 0);
      sprite.setAngle(
        reduced || next.state === "arrived"
          ? 0
          : Math.sin(npc.elapsed / 75) * 1.5,
      );
      npc.shadow?.setPosition(p.x + 6, p.y + 1);
      npc.contact?.update();
      if (npc.badge) npc.badge.setPosition(npc.badge.x + dx, npc.badge.y + dy);
      if (npc.speech && npc.speechAnchor)
        npc.speech.setPosition(
          p.x - npc.speechAnchor.x,
          p.y - npc.speechAnchor.y,
        );
      npc.hit.badge = { x: npc.hit.badge.x + dx, y: npc.hit.badge.y + dy };
      npc.hit.body = sprite.getBounds();
      npc.hit.depth = sprite.depth;
      this.badgeAnchors.set(lifeFactory.supervisor, npc.hit.badge);
      this.game.canvas.dataset.lifeFactoryNpcBadge = `${npc.hit.badge.x.toFixed(3)},${npc.hit.badge.y.toFixed(3)}`;
      this.game.canvas.dataset.lifeFactoryNpcPosition = `${next.at.x.toFixed(3)},${next.at.y.toFixed(3)}`;
      if (
        next.state === "arrived" &&
        npc.transfer &&
        finishFactoryNpcTransfer(
          factoryScope,
          factoryClock,
          npc.transfer.from,
          npc.base.id,
          { portalId: npc.transfer.portalId, at: npc.point },
          paused,
        )
      ) {
        this.world = this.collision = this.factoryWorld(npc.base);
        npc.destination = undefined;
        npc.transfer = undefined;
        this.showFactoryNpc(false);
      }
      if (
        this.hoveredId === lifeFactory.supervisor ||
        this.nearEntityId === lifeFactory.supervisor
      )
        this.refreshLabel();
    }
    private lifeAmbient?: Phaser.GameObjects.Rectangle;
    private weatherGraphics?: Phaser.GameObjects.Graphics;
    private weatherFrame?: {
      episode: string;
      phase: number;
      pattern: ReturnType<typeof rainPattern>;
      remainder: number;
    };

    refreshLifeAmbient() {
      if (!this.lifeAmbient) return;
      const style = lifeAmbientPalette(lifeLight);
      const active = this.weatherGraphics ? weather : undefined;
      const alpha = weatherLayerAlpha(active?.condition, style.alpha);
      const color =
        style.alpha || !active || active.condition === "clear"
          ? style.color
          : 0x405b71;
      this.lifeAmbient.setFillStyle(color, alpha).setVisible(alpha > 0);
      const data = this.game.canvas.dataset;
      if (lifeLight) data.lifeLight = lifeLight;
      else delete data.lifeLight;
      if (active) data.lifeWeather = active.condition;
      else delete data.lifeWeather;
      if (active?.condition !== "rain") this.clearRain();
    }

    private clearRain() {
      this.weatherGraphics?.clear();
      this.weatherFrame = undefined;
      const data = this.game.canvas.dataset;
      delete data.lifeWeatherMotion;
      delete data.lifeWeatherParticleCount;
    }

    private paintRain(delta: number, reduced: boolean) {
      const graphics = this.weatherGraphics;
      if (!graphics || weather?.condition !== "rain") return;
      const data = this.game.canvas.dataset;
      if (reduced || motionPreference?.matches) {
        if (data.lifeWeatherMotion !== "static") {
          this.clearRain();
          data.lifeWeatherMotion = "static";
          data.lifeWeatherParticleCount = "0";
        }
        return;
      }
      if (document.hidden || hooks.paused()) return;
      const dt = Math.min(50, Math.max(0, delta));
      if (!Number.isFinite(dt)) return;
      if (this.weatherFrame?.episode !== weather.episode)
        this.weatherFrame = {
          episode: weather.episode,
          phase: 0,
          pattern: rainPattern(weather.episode),
          remainder: 0,
        };
      const frame = this.weatherFrame;
      frame.remainder += dt;
      if (frame.remainder < 32 && data.lifeWeatherMotion === "animated") return;
      frame.phase += frame.remainder / 1000;
      frame.remainder = 0;
      const { x, y, width, height } = this.cameras.main.worldView;
      if (width <= 0 || height <= 0) return;
      const zoom = this.cameras.main.zoom;
      if (!Number.isFinite(zoom) || zoom <= 0) return;
      graphics
        .clear()
        .lineStyle(Math.max(0.9, 1.1 / zoom), 0xdaf2ff, 0.72)
        .beginPath();
      for (const drop of frame.pattern) {
        const length = drop.length / zoom;
        const sx = x + ((drop.x + frame.phase * drop.speed * 0.12) % 1) * width;
        const sy = y + ((drop.y + frame.phase * drop.speed) % 1) * height;
        graphics.moveTo(sx, sy).lineTo(sx - length * 0.32, sy + length);
      }
      graphics.strokePath();
      if (data.lifeWeatherMotion !== "animated") {
        data.lifeWeatherMotion = "animated";
        data.lifeWeatherParticleCount = String(frame.pattern.length);
      }
    }
    private stage3d?: Stage3D;
    private actorModel?: ReturnType<typeof attachMapActor>;
    private player!: Phaser.GameObjects.Image;
    private factoryCartons: Phaser.GameObjects.Image[] = [];
    private carriedCarton?: Phaser.GameObjects.Image;
    private factoryCartonState?: string;

    private syncFactoryCartons() {
      if (this.world.id !== lifeFactory.world) return;
      const record = hooks.lifeFactoryQuarantine?.();
      const state = record
        ? `${record.day}:${record.box}:${record.stage}`
        : "initial";
      const data = this.game.canvas.dataset;
      if (state !== this.factoryCartonState) {
        this.factoryCartonState = state;
        for (const sprite of this.factoryCartons) sprite.destroy();
        this.factoryCartons = [];
        this.carriedCarton = undefined;
        const placements = factoryCartonPlacements(this.world, record);
        const bench = this.world.entities.find(
          (e) => e.id === lifeFactory.bench,
        );
        for (const placement of placements) {
          const sprite =
            placement.location === "carry"
              ? factoryCartonImage(this, this.point, 0)
              : factoryCartonImage(this, placement.foot, placement.lift);
          if (!sprite) continue;
          this.factoryCartons.push(sprite);
          if (placement.location === "carry") this.carriedCarton = sprite;
          else if (placement.location === "bench" && bench)
            sprite.setDepth(
              Math.max(sprite.depth, layerProject(bench).y + 0.03),
            );
          else sprite.setDepth(sprite.depth + 0.03);
        }
        data.lifeFactoryCartons = placements
          .map((item) => `${item.box}:${item.location}`)
          .join(",");
      }
      if (this.carriedCarton) {
        const side = data.facing === "side-left" ? -1 : 1;
        this.carriedCarton
          .setPosition(
            this.player.x + side * this.player.displayHeight * 0.14,
            this.player.y - this.player.displayHeight * 0.35,
          )
          .setDepth(
            this.player.depth + (data.facing === "back" ? -0.08 : 0.09),
          );
      }
    }
    private frameSet!: ReturnType<typeof sceneFrames>;
    private playerKey: Profile["avatar"] = "player";
    private playerBack = false;
    private walkPose = idleWalk;
    private lifePose = lifeWalkRest(false);
    private activeLifeArt?: LifeWalkArt;
    private playerShadow?: Phaser.GameObjects.Image;
    private lightTrace = false;
    private actorContact = false;
    private playerFeet?: ReturnType<typeof attachMarketActorContact>;
    private marker!: Phaser.GameObjects.Graphics;
    private questHalo!: Phaser.GameObjects.Graphics;
    private badgeAnchors = new Map<string, Point>();
    private hoveredId?: string;
    private nearEntityId?: string;
    private lastQuestTarget?: string;
    private labelBox!: Phaser.GameObjects.Graphics;
    private labelText!: Phaser.GameObjects.Text;
    private floor!: Phaser.GameObjects.Graphics;
    private point!: Point;
    private surface: ReturnType<typeof worldSurface>;
    private layered = false;
    private renderDensity: CanvasDensity = 1;

    private syncDensity() {
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (width < 1 || height < 1) return;
      const next = canvasDensity(
        width,
        height,
        window.devicePixelRatio,
        customScale,
        this.layered,
      );
      const changed = next !== this.renderDensity;
      this.renderDensity = next;
      const canvas = this.game.canvas;
      canvas.dataset.renderDensity = String(next);
      if (!customScale) return;
      if (changed) this.scale.setZoom(1 / next);
      if (
        changed ||
        canvas.width !== width * next ||
        canvas.height !== height * next
      ) {
        // Scale.NONE does not set CSS dimensions on a 1× resize after setZoom.
        if (next === 1) {
          canvas.style.width = width + "px";
          canvas.style.height = height + "px";
        }
        this.scale.resize(width * next, height * next);
      }
    }

    private logicalCamera(cam: { width: number; height: number }) {
      return this.renderDensity === 1
        ? cam
        : {
            width: cam.width / this.renderDensity,
            height: cam.height / this.renderDensity,
          };
    }

    private displayZoom() {
      return this.cameras.main.zoom / this.renderDensity;
    }

    private worldText = new Set<Phaser.GameObjects.Text>();

    private applyTextDensity(text: Phaser.GameObjects.Text) {
      const density = this.renderDensity;
      if (text.style.resolution === density) return;
      // CanvasRenderer sizes the glyph texture with source resolution.
      text.frame.source.resolution = density;
      text.setResolution(density);
    }

    private trackWorldText(object: Phaser.GameObjects.GameObject) {
      if (!(object instanceof Phaser.GameObjects.Text)) return;
      this.worldText.add(object);
      this.applyTextDensity(object);
      object.once(Phaser.GameObjects.Events.DESTROY, () =>
        this.worldText.delete(object),
      );
    }

    private syncLabelDensity() {
      for (const text of this.worldText) this.applyTextDensity(text);
      if (!this.labelText?.scene) return;
      const canvas = this.game.canvas;
      canvas.dataset.labelDensity = String(
        this.labelText.frame.source.resolution,
      );
      canvas.dataset.worldTextCount = String(this.worldText.size);
    }

    private sidePilot = false;
    private footTrace = false;
    private plantFeet = false;
    private logisticsParcel?: ReturnType<typeof createLogisticsParcel>;
    private carrySideSupport = false;
    private footLock = restFootLock;
    private marketLayout?: ReturnType<typeof marketFloorPosition>;
    private scalePractice?: Phaser.GameObjects.Container;
    private packedApples?: Phaser.GameObjects.Graphics;
    private practiceLampView?: Phaser.GameObjects.Graphics;

    togglePracticeLamp() {
      if (
        this.world?.id !== "hotel-guest-room" ||
        !this.layered ||
        !physicalSeatPreview(window.location.search)
      )
        return false;
      if (this.practiceLampView) {
        this.practiceLampView.destroy();
        this.practiceLampView = undefined;
        delete this.game.canvas.dataset.practiceLamp;
        hooks.practiceLamp?.(false);
        return true;
      }
      const lamp = this.world.entities.find(
        ({ id }) => id === "guest-room-lamp",
      );
      if (!lamp || distance(this.point, lamp) > 1.6) return false;
      const at = this.project(lamp);
      const glow = this.add.graphics().setDepth(at.y + 0.55);
      const shade = at.y - 54;
      glow.fillStyle(0xffcf78, 0.09).fillCircle(at.x, shade, 33);
      glow.fillStyle(0xffd58c, 0.17).fillCircle(at.x, shade, 23);
      glow.fillStyle(0xffe2a5, 0.24).fillCircle(at.x, shade, 14);
      glow.fillStyle(0xffefc2, 0.25).fillEllipse(at.x, shade + 11, 24, 9);
      this.practiceLampView = glow;
      this.game.canvas.dataset.practiceLamp = "on";
      hooks.practiceLamp?.(true);
      return true;
    }

    showPracticeScale(step: number) {
      this.drawMarketScale(step === 1 ? 0 : step === 2 ? 2 : undefined);
    }

    showOrderScale(quantity: number) {
      this.drawMarketScale(isAppleQuantity(quantity) ? quantity : undefined);
    }

    showPackedApples(visible: boolean) {
      this.packedApples?.destroy();
      this.packedApples = undefined;
      delete this.game.canvas.dataset.marketAppleBag;
      if (
        !visible ||
        !this.marketLayout ||
        !canPlayMarketOrder(this.world.id, location.search)
      )
        return;
      const table = this.world.entities.find(
        ({ id }) => id === marketOrderPacking,
      );
      if (!table) return;
      const at = this.project(table);
      const bag = this.add
        .graphics()
        .setPosition(at.x, at.y - 22)
        .setDepth(at.y + 0.65);
      bag.fillStyle(0x513521, 0.3).fillEllipse(2, 3, 26, 7);
      bag.fillStyle(0xc69251).fillRoundedRect(-11, -18, 22, 20, 3);
      bag.fillStyle(0xe8bd83).fillRoundedRect(-9, -17, 16, 18, 3);
      bag.lineStyle(2, 0x82522f).strokeRoundedRect(-5, -24, 10, 9, 3);
      bag.fillStyle(0xa34a31).fillCircle(0, -7, 4);
      bag.fillStyle(0x447548).fillEllipse(2, -11, 4, 2);
      this.packedApples = bag;
      this.game.canvas.dataset.marketAppleBag = "packed";
    }

    private drawMarketScale(quantity?: number) {
      if (
        this.world?.id !== "market" ||
        !this.marketLayout ||
        !useMapActions(location.search)
      )
        return;
      this.scalePractice?.destroy();
      this.scalePractice = undefined;
      delete this.game.canvas.dataset.practiceScale;
      if (quantity === undefined) return;
      const scale = this.world.entities.find(({ id }) => id === "market-scale");
      if (!scale || distance(this.point, scale) > 1.6) return;
      const grams = marketOrderGrams(quantity);
      this.scalePractice = drawPracticeScale(
        this,
        this.project(scale),
        grams,
        quantity,
      );
      this.game.canvas.dataset.practiceScale = `${grams}g`;
    }

    private saveMove() {
      if (this.marketLayout) {
        this.marketLayout.move(this.point);
        hooks.move(this.point, hooks.isolatedWalk === true);
      } else hooks.move(this.point);
    }

    private project(point: Point) {
      if (this.layered) return layerProject(point);
      return this.surface
        ? surfaceProject(point, this.world, this.surface)
        : project(point);
    }

    private ground(point: Point) {
      if (this.layered) return layerUnproject(point);
      return this.surface
        ? surfaceUnproject(point, this.world, this.surface)
        : unproject(point);
    }

    private pilotEnabled = false;
    private pilotZoom = defaultRestaurantZoom;
    private pilotRun = false;
    private visitGreeting = false;
    private gesture?: { kind: GreetingGesture; elapsed: number };
    private gestureDrawing?: Phaser.GameObjects.Graphics;
    private gaoView?: Phaser.GameObjects.Image;

    pilotVisitGreeting() {
      if (!this.pilotEnabled || this.sitting || hooks.paused()) return;
      this.visitGreeting = true;
      this.interact(restaurantGreetingNpc.id);
    }

    pilotGreetingNear() {
      const npc = this.pilotEnabled
        ? this.entity(restaurantGreetingNpc.id)
        : undefined;
      return !!npc && !this.sitting && distance(npc, this.point) <= 1.28;
    }

    pilotGesture(kind: GreetingGesture) {
      if (!this.pilotGreetingNear()) return;
      this.gesture = { kind, elapsed: 0 };
    }

    private renderGreeting(delta: number, quiet: boolean) {
      const next = this.gesture;
      if (!next || !this.gaoView) return;
      const g = (this.gestureDrawing ??= this.add.graphics().setDepth(3003));
      g.clear();
      const at = (next.elapsed += Math.min(delta, 50));
      if (at >= 900 || !this.pilotGreetingNear()) {
        this.gesture = undefined;
        delete this.game.canvas.dataset.pilotGreeting;
        return;
      }
      const npc = this.gaoView;
      const player = this.player;
      const step = quiet ? 0 : Math.sin(at / 90);
      const a = { x: player.x, y: player.y - player.displayHeight * 0.55 };
      const b = { x: npc.x, y: npc.y - npc.displayHeight * 0.55 };
      const towards = a.x < b.x ? 1 : -1;
      const articulation = (
        ax: number,
        ay: number,
        bx: number,
        by: number,
        color: number,
      ) => {
        g.lineStyle(6, color).lineBetween(
          ax,
          ay,
          (ax + bx) / 2,
          Math.max(ay, by) + 3,
        );
        g.lineStyle(5, 0xe6b58d).lineBetween(
          (ax + bx) / 2,
          Math.max(ay, by) + 3,
          bx,
          by,
        );
        g.fillStyle(0xf2c6a4).fillCircle(bx, by, 3.6);
      };
      if (next.kind === "wave") {
        articulation(
          a.x + towards * 8,
          a.y,
          a.x + towards * (20 + 3 * step),
          a.y - 17,
          0x7099b6,
        );
      } else {
        const x = (a.x + b.x) / 2;
        const y = (a.y + b.y) / 2 + 4 + step * 1.8;
        articulation(a.x + towards * 5, a.y, x - 1, y, 0x7099b6);
        articulation(b.x - towards * 5, b.y, x + 1, y, 0x5c4950);
      }
      this.game.canvas.dataset.pilotGreeting = next.kind;
    }

    private sitting?: { id: PilotSeatId; chair: Point; elapsed: number };
    private requestedSeat?: { id: string; point: Point };
    private physicalSitting?: {
      entity: Entity;
      at: Point;
      texture: string;
      elapsed: number;
    };

    sitAt(id: string) {
      if (
        !this.layered ||
        hooks.paused() ||
        this.sitting ||
        this.physicalSitting
      )
        return false;
      const e = this.entity(id);
      const target = physicalSeatTarget(
        this.world.id,
        id,
        window.location.search,
        hooks.isolatedWalk,
      );
      const texture = physicalSeatTexture(this.playerKey);
      if (!e || !target || !texture || !this.textures.exists(texture))
        return false;
      const arrival = physicalSeatApproach(this.collision, e, this.point);
      if (!arrival) {
        hooks.blocked();
        return false;
      }
      this.cancelNavigation();
      this.requestedSeat = { id, point: arrival.point };
      this.target = id;
      this.path = arrival.path;
      if (!arrival.path.length) this.finish(e);
      return true;
    }

    standFromSeat() {
      if (!this.physicalSitting) return;
      this.physicalSitting = undefined;
      this.playerShadow?.setVisible(true);
      this.player.setFlipX(false);
      this.applyPlayer();
      const at = this.project(this.point);
      this.player.setPosition(at.x, at.y).setDepth(at.y + 0.2);
      delete this.game.canvas.dataset.physicalSeat;
      delete this.game.canvas.dataset.physicalSeatTexture;
      hooks.physicalSeat?.(undefined);
    }

    private renderPhysicalSeat(delta: number, quiet: boolean) {
      const seat = this.physicalSitting;
      if (!seat) return false;
      const from = this.project(this.point);
      const anchor = this.project(seat.entity);
      const t = quiet
        ? 1
        : Math.min(1, (seat.elapsed += Math.min(delta, 50)) / seatTransitionMs);
      if (this.player.texture.key !== seat.texture) {
        this.player
          .setTexture(seat.texture)
          .setOrigin(0.43, 0.972)
          .setFlipX(false);
        this.player.setScale(chibiPlayerHeight / this.player.frame.realHeight);
      }
      this.reportPlayerHeight();
      this.playerShadow?.setVisible(false);
      this.player
        .setPosition(
          from.x + (seat.at.x - from.x) * t,
          from.y + (seat.at.y - from.y) * t,
        )
        .setDepth(anchor.y + 0.28);
      this.game.canvas.dataset.physicalSeatTexture = this.player.texture.key;
      this.follow(anchor, 1, delta, quiet);
      return true;
    }

    private ticketPractice: StationTicketState = "idle";

    private hasStationTicketPreview() {
      return (
        !hooks.isolatedWalk &&
        this.layered &&
        stationTicketPreview(this.world.id, window.location.search)
      );
    }

    private publishStationTicket() {
      const state = this.game.canvas.dataset;
      if (this.hasStationTicketPreview())
        state.stationTicketState = this.ticketPractice;
      else delete state.stationTicketState;
      hooks.stationTicket?.(this.ticketPractice);
    }

    stationTicketAction(action: StationTicketAction) {
      if (
        !this.hasStationTicketPreview() ||
        !hooks.paused() ||
        action === "board"
      )
        return false;
      const id = action === "scan" ? stationTicketGate : stationTicketMachine;
      const point = this.world.navigation?.approaches[id];
      if (!point || distance(this.point, point) > 0.22) return false;
      const next = nextStationTicket(this.ticketPractice, action);
      if (next === this.ticketPractice) return false;
      this.ticketPractice = next;
      this.publishStationTicket();
      return true;
    }

    private eatingMs = 0;
    private seatViews = new Map<PilotSeatId, Phaser.GameObjects.Image>();

    pilotFindSeat() {
      if (!this.pilotEnabled || this.sitting || hooks.paused()) return;
      const next = [...pilotSeatIds]
        .sort(
          (a, b) =>
            distance(this.entity(a) ?? this.point, this.point) -
            distance(this.entity(b) ?? this.point, this.point),
        )
        .find((id) => pilotSeatApproach(this.collision, id));
      if (next) this.interact(next);
    }

    private refreshmentFixtures = new Map<
      LifeCafeTarget | LifeBistroSceneTarget,
      { entity: Entity; sprite: Phaser.GameObjects.Image }
    >();
    private refreshmentCup?: Phaser.GameObjects.Graphics;
    private refreshmentCupPlacement?: {
      view: LifeRefreshmentCupView;
      phase: Exclude<
        LifeCafeVisit | LifeBistroVisit,
        { phase: "menu" }
      >["phase"];
    };
    private cafeEveningGlow?: Phaser.GameObjects.Graphics;
    setLifeCafeEvening(open: boolean) {
      if (!hooks.lifeCafePreview || this.world?.id !== lifeCafe.world) return;
      if (!open) {
        this.cafeEveningGlow?.destroy();
        this.cafeEveningGlow = undefined;
        delete this.game.canvas.dataset.lifeCafeEvening;
        this.cameras.main.setBackgroundColor("#aac6a6");
        return;
      }
      if (this.cafeEveningGlow?.active) return;
      this.cameras.main.setBackgroundColor("#758776");
      const lamp = this.add.graphics().setDepth(-14);
      for (const anchor of [
        { x: 4.5, y: 1.8 },
        { x: 3.5, y: 4.3 },
        { x: 7.4, y: 1.6 },
      ]) {
        const p = this.project(anchor);
        for (let i = 4; i >= 1; i--)
          lamp
            .fillStyle(0xffca75, 0.047)
            .fillEllipse(p.x, p.y, 35 + i * 22, 14 + i * 11);
      }
      this.cafeEveningGlow = lamp;
      this.game.canvas.dataset.lifeCafeEvening = "open";
    }
    private badmintonPartner?: Phaser.GameObjects.Image;
    private badmintonTarget?: Phaser.GameObjects.Graphics;
    private badmintonShuttle?: Phaser.GameObjects.Graphics;
    private badmintonFlight?: Phaser.Tweens.Tween;
    private badmintonMark?: Point;
    private badmintonArrived = false;
    isLifeBadmintonShuttleReady() {
      return this.badmintonReady() && this.badmintonArrived;
    }
    private badmintonReady() {
      return (
        hooks.lifeBadmintonPreview === true &&
        hooks.isolatedWalk === true &&
        hooks.experience === "beijing" &&
        this.world?.id === lifeBadmintonCourt.world &&
        this.layered &&
        this.scene.isActive()
      );
    }
    getLifeBadmintonPresence(): LifeBadmintonPresence | undefined {
      const npc = this.badmintonPartner;
      const partner = this.entity(lifeBadmintonCourt.npc);
      if (
        !this.badmintonReady() ||
        hooks.paused() ||
        document.hidden ||
        !npc?.active ||
        !npc.visible ||
        !partner
      )
        return;
      return {
        mode: "life",
        destination: "china",
        world: lifeBadmintonCourt.world,
        preview: true,
        layered: true,
        active: true,
        visible: true,
        player: { ...this.point },
        navigating:
          !!this.target ||
          this.path.length > 0 ||
          Object.values(this.controls ?? {}).some((key) => key.isDown),
        target: { id: partner.id, x: partner.x, y: partner.y, visible: true },
      };
    }
    private clearLifeBadmintonRally() {
      this.badmintonFlight?.remove();
      this.badmintonFlight = undefined;
      this.badmintonShuttle?.destroy();
      this.badmintonShuttle = undefined;
      this.badmintonTarget?.destroy();
      this.badmintonTarget = undefined;
      this.badmintonMark = undefined;
      this.badmintonArrived = false;
      const data = this.game.canvas.dataset;
      delete data.lifeBadmintonRally;
      delete data.lifeBadmintonTarget;
      delete data.lifeBadmintonShuttle;
    }
    showLifeBadmintonRally(
      rally?: { index: number; side: "left" | "right" },
      returnedFrom?: Point,
    ) {
      this.clearLifeBadmintonRally();
      if (!this.badmintonReady() || (!rally && !returnedFrom)) return;
      const data = this.game.canvas.dataset;
      const source = this.project(lifeBadmintonCourt.partner);
      const mark = rally ? lifeBadmintonCourt.receive[rally.side] : undefined;
      const end = mark ? this.project(mark) : undefined;
      if (rally && end && mark) {
        this.badmintonMark = mark;
        this.refreshLabel();
        this.badmintonTarget = paintBeihaiBadmintonTarget(this, rally.side);
        data.lifeBadmintonTarget = `${end.x},${end.y}`;
        data.lifeBadmintonRally = String(rally.index + 1);
      }
      const shuttle = this.add.graphics().setDepth(3005);
      shuttle.fillStyle(0xfff6d5).fillCircle(0, 0, 3);
      shuttle
        .lineStyle(1.4, 0xffe69f)
        .strokeLineShape(new Phaser.Geom.Line(-2, -3, -7, -7));
      this.badmintonShuttle = shuttle;
      const land = () => {
        if (end) {
          shuttle.setPosition(end.x, end.y - 15);
          this.badmintonArrived = true;
          data.lifeBadmintonShuttle = "ready";
        } else {
          shuttle.destroy();
          this.badmintonShuttle = undefined;
          delete data.lifeBadmintonShuttle;
        }
      };
      if (hooks.get().settings.reducedMotion) {
        land();
        return;
      }
      const flight = (from: Point, to: Point, done: () => void) => {
        const t = { progress: 0 };
        data.lifeBadmintonShuttle = "in-flight";
        shuttle.setPosition(from.x, from.y - 18);
        this.badmintonFlight = this.tweens.add({
          targets: t,
          progress: 1,
          duration: 380,
          onUpdate: () => {
            const a = t.progress;
            shuttle.setPosition(
              from.x + (to.x - from.x) * a,
              from.y + (to.y - from.y) * a - 16 - Math.sin(Math.PI * a) * 38,
            );
          },
          onComplete: () => {
            this.badmintonFlight = undefined;
            done();
          },
        });
      };
      const serve = () => (end ? flight(source, end, land) : land());
      if (returnedFrom) flight(this.project(returnedFrom), source, serve);
      else serve();
    }
    getLifeCafeScene(id: LifeCafeTarget) {
      if (hooks.lifeCafePreview)
        return this.getLifeRefreshmentScene(lifeCafe.world, id);
    }
    getLifeBistroScene(id: LifeBistroSceneTarget) {
      if (
        hooks.lifeBistroPreview &&
        hooks.isolatedWalk &&
        hooks.experience === "beijing" &&
        hooks.get().world === lifeBistro.world &&
        this.scene.isActive()
      )
        return this.getLifeRefreshmentScene(lifeBistro.world, id);
    }
    private getLifeRefreshmentScene<
      WorldId extends LifeRefreshmentCupView["world"],
      Target extends LifeCafeTarget | LifeBistroSceneTarget,
    >(world: WorldId, id: Target) {
      if (this.world?.id !== world || !this.layered || document.hidden) return;
      const fixture = this.refreshmentFixtures.get(id);
      if (!fixture || !fixture.sprite.active) return;
      const navigating =
        !!this.target ||
        this.path.length > 0 ||
        Object.entries(this.controls ?? {}).some(
          ([key, button]) =>
            ["W", "A", "S", "D", "UP", "DOWN", "LEFT", "RIGHT"].includes(
              key.toUpperCase(),
            ) && button.isDown,
        );
      const { entity, sprite } = fixture;
      return {
        mode: "life",
        destination: "china",
        world,
        active: true,
        layered: true,
        navigating,
        target: id,
        player: { ...this.point },
        object: {
          id: entity.id,
          x: entity.x,
          y: entity.y,
          visible: sprite.visible,
        },
      };
    }
    showLifeCafeDrink(visit?: LifeCafeVisit) {
      if (!hooks.lifeCafePreview || this.world?.id !== lifeCafe.world) return;
      this.showLifeRefreshmentDrink(lifeCafeCupView, visit);
    }
    showLifeBistroDrink(visit?: LifeBistroVisit) {
      if (
        !hooks.lifeBistroPreview ||
        !hooks.isolatedWalk ||
        hooks.experience !== "beijing" ||
        this.world?.id !== lifeBistro.world
      )
        return;
      this.showLifeRefreshmentDrink(lifeBistroCupView, visit);
    }
    private clearLifeRefreshmentDrink() {
      this.refreshmentCup?.destroy();
      this.refreshmentCup = undefined;
      this.refreshmentCupPlacement = undefined;
      delete this.game.canvas.dataset.lifeCafeDrink;
      delete this.game.canvas.dataset.lifeBistroDrink;
    }
    private showLifeRefreshmentDrink(
      view: LifeRefreshmentCupView,
      visit?: LifeCafeVisit | LifeBistroVisit,
    ) {
      this.clearLifeRefreshmentDrink();
      if (!visit || visit.phase === "menu") return;
      const empty =
        visit.phase === "drunk" ||
        visit.phase === "bill" ||
        visit.phase === "paid";
      const tone = {
        fruitJuice: 0xe79244,
        unsweetenedCoffee: 0x6b432b,
        hotTea: 0xb2793c,
        lemonade: 0xe9c959,
        hotBlackTea: 0xa15f36,
        warmSoyMilk: 0xf4e5be,
      }[visit.drinkId];
      const cup = this.add.graphics();
      this.refreshmentCup = cup;
      cup.fillStyle(0x334348, 0.26).fillEllipse(0, 1, 12, 5);
      cup.fillStyle(0xf7eee0).fillRoundedRect(-4, -10, 8, 10, 2);
      cup.lineStyle(1, 0x9d7051).strokeCircle(4, -5, 3);
      cup.fillStyle(empty ? 0xcdbda7 : tone).fillEllipse(0, -9.5, 7, 2.8);
      this.refreshmentCupPlacement = { view, phase: visit.phase };
      this.placeLifeRefreshmentDrink();
      this.game.canvas.dataset[view.dataset] = empty
        ? "table-empty"
        : visit.phase === "ordered"
          ? "on-pickup"
          : "carrying";
    }
    private placeLifeRefreshmentDrink() {
      const cup = this.refreshmentCup,
        placement = this.refreshmentCupPlacement;
      if (!cup || !placement || this.world.id !== placement.view.world) return;
      const { view, phase } = placement;
      if (phase === "picked-up") {
        const player = this.player;
        if (player?.active)
          cup
            .setPosition(player.x + 7, player.y - player.displayHeight * 0.32)
            .setDepth(player.depth + 0.25);
        return;
      }
      const pickup = phase === "ordered";
      const fixture = this.world.entities.find(
        (e) => e.id === (pickup ? view.pickup : view.table),
      );
      if (!fixture) return;
      const p = this.project(fixture);
      const offset = pickup ? undefined : view.tableOffset;
      const at = offset
        ? this.project({ x: fixture.x + offset.x, y: fixture.y + offset.y })
        : { x: p.x + 4, y: p.y };
      cup
        .setPosition(at.x, at.y - (pickup ? view.pickupY : view.tableY))
        .setDepth(p.y + 0.5);
    }

    private lifeCompanionBowl?: Phaser.GameObjects.Graphics;
    showLifeCompanionOrder(visible: boolean) {
      if (!visible) {
        this.lifeCompanionBowl?.destroy();
        this.lifeCompanionBowl = undefined;
        delete this.game.canvas.dataset.lifeDinnerCompanionOrder;
        return;
      }
      if (
        this.lifeCompanionBowl?.active ||
        !this.isLifeRestaurantCompanionSeated()
      )
        return;
      const table = this.entity("table1");
      if (!table) return;
      const p = this.project({ x: table.x + 0.32, y: table.y + 0.32 });
      const bowl = this.add
        .graphics()
        .setPosition(p.x, p.y - 20)
        .setDepth(this.project(table).y + 0.7);
      bowl.fillStyle(0x33494a, 0.34).fillEllipse(0, 1, 20, 10);
      bowl.fillStyle(0xf5ece2).fillEllipse(0, -1, 19, 12);
      bowl.fillStyle(0x8c482b).fillEllipse(0, -3, 15, 7);
      bowl.lineStyle(1.05, 0xf2d192);
      for (let i = 0; i < 3; i++)
        bowl.strokeEllipse(-1 + i, -4 + i * 0.6, 8, 3);
      bowl.fillStyle(0x5e8a4e).fillCircle(4, -3, 2);
      this.lifeCompanionBowl = bowl;
      this.game.canvas.dataset.lifeDinnerCompanionOrder = "beefNoodles";
    }

    private readonly lifeDinnerSeatTexture = "life-dinner-sun-seated-v1";
    private shiftLifeDinnerPose(seated: boolean) {
      const figure = this.lifeDinnerCompanion;
      if (!figure?.actor.active || figure.seated === seated) return;
      if (seated && !this.textures.exists(this.lifeDinnerSeatTexture)) return;
      const vendor = marketFloorRaster.sun;
      const at = this.project(
        seated
          ? lifeRestaurantCompanionSeat.point
          : lifeRestaurantCompanionSeat.approach,
      );
      const height = seated ? 73 : vendor.height;
      figure.actor
        .setTexture(seated ? this.lifeDinnerSeatTexture : vendor.texture)
        .setOrigin(0.5, seated ? 0.985 : vendor.origin[1])
        .setPosition(at.x, at.y + (seated ? 3 : 0))
        .setDepth(at.y + 0.13);
      figure.actor.setScale(height / figure.actor.frame.realHeight);
      figure.name.setPosition(at.x, at.y - height - 4);
      figure.shadow?.setPosition(at.x + 3, at.y + 1).setVisible(!seated);
      figure.seated = seated;
      this.game.canvas.dataset.lifeDinnerCompanionPose = seated
        ? "seated"
        : "standing";
      if (!seated) this.showLifeCompanionOrder(false);
      hooks.lifeCompanionPoseChanged?.();
    }

    isLifeRestaurantCompanionSeated() {
      return (
        this.lifeDinnerCompanion?.seated === true &&
        this.lifeDinnerCompanion.actor.texture.key ===
          this.lifeDinnerSeatTexture &&
        this.canTalkToLifeRestaurantCompanion()
      );
    }

    private lifeDinnerCompanion?: {
      actor: Phaser.GameObjects.Image;
      shadow?: Phaser.GameObjects.Image;
      name: Phaser.GameObjects.Text;
      seated: boolean;
    };
    private clearLifeDinnerCompanion() {
      this.showLifeCompanionOrder(false);
      const figure = this.lifeDinnerCompanion;
      figure?.actor.destroy();
      figure?.shadow?.destroy();
      figure?.name.destroy();
      this.lifeDinnerCompanion = undefined;
      delete this.game.canvas.dataset.lifeDinnerCompanion;
      delete this.game.canvas.dataset.lifeDinnerCompanionPose;
    }

    refreshLifeRestaurantCompanion() {
      const config = lifeRestaurantCompanionSeat;
      const due =
        hooks.isLifeRestaurantCompanionDue?.() === true &&
        this.world?.id === "restaurant" &&
        this.layered &&
        this.world.entities.some(({ id }) => id === config.id);
      if (!due) {
        this.clearLifeDinnerCompanion();
        return false;
      }
      if (this.lifeDinnerCompanion?.actor.active) return true;
      const art = marketFloorRaster.sun;
      if (!this.textures.exists(art.texture)) return false;
      const at = this.project(config.approach);
      const actor = this.add
        .image(at.x, at.y, art.texture)
        .setOrigin(art.origin[0], art.origin[1])
        .setDepth(at.y + 0.1);
      actor.setScale(art.height / actor.frame.realHeight);
      const shadow = paintedShadow(
        this,
        at.x + 3,
        at.y + 1,
        34,
        14,
        -12,
        "market",
      );
      const name = this.add
        .text(at.x, at.y - art.height - 4, "Tôn Mỹ", {
          fontFamily: "sans-serif",
          fontSize: "13px",
          color: "#143a3e",
          backgroundColor: "#f0faf5",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(3090);
      this.lifeDinnerCompanion = { actor, shadow, name, seated: false };
      this.game.canvas.dataset.lifeDinnerCompanionPose = "standing";
      this.game.canvas.dataset.lifeDinnerCompanion = "sun";
      return true;
    }

    canTalkToLifeRestaurantCompanion() {
      return (
        !!this.lifeDinnerCompanion?.actor?.visible &&
        this.lifeDinnerCompanion.actor.active &&
        this.getLifeRestaurantSeat()?.seatId ===
          lifeRestaurantCompanionSeat.playerSeatId &&
        hooks.isLifeRestaurantCompanionDue?.() === true
      );
    }

    getLifeRestaurantSeat() {
      const sitting = this.sitting;
      if (
        !hooks.lifeRestaurantDiningPreview ||
        !this.layered ||
        this.world?.id !== "restaurant" ||
        document.hidden ||
        !sitting ||
        this.target ||
        this.path.length > 0
      )
        return;
      const sprite = this.seatViews.get(sitting.id);
      return {
        seatId: sitting.id,
        player: { x: this.point.x, y: this.point.y },
        chair: {
          x: sitting.chair.x,
          y: sitting.chair.y,
          visible: sprite?.active === true && sprite.visible,
        },
      };
    }

    pilotStand() {
      if (!this.sitting) return;
      const sprite = this.seatViews.get(this.sitting.id);
      const chair = this.project(this.sitting.chair);
      sprite?.setPosition(chair.x, chair.y);
      this.pilotPlate();
      this.sitting = undefined;
      this.shiftLifeDinnerPose(false);
      this.eatingMs = 0;
      this.playerShadow?.setVisible(true);
      this.player.setFlipX(false);
      this.applyPlayer();
      const at = this.project(this.point);
      this.player.setPosition(at.x, at.y).setDepth(at.y + 0.2);
      delete this.game.canvas.dataset.pilotSeat;
      hooks.pilotSeat?.(undefined);
    }

    private plate?: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;

    pilotPlate(dish?: RestaurantDishId | "empty" | "noodles-empty") {
      this.plate?.destroy();
      this.plate = undefined;
      delete this.game.canvas.dataset.pilotPlate;
      if (!dish || !this.sitting) return;
      const table = this.entity(
        this.sitting.id === "restaurant-seat-1" ? "table1" : "table2",
      );
      if (!table) return;
      const foot = this.project(table);
      const at = this.project({ x: table.x + 0.17, y: table.y - 0.42 });
      const texture =
        "pilot-seat-" +
        (dish === "dumplings"
          ? "meal"
          : dish === "beefNoodles"
            ? "noodles"
            : dish);
      if (this.textures.exists(texture)) {
        this.plate = this.add
          .image(at.x, at.y - 25, texture)
          .setOrigin(0.5, 0.5572444)
          .setDisplaySize(28.06, 28.06)
          .setDepth(foot.y + 0.8);
        this.game.canvas.dataset.pilotPlate = dish;
        return;
      }
      const g = (this.plate = this.add.graphics().setDepth(foot.y + 0.8));
      const y = at.y - 30;
      g.fillStyle(0x23303a, 0.27).fillEllipse(at.x + 1, y + 2, 24, 10);
      g.fillStyle(0xd3e7e8).fillEllipse(at.x, y, 24, 12);
      g.fillStyle(0xf7fcf9).fillEllipse(at.x, y - 1, 22, 10);
      if (dish === "dumplings") {
        for (const [dx, dy] of [
          [-5, -1],
          [1, -3],
          [6, 0],
          [0, 2],
        ]) {
          g.fillStyle(0xc5a376).fillEllipse(at.x + dx, y + dy, 7, 5);
          g.fillStyle(0xffe6b2).fillEllipse(at.x + dx, y + dy - 1, 6, 4);
        }
      } else if (dish === "beefNoodles") {
        g.fillStyle(0xa46132).fillEllipse(at.x, y - 1, 17, 7);
        for (let i = -2; i <= 2; i++)
          g.lineStyle(0.9, 0xf2c782).lineBetween(
            at.x + i * 2 - 3,
            y - 2,
            at.x + i * 2,
            y + 1,
          );
        g.fillStyle(0x62904f).fillCircle(at.x + 4, y - 2, 2);
      }
      this.game.canvas.dataset.pilotPlate = dish;
    }

    pilotEat() {
      if (this.sitting) this.eatingMs = 1800;
    }

    private renderSeat(delta: number, quiet: boolean) {
      if (!this.sitting) return false;
      const seat = this.sitting;
      const at = this.project(seatedRenderPoint(seat.chair));
      const from = this.project(this.point);
      const chair = this.project(seat.chair);
      const t = quiet
        ? 1
        : Math.min(1, (seat.elapsed += Math.min(delta, 50)) / seatTransitionMs);
      if (t >= 1 && seat.id === lifeRestaurantCompanionSeat.playerSeatId)
        this.shiftLifeDinnerPose(true);
      const pull = Math.sin(t * Math.PI) * 5;
      this.seatViews
        .get(seat.id)
        ?.setPosition(chair.x + pull, chair.y + pull * 0.35);
      const gender = this.playerKey === "traveler-male" ? "male" : "female";
      const eat =
        this.eatingMs > 0 &&
        (quiet || Math.floor(this.eatingMs / 360) % 2 === 0);
      const key = `pilot-seat-${gender}-${eat ? "eat" : "pose"}`;
      if (this.eatingMs > 0) this.eatingMs = Math.max(0, this.eatingMs - delta);
      const dressed = !!getChibi(this.playerKey) && this.textures.exists(key);
      if (t > 0.55 && dressed) {
        if (this.player.texture.key !== key)
          this.player
            .setTexture(key)
            .setOrigin(0.43, 0.972)
            .setFlipX(false)
            .setDisplaySize(
              (chibiPlayerHeight * this.textures.getFrame(key).realWidth) /
                this.textures.getFrame(key).realHeight,
              chibiPlayerHeight,
            );
      } else {
        // The classic avatar has no separate seated sprite in this review.
        this.player.setDisplaySize(
          this.player.width * (chibiPlayerHeight / this.player.height),
          chibiPlayerHeight - t * 16 * chibiPlayerSizeRatio,
        );
      }
      this.player
        .setPosition(from.x + (at.x - from.x) * t, from.y + (at.y - from.y) * t)
        .setDepth(chair.y + 0.28);
      this.reportPlayerHeight();
      this.playerShadow?.setVisible(false);
      this.game.canvas.dataset.pilotSeat = seat.id;
      this.game.canvas.dataset.pilotAction = eat ? "eat" : "sit";
      this.follow(at, 1, delta, quiet);
      const camera = this.cameras.main;
      // DOM overlays use CSS pixels, even when the canvas backing store is 3×.
      const density = this.renderDensity;
      hooks.pilotMealAnchor?.(
        camera.width / density,
        camera.height / density,
        (camera.width / 2 +
          (at.x - camera.scrollX - camera.width / 2) * camera.zoom) /
          density,
        (camera.height / 2 +
          (at.y - camera.scrollY - camera.height / 2) * camera.zoom) /
          density,
        this.displayZoom(),
      );
      return true;
    }

    private pilotJumpMs: number | undefined;
    private pilotTap?: { x: number; y: number; time: number; timer: number };

    private cancelPilotTap() {
      if (this.pilotTap) window.clearTimeout(this.pilotTap.timer);
      this.pilotTap = undefined;
    }

    pilotCommand(command: "in" | "out" | "run" | "jump") {
      if (!this.pilotEnabled || hooks.paused()) return;
      if (command === "jump") {
        if (this.sitting) return;
        this.pilotJumpMs ??= 0;
        return;
      }
      if (command === "run") this.pilotRun = !this.pilotRun;
      else {
        this.pilotZoom = stepRestaurantZoom(
          this.pilotZoom,
          command === "in" ? 1 : -1,
        );
        this.fit();
      }
      hooks.pilotControls?.({ zoom: this.pilotZoom, running: this.pilotRun });
    }

    private layeredFraming(cam: { width: number; height: number }) {
      if (this.world?.id === lifeBistro.world && cam.width < 600)
        return { zoom: Math.min(cam.width / 560, cam.height / 480), leadY: 29 };
      if (
        (hooks.lifeHomeMealPreview ||
          hooks.lifeHomeCleaningPreview ||
          hooks.lifeHomeWardrobePreview ||
          hooks.lifeHomeCarePreview ||
          hooks.lifeHomeLaundryPreview ||
          hooks.getLifeHomeDecorSlot ||
          hooks.lifeApartmentRenewalPreview ||
          hooks.getLifeHomeSofaRepaired) &&
        this.world?.id === lifeHome.world &&
        cam.width < 600
      )
        return { zoom: Math.min(cam.width / 610, cam.height / 485), leadY: 35 };
      if (
        (this.world?.id === lifeHome.world ||
          this.world?.id === lifeOffice.world ||
          this.world?.id === lifeFactory.world) &&
        cam.width >= 720
      )
        return { zoom: Math.min(1.36, cam.height / 475), leadY: 48 };
      if (!this.pilotEnabled) return;
      const base = restaurantDaylightFraming(cam);
      return { ...base, zoom: base.zoom * restaurantZoomSteps[this.pilotZoom] };
    }

    private follow(screen: Point, factor = 1, delta = 0, snap = true) {
      const cam = this.cameras.main;
      const mid = cam.midPoint;
      if (this.layered) {
        const logical = this.logicalCamera(cam);
        const view = layerCamera(
          this.world,
          logical,
          screen,
          this.layeredFraming(logical),
        );
        const next = followLayerCamera(mid, view, delta, snap);
        if (next.x !== mid.x || next.y !== mid.y) cam.centerOn(next.x, next.y);
        const state = this.game.canvas.dataset;
        const x = next.x.toFixed(1),
          y = next.y.toFixed(1),
          zoom = this.displayZoom().toFixed(3);
        if (state.cameraX !== x) state.cameraX = x;
        if (state.cameraY !== y) state.cameraY = y;
        if (state.cameraZoom !== zoom) state.cameraZoom = zoom;
      } else if (this.surface) {
        const view = surfaceCamera(
          cam.width,
          cam.height,
          this.surface,
          screen.x,
        );
        cam.centerOn(
          horizontalFollow(mid.x, view.x, factor, cam.width),
          view.y,
        );
      } else {
        cam.centerOn(
          mid.x + (screen.x - mid.x) * factor,
          mid.y + (screen.y - this.cameraLift() - mid.y) * factor,
        );
      }
    }

    private path: Point[] = [];
    private walkClock = new ForegroundWalkClock();
    private target: string | undefined;
    private runtime?: ReturnType<typeof createMarketPilot>;
    private marketEvent?: ReturnType<typeof createMarketRuleEvent>;
    private marketNpc?: ReturnType<typeof createMarketNpc>;
    private lastNpcActivity?: string;
    private npcGreetingMs?: number;
    private npcPackingReady = false;
    private collision!: World;
    private dynamicTargets: Entity[] = [];
    private dynamicViews = new Map<
      string,
      ReturnType<typeof renderRuntimeEntity>
    >();
    private dynamicHits: WorldHit[] = [];

    private refreshDynamic() {
      delete this.game.canvas.dataset.marketHelperLook;
      for (const view of this.dynamicViews.values()) view.destroy();
      for (const hit of this.dynamicHits) this.badgeAnchors.delete(hit.id);
      this.dynamicViews.clear();
      this.dynamicHits = [];
      const registry = this.runtime?.registry;
      this.collision = this.collisionForWorld();
      this.dynamicTargets = registry?.interactionTargets() ?? [];
      for (const item of registry?.visible() ?? []) {
        const p = this.project(item);
        const view = renderRuntimeEntity(
          this,
          item,
          p,
          this.surface ? surfaceScale(p.y, this.surface) : undefined,
          this.frameSet,
          hooks.get().settings.reducedMotion,
          this.layered && item.id === marketWalker.id,
          this.layered ? getMarketCastArt(item.id) : undefined,
          Boolean(this.marketLayout),
          this.actorContact,
        );
        if (this.layered && item.id === marketBagActors.helper.id)
          this.game.canvas.dataset.marketHelperLook = view.visualKey;
        this.dynamicViews.set(item.id, view);
        if (view.hit) {
          this.dynamicHits.push(view.hit);
          this.badgeAnchors.set(item.id, view.hit.badge);
        }
      }
      if (this.hoveredId?.startsWith("dyn:") && !this.entity(this.hoveredId)) {
        this.hoveredId = undefined;
        this.game.canvas.style.cursor = "";
      }
      this.refreshLabel();
      hooks.dynamicTargets?.(this.world.id, [...this.dynamicTargets]);
    }

    private packingPose(quiet: boolean) {
      return this.npcPackingReady && !quiet && !document.hidden
        ? marketPackingFrame(this.marketNpc?.workElapsed())
        : undefined;
    }

    private refreshMarketWalker(quiet = false, gesture?: number) {
      const walker = this.runtime?.registry.get(marketWalker.id);
      const view = this.dynamicViews.get(marketWalker.id);
      if (!walker || !view || !this.marketNpc) return;
      const screen = this.project(walker);
      const activity = this.marketNpc.activity();
      const reduced = quiet || hooks.get().settings.reducedMotion;
      view.update(
        walker,
        screen,
        this.surface ? surfaceScale(screen.y, this.surface) : undefined,
        activity === "walking" && !quiet,
        reduced,
        gesture,
        this.packingPose(reduced || hooks.paused()),
      );
      const target = this.dynamicTargets.find(
        (entity) => entity.id === walker.id,
      );
      if (target) {
        target.x = walker.x;
        target.y = walker.y;
      }
      const canvas = this.game.canvas;
      if (this.layered)
        canvas.dataset.marketAttendantPose = view.walkingFrame();
      canvas.dataset.marketAttendantActivity = activity;
      canvas.dataset.marketAttendantPosition =
        walker.x.toFixed(3) + "," + walker.y.toFixed(3);
      if (activity !== this.lastNpcActivity) {
        this.lastNpcActivity = activity;
        hooks.dynamicTargets?.(
          this.world.id,
          this.dynamicTargets.map((entity) => ({ ...entity })),
        );
      }
      if (this.hoveredId === walker.id || this.nearEntityId === walker.id)
        this.refreshLabel();
    }

    private entity(id: string) {
      const lifeTarget = this.rainCardRuntime?.target();
      return (
        this.world.entities.find((e) => e.id === id) ??
        this.dynamicTargets.find((e) => e.id === id) ??
        (lifeTarget?.id === id ? lifeTarget : undefined)
      );
    }

    private inputTargets(staticHits: WorldHit[]) {
      const lifeHit = this.rainCardVisual?.hit;
      if (lifeHit) return staticHits.concat(this.dynamicHits, lifeHit);
      return this.dynamicHits.length
        ? staticHits.concat(this.dynamicHits)
        : staticHits;
    }
    private elapsed = 0;
    private travelAt = 0;
    private controls?: Record<string, Phaser.Input.Keyboard.Key>;
    constructor() {
      super("trip");
    }
    preload() {
      const id = hooks.get().world;
      const search = window.location.search;
      if (usesGuestRoomCartoon(id, search)) loadGuestRoomCartoonArt(this);
      const {
        layered,
        polish,
        market,
        restaurant,
        convenience,
        hotel,
        airport,
        station,
      } = sceneLayout(id, search);
      const lifeArt = layered && hooks.isolatedWalk && hooks.lifeAppearance;
      if (lifeArt && !this.textures.exists(lifeArt.key))
        this.load.spritesheet(lifeArt.key, lifeArt.url, {
          frameWidth: lifeArt.frameWidth,
          frameHeight: lifeArt.frameHeight,
        });

      if (hotel && usesHotelCartoon(search)) loadHotelCartoonArt(this);
      const surface = layered ? undefined : worldSurface(id);
      const key = surfaceTexture(id);
      for (const existing of this.textures.getTextureKeys()) {
        if (existing.startsWith("walkable-scene:") && existing !== key)
          this.textures.remove(existing);
      }
      if (surface && !this.textures.exists(key))
        this.load.image(key, surface.url);
      if (usesAirportCartoon(id, search)) loadAirportCartoonArt(this);
      for (const k of art)
        if (!this.textures.exists(k)) this.load.svg(k, "/art/" + k + ".svg");
      if (market)
        for (const k of marketTextureNames())
          if (!this.textures.exists(k) && !art.includes(k))
            this.load.svg(k, "/art/" + k + ".svg");
      if (usesMarketCartoon(id, search)) {
        for (const asset of Object.values(marketCartoonProps))
          if (!this.textures.exists(asset.texture))
            this.load.image(asset.texture, asset.url);
      }
      if (polish) {
        if (!this.textures.exists(marketPackingAtlas.key))
          this.load.image(marketPackingAtlas.key, marketPackingAtlas.url);
        if (!this.textures.exists(marketDistantRoofs.key))
          this.load.image(marketDistantRoofs.key, marketDistantRoofs.url);
        for (const asset of new Set(Object.values(marketFloorRaster))) {
          if (this.textures.exists(asset.texture)) continue;
          if (asset.url.endsWith(".svg"))
            this.load.svg(asset.texture, asset.url);
          else this.load.image(asset.texture, asset.url);
        }
      }
      if (
        hooks.isLifeRestaurantCompanionDue &&
        !polish &&
        !this.textures.exists(marketFloorRaster.sun.texture)
      ) {
        this.load.image(
          marketFloorRaster.sun.texture,
          marketFloorRaster.sun.url,
        );
      }
      if (
        hooks.isLifeRestaurantCompanionDue &&
        !this.textures.exists(this.lifeDinnerSeatTexture)
      )
        this.load.image(
          this.lifeDinnerSeatTexture,
          "/art/chibi/life-dinner-sun-seated-v1.webp",
        );
      if (hooks.lifeBistroPreview && !this.textures.exists(lifeBistroHostArt))
        this.load.image(
          lifeBistroHostArt,
          "/art/chibi/life-bistro-host-v1.webp",
        );
      if (hooks.lifeCafePreview && !this.textures.exists(lifeCafeBaristaArt))
        this.load.image(
          lifeCafeBaristaArt,
          "/art/chibi/life-cafe-barista-v1.webp",
        );
      if (polish && sideWalkPilot(search))
        for (const atlas of [
          ...Object.values(chibiSideAtlases),
          ...Object.values(chibiFrontDiagonalAtlases),
          ...Object.values(chibiRearDiagonalAtlases),
        ])
          if (!this.textures.exists(atlas.key))
            this.load.image(atlas.key, atlas.url);
      if (usesLondonCafeCartoon(id, search)) loadLondonCafeCartoonArt(this);
      if (layered && !this.textures.exists(chibiWalkAtlas.key))
        this.load.image(chibiWalkAtlas.key, chibiWalkAtlas.url);
      if (market && !this.textures.exists(marketNpcWalkAtlas.key))
        this.load.image(marketNpcWalkAtlas.key, marketNpcWalkAtlas.url);
      if (
        restaurantPreview(search) &&
        (id === "hutong" || id === "restaurant") &&
        !this.textures.exists(restaurantDoor.key)
      )
        this.load.svg(restaurantDoor.key, restaurantDoor.url);
      if (market && !this.textures.exists(marketGreetingAtlas.key))
        this.load.image(marketGreetingAtlas.key, marketGreetingAtlas.url);
      if (market)
        for (const cast of marketCastAssets)
          if (!this.textures.exists(cast.key))
            this.load.image(cast.key, cast.url);
      if (layered && physicalSeatAvailable(id, search, hooks.isolatedWalk)) {
        for (const avatar of ["traveler-female", "traveler-male"]) {
          const key = physicalSeatTexture(avatar)!;
          if (!this.textures.exists(key))
            this.load.image(key, `/art/chibi/${key}.webp`);
        }
      }
      if (usesRestaurantPremiumPilot(id, search)) {
        loadRestaurantPilotArt(this);
        for (const kind of ["meal", "empty", "noodles", "noodles-empty"]) {
          const key = "pilot-seat-" + kind;
          if (!this.textures.exists(key))
            this.load.image(key, `/art/chibi/${key}.webp`);
        }

        for (const gender of ["male", "female"])
          for (const pose of ["pose", "eat"]) {
            const key = `pilot-seat-${gender}-${pose}`;
            if (!this.textures.exists(key))
              this.load.image(key, `/art/chibi/${key}.webp`);
          }
      }
      if (restaurant)
        for (const asset of restaurantPropAssets)
          if (!this.textures.exists(asset.key))
            this.load.svg(asset.key, asset.url);
      if (
        hotelPreview(search) &&
        id === "dongcheng" &&
        !this.textures.exists(hotelDoor.key)
      )
        this.load.svg(hotelDoor.key, hotelDoor.url);
      if (
        hotelPreview(search) &&
        id === "dongcheng" &&
        !this.textures.exists(hotelTower.key)
      )
        this.load.svg(hotelTower.key, hotelTower.url);
      if (
        (convenience || isConvenienceDoor(id, "to-shop", search)) &&
        !this.textures.exists(convenienceInsideDoor.key)
      )
        this.load.svg(convenienceInsideDoor.key, convenienceInsideDoor.url);
      if (hotel)
        for (const asset of hotelAssets)
          if (!this.textures.exists(asset.key))
            this.load.svg(asset.key, asset.url);
      // Layered arrivals and Dongzhimen build their fixtures locally.
      // Keep cast art for authored NPCs and retain all legacy atlas fallbacks.
      loadDioramaSprites(this, airport || station ? ["cast"] : undefined);
      for (const [key, asset] of Object.entries(chibiArt)) {
        if (!this.textures.exists(key)) this.load.image(key, asset.front);
        if (!this.textures.exists(key + "-back"))
          this.load.image(key + "-back", asset.back);
      }
    }
    private walkFrames() {
      if (!this.layered || !this.textures.exists(chibiWalkAtlas.key)) return;
      const texture = this.textures.get(chibiWalkAtlas.key);
      if (texture.has(chibiWalkFrames[0].name)) return;
      const image = texture.getSourceImage();
      if (
        image.width !== chibiWalkAtlas.width ||
        image.height !== chibiWalkAtlas.height
      )
        return;
      for (const frame of chibiWalkFrames)
        texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
    }
    private sideFrames() {
      if (!this.sidePilot) return;
      for (const [atlas, frames] of [
        ...Object.values(chibiSideAtlases).map(
          (atlas) => [atlas, chibiSideFrames] as const,
        ),
        ...Object.values(chibiFrontDiagonalAtlases).map(
          (atlas) => [atlas, chibiFrontDiagonalFrames] as const,
        ),
        ...Object.values(chibiRearDiagonalAtlases).map(
          (atlas) => [atlas, chibiRearDiagonalFrames] as const,
        ),
      ]) {
        if (!this.textures.exists(atlas.key)) continue;
        const texture = this.textures.get(atlas.key);
        if (texture.has(frames[0].name)) continue;
        const image = texture.getSourceImage();
        if (image.width !== atlas.width || image.height !== atlas.height)
          continue;
        for (const frame of frames)
          texture.add(
            frame.name,
            0,
            frame.x,
            frame.y,
            frame.width,
            frame.height,
          );
      }
    }
    private showLifePose(
      dx: number,
      dy: number,
      displacement: number,
      reducedMotion: boolean,
    ) {
      const art = this.activeLifeArt;
      if (!art) return false;
      const next = lifeWalkFrame(
        art,
        this.lifePose,
        { x: dx, y: dy },
        displacement,
        reducedMotion,
      );
      this.lifePose = next.state;
      if (
        this.player.texture.key !== art.key ||
        String(this.player.frame.name) !== String(next.frame)
      )
        this.player
          .setTexture(art.key, next.frame)
          .setOrigin(art.originX, art.originY)
          .setScale(art.displayHeight / this.player.frame.realHeight);
      this.player.setFlipX(next.state.flip);
      this.reportPlayerHeight();
      const data = this.game.canvas.dataset;
      if (data.playerPose !== next.pose) data.playerPose = next.pose;
      if (data.facing !== next.state.facing) data.facing = next.state.facing;
      return true;
    }
    private standingChibiHeight() {
      // The opt-in side-walk lab measures an 87px sprite against authored
      // sole markers. Keep its historical calibration, not the game default.
      return this.sidePilot ? 87 : chibiPlayerHeight;
    }
    private updateWalk(
      dx: number,
      dy: number,
      displacement: number,
      reduced: boolean,
    ) {
      if (this.showLifePose(dx, dy, displacement, reduced)) return;
      this.walkPose = advanceWalk(
        this.walkPose,
        { x: dx, y: dy },
        displacement,
        reduced,
        this.sidePilot,
      );
      const row = chibiWalkRow(this.playerKey, this.walkPose.back);
      const index = this.walkPose.frame;
      const side = this.sidePilot
        ? sideWalkFrame(this.playerKey, this.walkPose, { x: dx, y: dy })
        : undefined;
      const atlas = sideAtlasFor(this.playerKey);
      const sideTexture = side && atlas && this.textures.get(atlas.key);
      const usingSide = Boolean(side && sideTexture && sideTexture.has(side));
      const rear = this.sidePilot
        ? rearDiagonalFrame(this.playerKey, this.walkPose, { x: dx, y: dy })
        : undefined;
      const diagonal =
        rear ??
        (this.sidePilot
          ? frontDiagonalFrame(this.playerKey, this.walkPose, { x: dx, y: dy })
          : undefined);
      const diagonalAtlas = rear
        ? rearDiagonalAtlasFor(this.playerKey)
        : frontDiagonalAtlasFor(this.playerKey);
      const diagonalTexture =
        diagonal && diagonalAtlas && this.textures.get(diagonalAtlas.key);
      const usingDiagonal = Boolean(
        diagonal && diagonalTexture && diagonalTexture.has(diagonal),
      );
      const frame = usingSide
        ? side
        : usingDiagonal
          ? diagonal
          : row !== undefined && index !== undefined
            ? `${row}:${index}`
            : undefined;
      const texture =
        usingSide && sideTexture
          ? sideTexture
          : usingDiagonal && diagonalTexture
            ? diagonalTexture
            : this.textures.get(chibiWalkAtlas.key);
      this.playerBack = this.walkPose.back;
      if (frame && texture.has(frame)) {
        if (
          this.player.texture.key !== texture.key ||
          this.player.frame.name !== frame
        )
          this.player
            .setTexture(texture.key, frame)
            .setOrigin(
              0.5,
              usingDiagonal && diagonalAtlas
                ? diagonalAtlas.footOrigin
                : usingSide && atlas
                  ? atlas.footOrigin
                  : 0.982,
            )
            .setScale(
              this.standingChibiHeight() / this.player.frame.realHeight,
            );
      } else {
        const idle = this.playerKey + (this.playerBack ? "-back" : "");
        if (this.player.texture.key !== idle) this.applyPlayer();
      }
      this.player.setFlipX(this.walkPose.left);
      const state = this.game.canvas.dataset;
      if (this.sidePilot) {
        const mirrored = String(this.player.flipX);
        if (state.playerMirrored !== mirrored) state.playerMirrored = mirrored;
      }
      const sprite = frame && texture.has(frame) ? frame : "idle";
      if (state.playerPose !== sprite) state.playerPose = sprite;
      state.facing = usingSide
        ? this.walkPose.left
          ? "side-left"
          : "side-right"
        : usingDiagonal
          ? `${rear ? "rear" : "front"}-diagonal-${this.walkPose.left ? "left" : "right"}`
          : this.playerBack
            ? "back"
            : "front";
    }
    private playerHeight() {
      const frame = this.player.frame;
      if (this.surface) {
        this.player.setScale(
          ((getChibi(this.playerKey) ? perspectiveChibiPlayerHeight : 93) *
            surfaceScale(this.player.y, this.surface)) /
            frame.realHeight,
        );
      }
      this.reportPlayerHeight();
    }
    private reportPlayerHeight() {
      const data = this.game.canvas.dataset;
      const height = this.player.displayHeight.toFixed(1);
      if (data.playerDisplayHeight !== height)
        data.playerDisplayHeight = height;
    }
    private applyPlayer() {
      if (this.showLifePose(0, 0, 0, false)) return;
      const asset = getChibi(this.playerKey);
      const key = this.playerKey + (asset && this.playerBack ? "-back" : "");
      if (asset && this.textures.exists(key)) {
        this.player.setTexture(key).setOrigin(0.5, 0.97);
        this.player.setScale(
          this.standingChibiHeight() / this.player.frame.realHeight,
        );
      } else {
        applyClay(
          this.player,
          asset ? "player" : this.playerKey,
          this.frameSet,
        );
      }
      this.playerHeight();
      this.game.canvas.dataset.facing = this.playerBack ? "back" : "front";
    }
    create() {
      this.walkClock.reset();
      const resetWalkClock = () => this.walkClock.reset();
      document.addEventListener("visibilitychange", resetWalkClock);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        document.removeEventListener("visibilitychange", resetWalkClock);
        resetWalkClock();
      });
      if (this.publishedHours) hooks.lifePlaceHours?.(undefined);
      this.placeSigns.clear();
      if (this.stationDemo?.reported) hooks.lifeStationDeparture?.(undefined);
      this.stationDemo = undefined;
      delete this.game.canvas.dataset.lifeStationExitHit;
      delete this.game.canvas.dataset.lifeTransitPinBadge;
      delete this.game.canvas.dataset.lifeTransitHeBadge;
      this.publishedHours = undefined;
      delete this.game.canvas.dataset.lifeConvenienceDoorHit;
      delete this.game.canvas.dataset.lifeRestaurantDoorHit;
      delete this.game.canvas.dataset.lifeCafeDoorBadge;
      delete this.game.canvas.dataset.lifeBistroDoorBadge;
      delete this.game.canvas.dataset.lifeBistroExitBadge;
      delete this.game.canvas.dataset.lifeBistroHostBadge;
      delete this.game.canvas.dataset.lifeCafeExitBadge;
      delete this.game.canvas.dataset.lifeCafeBaristaBadge;
      delete this.game.canvas.dataset.lifeCafePickupBadge;
      delete this.game.canvas.dataset.lifeCafeTableBadge;
      delete this.game.canvas.dataset.lifeBistroTrayBadge;
      delete this.game.canvas.dataset.lifeBistroTableBadge;
      this.clearLifeBadmintonRally();
      this.badmintonPartner = undefined;
      delete this.game.canvas.dataset.lifeBadmintonPartnerBadge;
      this.officeFriendshipViews.clear();
      delete this.game.canvas.dataset.lifeOfficeReviewMaiBadge;
      delete this.game.canvas.dataset.lifeOfficeReviewDeskBadge;
      delete this.game.canvas.dataset.lifeOfficeFriendshipMaiBadge;
      delete this.game.canvas.dataset.lifeOfficeFriendshipCabinetBadge;
      this.sunBirthdayViews.clear();
      delete this.game.canvas.dataset.lifeSunBirthdaySunBadge;
      delete this.game.canvas.dataset.lifeSunBirthdayCardBadge;
      this.refreshmentFixtures.clear();
      this.cafeEveningGlow?.destroy();
      this.cafeEveningGlow = undefined;
      delete this.game.canvas.dataset.lifeCafeEvening;
      this.clearLifeRefreshmentDrink();
      delete this.game.canvas.dataset.lifeOfficeDoorHit;
      this.airportActors.clear();
      this.airportSpeech = undefined;
      this.airportTalkMs = 0;
      this.airportTalkFrozen = false;
      this.airportManualPause = false;
      this.airportLean = undefined;
      delete this.game.canvas.dataset.lifeOverheardGesture;
      delete this.game.canvas.dataset.lifeOverheardSpeaker;
      showOverheard();
      this.logisticsWork = undefined;
      this.marketMeeting = undefined;
      delete this.game.canvas.dataset.lifeMarketMeetingPosition;
      delete this.game.canvas.dataset.lifeMarketMeetingBadge;
      delete this.game.canvas.dataset.lifeLogisticsWorkPose;
      this.officeWork = undefined;
      delete this.game.canvas.dataset.lifeOfficeWorkPose;
      this.factoryNpc = undefined;
      this.clearHomeMeal();
      this.foodSunSprites = [];
      this.foodMarketReady = false;
      delete this.game.canvas.dataset.lifeFreshEggBadge;
      delete this.game.canvas.dataset.lifeFreshMeatBadge;
      this.rainActor = undefined;
      this.resetBeihaiWalker();
      delete this.game.canvas.dataset.lifeRainActorPosition;
      delete this.game.canvas.dataset.lifeRainActorBadge;
      delete this.game.canvas.dataset.lifeFactoryNpcPosition;
      delete this.game.canvas.dataset.lifeFactoryNpcBadge;
      delete this.game.canvas.dataset.lifeFactoryNpcPhase;
      delete this.game.canvas.dataset.lifeFactoryWorkPose;
      this.factoryCartons = [];
      this.carriedCarton = undefined;
      this.factoryCartonState = undefined;
      delete this.game.canvas.dataset.lifeFactoryCartons;
      this.worldText.clear();
      this.events.on(
        Phaser.Scenes.Events.ADDED_TO_SCENE,
        this.trackWorldText,
        this,
      );
      this.scalePractice = undefined;
      this.packedApples = undefined;
      delete this.game.canvas.dataset.marketAppleBag;
      delete this.game.canvas.dataset.practiceScale;
      this.practiceLampView = undefined;
      delete this.game.canvas.dataset.practiceLamp;
      hooks.practiceLamp?.(false);

      // eslint-disable-next-line @typescript-eslint/no-this-alias -- Phaser constructs the scene instance.
      scene = this;
      const map = (
        hooks.isolatedWalk
          ? lifeWorldById(
              hooks.experience === "beijing" ? "china" : "uk",
              hooks.get().world,
            )
          : worldById.get(hooks.get().world)
      )!;
      const exposeLifeHome =
        hooks.isolatedWalk && hooks.experience === "beijing";
      const texture = surfaceTexture(map.id);
      const cartoonGuest = usesGuestRoomCartoon(map.id, window.location.search);
      if (cartoonGuest) this.game.canvas.dataset.guestRoomArt = "cartoon";
      else delete this.game.canvas.dataset.guestRoomArt;
      const {
        restaurant,
        hotel,
        hotelRoom,
        apartment,
        lifeCafeRoom,
        lifeBistroRoom,
        office,
        factory,
        trainRoom,
        station,
        airport,
        londonCafe,
        londonTube,
        hutong,
        beihai,
        courtyard,
        convenience,
        palace,
        starterStation,
        dongcheng,
        layered,
        polish,
        market,
      } = sceneLayout(map.id, window.location.search);
      const cartoonMarket = usesMarketCartoon(map.id, window.location.search);
      const cartoonFixtures: string[] = [];
      delete this.game.canvas.dataset.marketCartoon;
      delete this.game.canvas.dataset.marketCartoonFixtures;
      const cartoonCafe = usesLondonCafeCartoon(map.id, window.location.search);
      if (cartoonCafe) this.game.canvas.dataset.londonCafeArt = "cartoon";
      else delete this.game.canvas.dataset.londonCafeArt;
      const exterior = convenienceExterior(
        restaurantExterior(map, window.location.search),
        window.location.search,
      );
      this.sidePilot = polish && sideWalkPilot(window.location.search);
      this.lightTrace =
        polish &&
        new URLSearchParams(window.location.search).get("lightTrace") === "1";
      delete this.game.canvas.dataset.marketContactShadow;
      delete this.game.canvas.dataset.playerShadowTrace;
      this.footTrace = this.sidePilot && traceSideFeet(window.location.search);
      this.plantFeet =
        this.sidePilot && sideFootLockPilot(window.location.search);
      this.carrySideSupport =
        this.plantFeet && carrySideSupportPilot(window.location.search);
      this.footLock = restFootLock;
      if (this.plantFeet)
        this.game.canvas.dataset.plantFeet =
          this.carrySideSupport && hooks.get().avatar === "traveler-female"
            ? "side-transfer"
            : "side";
      else delete this.game.canvas.dataset.plantFeet;
      delete this.game.canvas.dataset.sideFootTrace;
      if (this.sidePilot) this.game.canvas.dataset.walkLab = "side";
      else delete this.game.canvas.dataset.walkLab;
      this.layered = layered;
      this.syncDensity();
      this.pilotEnabled = hooks.isolatedWalk
        ? !!hooks.lifeRestaurantDiningPreview &&
          restaurant &&
          layered &&
          map.id === "restaurant"
        : usesRestaurantPremiumPilot(map.id, window.location.search);
      this.clearLifeDinnerCompanion();
      delete this.game.canvas.dataset.lifeRestaurantSeatBadge;
      delete this.game.canvas.dataset.lifeRestaurantSeat2Badge;
      this.pilotZoom = defaultRestaurantZoom;
      this.pilotRun = false;
      this.pilotJumpMs = undefined;
      this.sitting = undefined;
      this.requestedSeat = undefined;
      this.physicalSitting = undefined;
      delete this.game.canvas.dataset.physicalSeat;
      delete this.game.canvas.dataset.physicalSeatTexture;
      hooks.physicalSeat?.(undefined);
      this.eatingMs = 0;
      this.visitGreeting = false;
      this.gesture = undefined;
      this.gestureDrawing = undefined;
      this.gaoView = undefined;
      delete this.game.canvas.dataset.pilotGreeting;
      hooks.pilotGreeting?.(false);
      this.plate = undefined;
      delete this.game.canvas.dataset.pilotPlate;
      this.seatViews.clear();
      delete this.game.canvas.dataset.pilotSeat;
      hooks.pilotSeat?.(undefined);
      this.cancelPilotTap();
      if (this.pilotEnabled)
        hooks.pilotControls?.({ zoom: this.pilotZoom, running: false });
      delete this.game.canvas.dataset.cameraX;
      delete this.game.canvas.dataset.cameraY;
      delete this.game.canvas.dataset.cameraZoom;
      delete this.game.canvas.dataset.restaurantFinish;
      delete this.game.canvas.dataset.playerDepth;
      delete this.game.canvas.dataset.playerPose;
      delete this.game.canvas.dataset.playerMirrored;
      this.walkPose = idleWalk;
      this.lifePose = lifeWalkRest(false);
      delete this.game.canvas.dataset.lifeAppearance;
      this.activeLifeArt = undefined;
      const lifeArt = layered && hooks.isolatedWalk && hooks.lifeAppearance;
      if (lifeArt && this.textures.exists(lifeArt.key)) {
        const texture = this.textures.get(lifeArt.key);
        const image = texture.getSourceImage();
        if (
          image.width === lifeArt.frameWidth * lifeArt.framesPerRow &&
          image.height === lifeArt.frameHeight * lifeArt.rows &&
          Array.from(
            { length: lifeArt.framesPerRow * lifeArt.rows },
            (_, i) => i,
          ).every((index) => texture.has(String(index)))
        ) {
          this.activeLifeArt = lifeArt;
          this.game.canvas.dataset.lifeAppearance = lifeArt.id;
        }
      }
      this.walkFrames();
      this.sideFrames();
      this.npcGreetingMs = undefined;
      this.npcPackingReady = polish && ensureMarketPackingFrames(this);
      if (market) {
        ensureMarketNpcWalkFrames(this);
        ensureMarketGreetingFrames(this);
      }
      delete this.game.canvas.dataset.marketAttendantPose;
      delete this.game.canvas.dataset.frontStallDepth;
      delete this.game.canvas.dataset.marketProduceTexture;
      delete this.game.canvas.dataset.marketVendorTexture;
      delete this.game.canvas.dataset.marketPrompt;
      delete this.game.canvas.dataset.marketPromptId;
      this.surface =
        !this.layered && this.textures.exists(texture)
          ? worldSurface(map.id)
          : undefined;
      // Each surface covers a clear corridor in the artwork. The old hidden
      // scenery colliders would otherwise block visible floor.

      const interior = lifeBistroRoom
        ? lifeBistroInterior
        : lifeCafeRoom
          ? lifeCafeInterior
          : factory
            ? factoryLayout
            : office
              ? officeLayout
              : apartment
                ? (world: World) => {
                    const base = lifeApartmentLayout(
                      world,
                      hooks.lifeHomeCarePreview,
                      hooks.lifeHomeLaundryPreview,
                    );
                    const slot = hooks.getLifeHomeDecorSlot?.();
                    return (
                      (slot &&
                        previewHomePlant(
                          {
                            mode: "life",
                            destination: "china",
                            world: lifeHome.world,
                          },
                          base,
                          slot,
                        )?.world) ||
                      base
                    );
                  }
                : undefined;
      this.world = interior
        ? interior(map)
        : this.layered
          ? trainRoom
            ? stationTrainVestibule(map)
            : hotelRoom
              ? hotelGuestRoom(map)
              : starterStation
                ? tutorialStation(map)
                : palace
                  ? palaceCourtyard(map)
                  : dongcheng
                    ? dongchengStreet(map, exposeLifeHome)
                    : restaurant
                      ? this.restaurantLayout(map)
                      : hotel
                        ? hotelInterior(map)
                        : station
                          ? withStationTrainBoarding(stationPlatform(map))
                          : convenience
                            ? convenienceInterior(map)
                            : airport
                              ? airportArrivals(map)
                              : londonCafe
                                ? londonCafeInterior(map)
                                : londonTube
                                  ? londonTubePlatform(map)
                                  : hutong
                                    ? hutongLane(
                                        map,
                                        exposeLifeHome && hooks.lifeCafePreview,
                                        exposeLifeHome &&
                                          hooks.lifeBistroPreview,
                                      )
                                    : beihai
                                      ? hooks.lifeBadmintonPreview &&
                                        hooks.isolatedWalk &&
                                        hooks.experience === "beijing"
                                        ? beihaiBadmintonCourt(beihaiPark(map))
                                        : beihaiPark(map)
                                      : courtyard
                                        ? tutorialCourtyard(map)
                                        : polish
                                          ? designMarketFloor(
                                              map,
                                              window.location.search,
                                              hooks.lifeMixedFood ?? false,
                                            )
                                          : marketNavigation(map)
          : this.surface
            ? { ...exterior, entities: exterior.entities.filter(actionable) }
            : exterior;
      if (
        this.layered &&
        hooks.isolatedWalk &&
        hooks.experience === "beijing" &&
        hooks.lifeOfficeStoryReviewPreview &&
        this.world.id === lifeOffice.world &&
        this.world.navigation
      ) {
        this.world = {
          ...this.world,
          entities: this.world.entities.map((entity) =>
            entity.id === officeStoryReviewTargets.workstation
              ? { ...entity, label: "Bàn làm việc" }
              : entity,
          ),
          navigation: {
            ...this.world.navigation,
            approaches: {
              ...this.world.navigation.approaches,
              [officeStoryReviewTargets.workstation]: officeStoryDeskApproach,
            },
          },
        };
      }
      if (
        this.layered &&
        hooks.isolatedWalk &&
        hooks.experience === "beijing" &&
        hooks.lifeOfficeFriendshipPreview &&
        this.world.id === lifeOffice.world &&
        this.world.navigation
      ) {
        this.world = {
          ...this.world,
          entities: this.world.entities.map((entity) =>
            entity.id === lifeOfficeFriendshipFixture.id
              ? { ...entity, label: "Tủ hồ sơ" }
              : entity,
          ),
          navigation: {
            ...this.world.navigation,
            approaches: {
              ...this.world.navigation.approaches,
              [lifeOfficeFriendshipFixture.id]:
                lifeOfficeFriendshipFixture.approach,
            },
          },
        };
      }
      if (
        this.layered &&
        hooks.isolatedWalk &&
        hooks.experience === "beijing" &&
        hooks.lifeSunBirthdayPreview &&
        this.world.id === lifeSunBirthdayMarket.world
      )
        this.world = withLifeSunBirthdayMarket(this.world);
      if (
        layered &&
        physicalSeatAvailable(
          map.id,
          window.location.search,
          hooks.isolatedWalk,
        )
      ) {
        this.world = {
          ...this.world,
          entities: this.world.entities.map((entity) => {
            if (entity.label && entity.id !== "waiting-area") return entity;
            const seat = physicalSeatTarget(
              map.id,
              entity.id,
              window.location.search,
              hooks.isolatedWalk,
            );
            return seat
              ? { ...entity, kind: "object", label: seat.label }
              : entity;
          }),
        };
      }
      let storage: Storage | undefined;
      if (map.id === "market" && !hooks.isolatedWalk) {
        try {
          storage = window.localStorage;
        } catch {
          /* this session only */
        }
      }
      this.marketLayout = polish
        ? marketFloorPosition(this.world, storage)
        : undefined;
      if (this.marketLayout) this.game.canvas.dataset.marketLayout = "polish";
      else delete this.game.canvas.dataset.marketLayout;
      const sharedPosition = hooks.get().position;
      const savedPosition = hooks.isolatedWalk
        ? sharedPosition
        : (this.marketLayout?.load() ?? sharedPosition);
      this.runtime =
        hooks.experience === "beijing" && map.id === "market" && hooks.inventory
          ? createMarketPilot(
              this.world,
              hooks.inventory.loadMarket(),
              hooks.inventory.advanceMarket,
              savedPosition,
              polish ? marketFloorActors : undefined,
            )
          : undefined;
      this.lastNpcActivity = undefined;
      delete this.game.canvas.dataset.marketAttendantActivity;
      delete this.game.canvas.dataset.marketAttendantPosition;
      this.marketEvent = this.runtime
        ? createMarketRuleEvent(
            this.runtime.registry,
            storage,
            hooks.inventory?.grantMarketEventItem,
            polish
              ? marketFloorEventPoint
              : this.layered
                ? layeredMarketEventPoint
                : undefined,
          )
        : undefined;
      this.marketNpc = this.runtime
        ? createMarketNpc(
            this.world,
            this.runtime.registry,
            storage,
            Boolean(this.runtime.registry.get("dyn:market-tasting-card")),
            polish ? marketFloorActors : undefined,
          )
        : undefined;
      const checkpointNpc = () => this.marketNpc?.checkpoint();
      const visibilityNpc = () => {
        if (document.hidden) checkpointNpc();
      };
      if (this.marketNpc) {
        window.addEventListener("pagehide", checkpointNpc);
        document.addEventListener("visibilitychange", visibilityNpc);
      }
      const stopMarket =
        this.marketEvent &&
        hooks.observeInteractions?.(map.id, (entityId) => {
          const tastingCard = "dyn:market-tasting-card";
          const hadCard = this.runtime?.registry.get(tastingCard);
          if (this.marketEvent?.interaction(entityId, hooks.paused())) {
            if (!hadCard && this.runtime?.registry.get(tastingCard))
              this.marketNpc?.tastingOpened();
            this.refreshDynamic();
            this.refreshMarketWalker();
          }
        });
      if (ambientPreview) {
        factoryClock = hooks.lifeFactoryClock?.();
        factoryActivity = factoryWorkActivity();
        officeWorking = officeOnDuty();
        logisticsWorking =
          !!factoryClock &&
          readLifeSchedule("logistics", factoryClock).dayStatus === "active";
      }
      if (
        ambientPreview &&
        this.layered &&
        map.id === marketAppointment.world
      ) {
        const original = this.world.entities.find(
          ({ id }) => id === marketAppointment.npc,
        );
        if (original) {
          const home = { x: original.x, y: original.y };
          this.marketMeeting = {
            home,
            base: this.world,
            motion: startMarketMeetingMotion(home),
            settled: false,
          };
        }
      }
      if (ambientPreview && this.layered && map.id === streetRainActor.world) {
        const authored = this.world.entities.find(
          ({ id }) => id === streetRainActor.id,
        );
        if (authored) {
          const home = { x: authored.x, y: authored.y };
          this.rainActor = { home, motion: { point: home, elapsed: 0 } };
        }
      }
      if (
        ambientPreview &&
        this.layered &&
        map.id === beihaiWeekend.world &&
        this.world.entities.some(
          ({ id, kind }) => id === beihaiWeekend.npc && kind === "npc",
        )
      ) {
        this.beihaiWalker = {
          base: this.world,
          pose: initialBeihaiWalkPose(),
          following: false,
        };
      }
      let factoryVisualWorld: World | undefined;
      if (
        ambientPreview &&
        (factory ||
          (dongcheng &&
            this.world.entities.some((e) => e.id === lifeFactory.door)))
      ) {
        const base = this.world;
        const original = base.entities.find(
          (e) => e.id === lifeFactory.supervisor,
        );
        const home =
          factory && original
            ? { x: original.x, y: original.y }
            : factoryStreetRestPoint;
        const active =
          loadFactoryNpcRegion(factoryScope, factoryClock) === base.id;
        const preferred = factory && factoryLunch ? factoryLunchPoint : home;
        const fallback = factory ? home : factoryStreetArrivalPoint;
        const point = canStand(
          this.factoryWorld(base, preferred),
          savedPosition,
        )
          ? preferred
          : fallback;
        factoryVisualWorld = this.factoryWorld(base, point);
        this.factoryNpc = { base, home, point, active, elapsed: 0 };
        this.world = active ? factoryVisualWorld : this.factoryWorld(base);
      }
      this.point = this.layered
        ? recoverMarketPosition(this.world, savedPosition)
        : savedPosition;
      if (this.point !== savedPosition) this.saveMove();
      this.path = [];
      this.target = undefined;
      this.game.canvas.dataset.renderer = this.layered
        ? "layered"
        : this.surface
          ? "perspective"
          : "isometric";
      this.game.canvas.dataset.scene = map.id;
      if (ambientPreview) {
        const b = lifeAmbientBounds(this.world, (point) => this.project(point));
        this.lifeAmbient = this.add
          .rectangle(b.left, b.top, b.width, b.height)
          .setOrigin(0, 0)
          .setDepth(LIFE_AMBIENT_DEPTH);
        if (this.layered && map.id === "dongcheng")
          this.weatherGraphics = this.add
            .graphics()
            .setDepth(LIFE_AMBIENT_DEPTH + 1);
        this.refreshLifeAmbient();
      }
      if (ambientPreview && map.id === airportOverheard.world) {
        this.airportSpeech = this.add
          .text(0, 0, "", {
            fontFamily:
              'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif',
            fontSize: "15px",
            color: "#17334a",
            align: "center",
            backgroundColor: "#fffff4",
            wordWrap: { width: 205 },
            padding: { x: 10, y: 6 },
          })
          .setOrigin(0.5, 1)
          .setDepth(6100)
          .setVisible(false);
      } else if (airportConversation.stage !== "idle") {
        airportConversation = { stage: "closed" };
      }
      this.publishStationTicket();
      const premiumRestaurant = usesRestaurantPremiumPilot(
        map.id,
        window.location.search,
      );
      const cartoonAirport = usesAirportCartoon(map.id, window.location.search);
      if (cartoonAirport) this.game.canvas.dataset.airportArt = "cartoon";
      else delete this.game.canvas.dataset.airportArt;
      const diningFurniture = premiumRestaurant
        ? restaurantPremiumFurniture
        : restaurantFurniture;
      if (premiumRestaurant)
        this.game.canvas.dataset.visualPilot = "restaurant-b";
      else delete this.game.canvas.dataset.visualPilot;
      const cartoonHotel = hotel && usesHotelCartoon(window.location.search);
      if (cartoonHotel) this.game.canvas.dataset.hotelArt = "cartoon";
      else delete this.game.canvas.dataset.hotelArt;
      this.frameSet = sceneFrames(this);
      if (this.layered) {
        if (starterStation) paintTutorialStation(this, this.world);
        else if (palace) paintPalaceCourtyard(this, this.world);
        else if (dongcheng) paintDongchengStreet(this, this.world);
        else if (hotel) paintHotelInterior(this, this.world, cartoonHotel);
        else if (hotelRoom) paintHotelGuestRoom(this, this.world, cartoonGuest);
        else if (apartment) paintLifeApartment(this, this.world);
        else if (lifeCafeRoom) paintLifeCafe(this, this.world);
        else if (lifeBistroRoom) paintLifeBistro(this, this.world);
        else if (office) paintLifeOffice(this, this.world);
        else if (factory) paintLifeFactory(this, this.world);
        else if (station) {
          paintStationPlatform(this, this.world);
          if (this.entity(stationTrainIds.board))
            paintStationTrainThreshold(this);
        } else if (trainRoom) paintStationTrainVestibule(this, this.world);
        else if (convenience) paintConvenienceInterior(this, this.world);
        else if (airport)
          paintAirportArrivals(this, this.world, cartoonAirport);
        else if (londonCafe) paintLondonCafe(this, this.world, cartoonCafe);
        else if (londonTube) paintLondonTube(this, this.world);
        else if (hutong) paintHutongLane(this, this.world);
        else if (beihai) {
          paintBeihaiPark(this, this.world);
          if (
            this.world.entities.some(({ id }) => id === lifeBadmintonCourt.net)
          )
            paintBeihaiBadmintonCourt(this, this.world);
        } else if (courtyard) paintTutorialCourtyard(this, this.world);
        else if (restaurant)
          paintRestaurantInterior(this, this.world, premiumRestaurant);
        else paintLayeredMarket(this, this.world, polish, cartoonMarket);
        if (cartoonMarket) this.game.canvas.dataset.marketCartoon = "v1";
      } else if (this.surface) {
        this.add
          .image(0, 0, texture)
          .setOrigin(0)
          .setDisplaySize(this.surface.width, this.surface.height)
          .setDepth(-21);
      } else {
        this.floor = this.add.graphics().setDepth(-20);
        paintVista(this, this.world);
        if (!paintGround(this, this.world)) this.drawFloor();
        this.addScenery();
      }
      delete this.game.canvas.dataset.marketAisleLight;
      delete this.game.canvas.dataset.marketGroundContact;
      delete this.game.canvas.dataset.marketGroundSupports;
      const groundContacts: ContactPatch[] = [];
      const fallbackContacts: {
        x: number;
        y: number;
        width: number;
        height: number;
      }[] = [];
      this.actorContact =
        (lifeCafeRoom ||
          lifeBistroRoom ||
          restaurant ||
          hotel ||
          hotelRoom ||
          apartment ||
          office ||
          factory ||
          trainRoom ||
          station ||
          convenience ||
          airport ||
          londonCafe ||
          londonTube ||
          dongcheng ||
          palace ||
          starterStation ||
          usesMarketAisleLight(polish, window.location.search)) &&
        new URLSearchParams(window.location.search).get("marketActor") !==
          "previous";
      this.playerFeet = undefined;
      delete this.game.canvas.dataset.marketActorFeet;
      const grounds =
        usesMarketAisleLight(polish, window.location.search) &&
        new URLSearchParams(window.location.search).get("marketGround") !==
          "previous";
      if (
        usesMarketAisleLight(polish, window.location.search) &&
        paintMarketAisleLight(this, layerProject)
      )
        this.game.canvas.dataset.marketAisleLight = "baked";
      const hitTargets: WorldHit[] = [];
      this.badgeAnchors.clear();
      this.hoveredId = undefined;
      this.nearEntityId = undefined;
      this.lastQuestTarget = undefined;
      const seenInteractions = new Set(hooks.get().interactions);
      for (const entity of (factoryVisualWorld ?? this.world).entities) {
        if (
          (beihai &&
            (entity.id === "large-lake" ||
              entity.id === lifeBadmintonCourt.net)) ||
          (courtyard && entity.id === "pond")
        )
          continue;
        const p = this.project(
          station && entity.id === stationTrainIds.board
            ? stationTrainBoardArt
            : entity,
        );
        const bistroHost =
          lifeBistroRoom &&
          entity.id === lifeBistro.host &&
          this.textures.exists(lifeBistroHostArt);
        const cafeBarista =
          lifeCafeRoom &&
          entity.id === lifeCafe.barista &&
          this.textures.exists(lifeCafeBaristaArt);
        const look = bistroHost
          ? lifeBistroHostArt
          : cafeBarista
            ? lifeCafeBaristaArt
            : entity.look && this.textures.exists(entity.look)
              ? entity.look
              : entity.kind;
        const urban = modernTheme(this.world.theme);
        const cartoonProp = cartoonMarket
          ? marketCartoonProp(entity.id)
          : undefined;
        const hasCartoonProp =
          cartoonProp && this.textures.exists(cartoonProp.texture);
        if (hasCartoonProp) cartoonFixtures.push(entity.id);
        const previewProp = hasCartoonProp
          ? cartoonProp
          : this.layered && marketProp(entity.id, polish);
        const layeredProp =
          previewProp && !this.textures.exists(previewProp.texture)
            ? marketProp(entity.id, polish, false)
            : previewProp;
        const interiorDoor = hotel
          ? hotelInsideDoor
          : convenience
            ? convenienceInsideDoor
            : restaurantOpenDoor;
        const insideDoor =
          ((restaurant && entity.id === "leave-food") ||
            (hotel && entity.id === "leave-lobby") ||
            (convenience && entity.id === "back-shop")) &&
          this.textures.exists(interiorDoor.key);
        const door =
          isRestaurantDoor(map.id, entity.id, window.location.search) &&
          this.textures.exists(restaurantDoor.key);
        const outsideConvenience =
          !dongcheng &&
          !convenience &&
          isConvenienceDoor(map.id, entity.id, window.location.search) &&
          this.textures.exists(convenienceInsideDoor.key);
        const outsideHotel =
          !dongcheng &&
          isHotelDoor(map.id, entity.id, window.location.search) &&
          !hotel &&
          this.textures.exists(hotelDoor.key);
        const service = restaurant
          ? restaurantServiceAt(entity.id)
          : hotel
            ? hotelProp(entity.id)
            : undefined;
        const cityLook = insideDoor
          ? interiorDoor.key
          : outsideConvenience
            ? convenienceInsideDoor.key
            : outsideHotel
              ? hotelDoor.key
              : door
                ? restaurantDoor.key
                : service && this.textures.exists(service.key)
                  ? service.key
                  : layeredProp
                    ? layeredProp.texture
                    : this.world.id === "hutong" &&
                        look === "siheyuan" &&
                        this.frameSet.has("streetfront")
                      ? "streetfront"
                      : urban
                        ? (modernProps[look] ?? look)
                        : look;
        if (
          outsideHotel &&
          this.surface &&
          this.textures.exists(hotelTower.key)
        ) {
          const scale = surfaceScale(p.y, this.surface);
          const tower = this.add
            .image(p.x, p.y, hotelTower.key)
            .setOrigin(0.46, 0.96)
            .setDepth(p.y - 1);
          tower.setScale((hotelTower.height * scale) / tower.frame.realHeight);
        }
        const fixtureHeight = hotel
          ? hotelFixtureHeight(entity.id)
          : restaurant
            ? restaurantFixtureHeight(entity.id)
            : convenience
              ? convenienceFixtureHeight(entity.id)
              : 0;
        const builtGuest =
          hotelRoom || (hotel && entity.id === "to-guest-room");
        const builtTrain =
          trainRoom || (station && entity.id === stationTrainIds.board);
        const builtHome =
          apartment ||
          office ||
          factory ||
          (dongcheng && exposeLifeHome && entity.id === lifeHome.door);
        const homeFurniture = factory
          ? factoryFurniture
          : office
            ? officeFurniture
            : lifeApartmentFurniture;
        const repairPreview =
          apartment && entity.id === homeSofaRepair.target
            ? hooks.getLifeHomeSofaRepaired
            : undefined;
        const sofaRepaired = repairPreview?.();
        const fixtureId =
          sofaRepaired === undefined
            ? entity.id
            : lifeApartmentSofaAppearance(sofaRepaired);
        const builtFresh =
          map.id === "market" &&
          this.layered &&
          hooks.isolatedWalk &&
          hooks.lifeMarketFoodPreview &&
          Object.hasOwn(marketFreshFixtureLooks, entity.id);
        const built =
          hooks.lifeSunBirthdayPreview &&
          map.id === lifeSunBirthdayMarket.world &&
          entity.id === lifeSunBirthdayMarket.card
            ? paintLifeSunBirthdayCard(this, p)
            : builtFresh
              ? marketFreshFurniture.image(this, entity.id, p, 0)
              : lifeBistroRoom
                ? lifeBistroFurniture.image(this, entity.id, p, 0)
                : hutong && entity.id === lifeBistro.facadeId
                  ? lifeBistroExteriorFurniture.image(this, entity.id, p, 0)
                  : lifeCafeRoom
                    ? lifeCafeFurniture.image(this, entity.id, p, 0)
                    : hutong && entity.id === lifeCafe.facadeId
                      ? lifeCafeExteriorFurniture.image(this, entity.id, p, 0)
                      : builtHome
                        ? homeFurniture.image(this, fixtureId, p, 0)
                        : builtTrain
                          ? stationTrainFurniture.image(this, entity.id, p, 0)
                          : builtGuest
                            ? ((cartoonGuest
                                ? guestRoomCartoonImage(this, entity.id, p)
                                : undefined) ??
                              hotelGuestRoomFurniture.image(
                                this,
                                entity.id,
                                p,
                                0,
                              ))
                            : starterStation
                              ? tutorialStationFurniture.image(
                                  this,
                                  entity.id,
                                  p,
                                  0,
                                )
                              : palace
                                ? palaceFurniture.image(this, entity.id, p, 0)
                                : dongcheng
                                  ? dongchengFurniture.image(
                                      this,
                                      entity.id,
                                      p,
                                      0,
                                    )
                                  : hotel
                                    ? ((cartoonHotel
                                        ? hotelCartoonImage(this, entity.id, p)
                                        : undefined) ??
                                      hotelFurnitureImage(
                                        this,
                                        entity.id,
                                        p,
                                        fixtureHeight,
                                      ))
                                    : restaurant
                                      ? ((premiumRestaurant
                                          ? restaurantPilotProp(
                                              this,
                                              entity.id,
                                              p,
                                              fixtureHeight,
                                            )
                                          : undefined) ??
                                        diningFurniture.image(
                                          this,
                                          entity.id ===
                                            lifeRestaurantCompanionSeat.id
                                            ? lifeRestaurantCompanionSeat.artId
                                            : entity.id,
                                          p,
                                          fixtureHeight,
                                        ))
                                      : station
                                        ? stationFurniture.image(
                                            this,
                                            entity.id,
                                            p,
                                            0,
                                          )
                                        : convenience
                                          ? convenienceFurniture.image(
                                              this,
                                              entity.id,
                                              p,
                                              fixtureHeight,
                                            )
                                          : airport
                                            ? ((cartoonAirport
                                                ? airportCartoonImage(
                                                    this,
                                                    entity.id,
                                                    p,
                                                  )
                                                : undefined) ??
                                              airportFurniture.image(
                                                this,
                                                entity.id,
                                                p,
                                                0,
                                              ))
                                            : londonCafe
                                              ? ((cartoonCafe
                                                  ? londonCafeCartoonImage(
                                                      this,
                                                      entity.id,
                                                      p,
                                                    )
                                                  : undefined) ??
                                                londonCafeFurniture.image(
                                                  this,
                                                  entity.id,
                                                  p,
                                                  0,
                                                ))
                                              : londonTube
                                                ? londonTubeFurniture.image(
                                                    this,
                                                    entity.id,
                                                    p,
                                                    0,
                                                  )
                                                : hutong
                                                  ? hutongFurniture.image(
                                                      this,
                                                      entity.id,
                                                      p,
                                                      0,
                                                    )
                                                  : beihai
                                                    ? beihaiFurniture.image(
                                                        this,
                                                        entity.id,
                                                        p,
                                                        0,
                                                      )
                                                    : courtyard
                                                      ? courtyardFurniture.image(
                                                          this,
                                                          entity.id,
                                                          p,
                                                          0,
                                                        )
                                                      : undefined;
        const meetingActor =
          entity.id === marketAppointment.npc ? this.marketMeeting : undefined;
        const factoryNpc =
          entity.id === lifeFactory.supervisor ? this.factoryNpc : undefined;
        const beihaiWalker =
          entity.id === beihaiWeekend.npc ? this.beihaiWalker : undefined;
        const rainActor =
          entity.id === streetRainActor.id ? this.rainActor : undefined;
        const sprite =
          built ??
          this.add.image(p.x, p.y - fixtureHeight, cityLook).setDepth(p.y);
        if (
          hooks.lifeMarketFoodPreview &&
          map.id === "market" &&
          entity.id === "sun" &&
          entity.kind === "npc"
        )
          this.foodSunSprites.push(sprite);
        if (cafeBarista || bistroHost)
          sprite.setOrigin(0.5, 0.985).setScale(87 / sprite.frame.realHeight);
        else if (!built)
          applyClay(
            sprite,
            cityLook,
            this.frameSet,
            entity.kind === "building"
              ? 1.03
              : entity.kind === "npc"
                ? 0.91
                : 1,
          );
        if (hotel && fixtureHeight)
          sprite.setDepth(hotelFixtureDepth(entity.id, p.y));
        if (restaurant && fixtureHeight)
          sprite.setDepth(restaurantFixtureDepth(entity.id, p.y));
        if (convenience && fixtureHeight)
          sprite.setDepth(convenienceFixtureDepth(entity.id, p.y));
        const grounded =
          grounds && layeredProp && marketGroundProfile(entity.id, cityLook);
        if (layeredProp) {
          sprite
            .setOrigin(...(grounded ? grounded.pivot : layeredProp.origin))
            .setScale(layeredProp.height / sprite.frame.realHeight);
        }
        if (!built && service && cityLook === service.key)
          sprite
            .setOrigin(0.5, 0.97)
            .setScale(service.height / sprite.frame.realHeight);
        if (insideDoor)
          sprite
            .setOrigin(...interiorDoor.origin)
            .setScale(interiorDoor.height / sprite.frame.realHeight);
        else if (!built && door && !this.surface)
          sprite
            .setOrigin(0.5, 0.94)
            .setScale(restaurantDoor.height / sprite.frame.realHeight);
        if (outsideConvenience) sprite.setOrigin(0.5, 0.9);
        if (this.surface) {
          const height = outsideConvenience
            ? 109
            : outsideHotel
              ? hotelDoor.height
              : door
                ? restaurantDoor.height
                : entity.kind === "npc"
                  ? 84
                  : entity.kind === "object" && entity.look
                    ? 46
                    : 61;
          sprite.setScale(
            (height * surfaceScale(p.y, this.surface)) /
              sprite.frame.realHeight,
          );
        }
        if (
          !built &&
          (!polish || !layeredProp) &&
          entity.kind === "pond" &&
          (!entity.look || ["lake", "luggage"].includes(entity.look))
        ) {
          if (look !== "lake" || !this.frameSet.has("lake"))
            sprite.setOrigin(0.5, 0.5);
          sprite.setDepth(0);
        }
        if (meetingActor) {
          meetingActor.shadow = paintedShadow(
            this,
            p.x + 2,
            p.y + 1,
            25,
            7,
            -12,
            "market",
          );
          meetingActor.contact = attachMarketActorContact(this, sprite);
          meetingActor.contact.update();
        } else if (built && !fixtureHeight) {
          if (builtFresh) marketFreshFurniture.contact(this, entity.id, p);
          else if (builtHome) {
            if (entity.kind !== "portal")
              homeFurniture.contact(this, entity.id, p);
          } else if (builtTrain) {
            if (entity.kind === "building")
              stationTrainFurniture.contact(this, entity.id, p);
          } else if (builtGuest) {
            if (hotelGuestRoomGrounded(entity.id))
              hotelGuestRoomFurniture.contact(this, entity.id, p);
          } else if (starterStation)
            tutorialStationFurniture.contact(this, entity.id, p);
          else if (palace) palaceFurniture.contact(this, entity.id, p);
          else if (dongcheng) dongchengFurniture.contact(this, entity.id, p);
          else if (restaurant) diningFurniture.contact(this, entity.id, p);
          else if (lifeBistroRoom)
            lifeBistroFurniture.contact(this, entity.id, p);
          else if (hutong && entity.id === lifeBistro.facadeId)
            lifeBistroExteriorFurniture.contact(this, entity.id, p);
          else if (lifeCafeRoom) lifeCafeFurniture.contact(this, entity.id, p);
          else if (hutong && entity.id === lifeCafe.facadeId)
            lifeCafeExteriorFurniture.contact(this, entity.id, p);
          else if (station) stationFurniture.contact(this, entity.id, p);
          else if (convenience)
            convenienceFurniture.contact(this, entity.id, p);
          else if (airport) airportFurniture.contact(this, entity.id, p);
          else if (londonCafe && entity.kind !== "portal")
            londonCafeFurniture.contact(this, entity.id, p);
          else if (londonTube) londonTubeFurniture.contact(this, entity.id, p);
          else if (hutong && entity.kind !== "portal")
            hutongFurniture.contact(this, entity.id, p);
          else if (
            beihai &&
            entity.id !== "park-boat" &&
            entity.kind !== "portal"
          )
            beihaiFurniture.contact(this, entity.id, p);
          else if (courtyard && entity.kind !== "portal")
            courtyardFurniture.contact(this, entity.id, p);
          else if (!beihai && !courtyard)
            paintFurnitureContact(this, entity.id, p);
        } else if (
          fixtureHeight ||
          (hotel && entity.id === "floor-directory")
        ) {
          // A built-in lift or an object on a service counter has no floor shadow.
        } else if (polish || hotel) {
          const foot = this.world.navigation?.footprints[entity.id];
          const spread = foot
            ? this.project({ x: foot.right, y: foot.top }).x -
              this.project({ x: foot.left, y: foot.bottom }).x
            : undefined;
          const contact =
            entity.kind === "npc"
              ? this.actorContact && cityLook === "market-fruit-vendor-v1"
                ? { ...marketContactLight.npc, width: 23, height: 7 }
                : marketContactLight.npc
              : marketPropContact(sprite.displayWidth, spread);
          const original = {
            x: p.x + contact.dx,
            y: p.y + contact.dy,
            width: contact.width,
            height: contact.height,
          };
          if (grounded) {
            groundContacts.push(
              marketContactPatch(
                p,
                sprite.displayWidth,
                sprite.displayHeight,
                grounded,
              ),
            );
            fallbackContacts.push(original);
          } else
            paintedShadow(
              this,
              original.x,
              original.y,
              original.width,
              original.height,
              -12,
              "market",
            );
        } else {
          const shadow = paintedShadow(
            this,
            p.x + (this.surface ? 2 : 6),
            p.y + 1,
            this.surface
              ? Math.max(15, sprite.displayWidth * 0.9)
              : Math.max(32, sprite.displayWidth * 0.88),
            this.surface
              ? 8
              : entity.kind === "building"
                ? 39
                : entity.kind === "tree"
                  ? 29
                  : 19,
            -12,
          );
          if (factoryNpc) factoryNpc.shadow = shadow;
          if (rainActor) rainActor.shadow = shadow;
          if (beihaiWalker) beihaiWalker.shadow = shadow;
        }
        if (polish && entity.id === "sun") {
          this.game.canvas.dataset.marketVendorTexture = sprite.texture.key;
          if (
            !meetingActor &&
            this.actorContact &&
            sprite.texture.key === "market-fruit-vendor-v1"
          )
            attachMarketActorContact(this, sprite).update();
        }
        if (
          !built &&
          this.actorContact &&
          (restaurant ||
            hotel ||
            station ||
            convenience ||
            airport ||
            londonCafe ||
            dongcheng ||
            office ||
            factory ||
            palace ||
            starterStation ||
            beihaiWalker) &&
          entity.kind === "npc"
        ) {
          const contact = attachMarketActorContact(this, sprite);
          contact.update();
          if (factoryNpc) factoryNpc.contact = contact;
          if (rainActor) rainActor.contact = contact;
          if (beihaiWalker) beihaiWalker.contact = contact;
        }
        if (
          this.airportSpeech &&
          (entity.id === "liu" || entity.id === "zhang")
        )
          this.airportActors.set(entity.id, sprite);
        if (
          ambientPreview &&
          this.layered &&
          map.id === lifeStationDemo.world &&
          entity.id === lifeStationDemo.board
        ) {
          const approach = this.world.navigation?.approaches[entity.id];
          if (approach) {
            const sign = this.add
              .text(p.x, p.y - 67, "", {
                fontSize: "13px",
                fontFamily: "system-ui, sans-serif",
                fontStyle: "bold",
                color: "#113c55",
                backgroundColor: "#dcf6ff",
                padding: { x: 6, y: 4 },
              })
              .setOrigin(0.5, 1)
              .setDepth(3050);
            this.stationDemo = { sign, approach };
            this.refreshStationDemo();
          }
        }
        const hoursVenue =
          ambientPreview &&
          this.layered &&
          lifeHourVenues.find(
            (venue) =>
              venue.world === map.id &&
              venue.portal === entity.id &&
              venue.target === entity.target,
          );
        if (hoursVenue) {
          const approach = this.world.navigation?.approaches[entity.id];
          if (approach) {
            const sign = this.add
              .text(p.x - 41, p.y - 56, "", {
                fontSize: "13px",
                fontFamily:
                  'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif',
                fontStyle: "bold",
                color: "#234254",
                padding: { x: 6, y: 4 },
              })
              .setOrigin(0.5, 1)
              .setDepth(3050);
            this.placeSigns.set(hoursVenue.portal, {
              sign,
              approach,
              venue: hoursVenue,
            });
            this.refreshPlaceHours();
          }
        }
        if (ambientPreview && cartoonMarket && entity.id === "sun") {
          const parcel = createLogisticsParcel(this).container.setScale(0.7);
          const counter = this.project({ x: 7.76, y: 7.16 });
          this.logisticsWork = {
            sprite,
            parcel,
            rest: { x: counter.x, y: counter.y - 23 },
          };
        }
        if (ambientPreview && office && entity.id === lifeOffice.coworker) {
          const agenda = this.add.graphics().setVisible(false);
          agenda.fillStyle(0x18385a, 1).fillRoundedRect(-10, -8, 20, 16, 2);
          agenda.fillStyle(0xf1fbff, 1).fillRoundedRect(-9, -7, 18, 14, 1.5);
          agenda.fillStyle(0x3695bd, 1).fillRect(-8, -6, 16, 4);
          agenda
            .fillStyle(0x40627a, 1)
            .fillRect(-7, 0, 14, 1)
            .fillRect(-7, 4, 9, 1);
          this.officeWork = { sprite, agenda };
        }
        if (this.layered && entity.id === "produce1") {
          this.game.canvas.dataset.frontStallDepth = sprite.depth.toFixed(1);
          if (polish)
            this.game.canvas.dataset.marketProduceTexture = sprite.texture.key;
        }
        if (
          this.layered &&
          !actionable(entity) &&
          (entity.kind === "building" ||
            (office && !!officeFurniture.size(entity.id)) ||
            (factory && !!factoryFurniture.size(entity.id)) ||
            (polish && entity.id === "produce2") ||
            entity.kind === "tree" ||
            entity.kind === "fence")
        ) {
          const bounds = sprite.getBounds();
          hitTargets.push({
            id: entity.id,
            badge: p,
            body: {
              x: bounds.x,
              y: bounds.y,
              width: bounds.width,
              height: bounds.height,
            },
            depth: sprite.depth,
            blocksOnly: true,
            opaqueAt: (at) => spriteBodyOpaque(sprite, at),
          });
        }
        if (this.pilotEnabled && entity.id === restaurantGreetingNpc.id)
          this.gaoView = sprite;
        if (this.pilotEnabled && isPilotSeat(entity.id)) {
          this.seatViews.set(entity.id, sprite);
        }
        if (actionable(entity)) {
          const bob =
            entity.kind === "npc"
              ? 67
              : entity.kind === "portal"
                ? urban
                  ? 68
                  : 83
                : 61;
          const fixtureBadge = builtFresh
            ? {
                x: p.x,
                y:
                  p.y -
                  marketFreshFixtureLooks[entity.id as MarketFreshFixtureId]
                    .height *
                    0.58,
              }
            : premiumRestaurant
              ? restaurantPilotBadge(entity.id, p, fixtureHeight)
              : undefined;
          const badgeX = fixtureBadge?.x ?? p.x;
          const top =
            fixtureBadge?.y ??
            p.y -
              (insideDoor
                ? interiorDoor.height * 0.62
                : this.surface || this.layered
                  ? built
                    ? 29 + fixtureHeight
                    : sprite.displayHeight + 6
                  : bob);
          const npc = entity.kind === "npc";
          const portal = entity.kind === "portal";
          const seen = seenInteractions.has(this.world.id + "-" + entity.id);
          const badgeColor = npc
            ? 0xffcf78
            : portal
              ? 0x7cc4ff
              : seen
                ? 0x86efac
                : 0x5eead4;
          const badgeRadius = npc ? 9 : portal ? 7.5 : fixtureBadge ? 4.7 : 6;
          if (
            (!hotel &&
              !hotelRoom &&
              !apartment &&
              !office &&
              !factory &&
              !trainRoom &&
              !station &&
              !convenience &&
              !airport &&
              !londonCafe &&
              !londonTube &&
              !hutong &&
              !dongcheng &&
              !beihai &&
              !palace &&
              !courtyard &&
              !starterStation) ||
            npc ||
            portal
          ) {
            const marker = this.add
              .circle(
                badgeX,
                top,
                this.layered ? badgeRadius * 0.7 : badgeRadius,
                badgeColor,
              )
              .setStrokeStyle(2, 0xf8f5ee)
              .setDepth(3000);
            if (factoryNpc) factoryNpc.badge = marker;
            if (meetingActor) meetingActor.badge = marker;
            if (rainActor) rainActor.badge = marker;
            if (beihaiWalker) beihaiWalker.badge = marker;
          }
          if (npc) {
            const speech = this.add.graphics().setDepth(3001);
            if (factoryNpc) {
              factoryNpc.speech = speech;
              factoryNpc.speechAnchor = p;
            }
            if (meetingActor) {
              meetingActor.speech = speech;
              meetingActor.speechAnchor = p;
            }
            if (beihaiWalker) {
              beihaiWalker.speech = speech;
              beihaiWalker.speechAnchor = p;
            }
            if (rainActor) {
              rainActor.speech = speech;
              rainActor.speechAnchor = p;
            }
            speech.fillStyle(0x1c2a36, 1);
            speech.fillRoundedRect(p.x - 4.5, top - 3.5, 9, 6, 1.4);
            speech.fillTriangle(
              p.x - 2,
              top + 2,
              p.x - 3,
              top + 5,
              p.x + 1,
              top + 2,
            );
          } else if (portal) {
            const arrow = this.add.graphics().setDepth(3001);
            arrow.lineStyle(1.8, 0x132745, 1);
            arrow.beginPath();
            arrow.moveTo(p.x - 2, top - 3);
            arrow.lineTo(p.x + 2.2, top);
            arrow.lineTo(p.x - 2, top + 3);
            arrow.strokePath();
          }
          this.badgeAnchors.set(entity.id, { x: badgeX, y: top });
          const bounds = sprite.getBounds();
          const hit: WorldHit = {
            id: entity.id,
            ...(this.layered
              ? {
                  depth: sprite.depth,
                  opaqueAt: (at: Point) =>
                    hitsLifeOfficeDoor(entity.id, p, at) ||
                    hitsLifeFactoryDoor(entity.id, p, at) ||
                    spriteBodyOpaque(sprite, at),
                }
              : {}),
            badge: {
              x: badgeX,
              y:
                (hotel ||
                  hotelRoom ||
                  apartment ||
                  office ||
                  factory ||
                  trainRoom ||
                  station ||
                  convenience ||
                  airport ||
                  londonCafe ||
                  londonTube ||
                  hutong ||
                  dongcheng ||
                  beihai ||
                  palace ||
                  courtyard ||
                  starterStation) &&
                !npc &&
                !portal
                  ? built
                    ? p.y - fixtureHeight - 15
                    : bounds.y + bounds.height * 0.55
                  : top,
            },
            body: {
              x: bounds.x,
              y: bounds.y,
              width: bounds.width,
              height: bounds.height,
            },
          };
          hitTargets.push(hit);
          if (
            office &&
            hooks.lifeOfficeStoryReviewPreview &&
            (entity.id === officeStoryReviewTargets.coworker ||
              entity.id === officeStoryReviewTargets.workstation)
          ) {
            this.officeFriendshipViews.set(entity.id, sprite);
            const point = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === officeStoryReviewTargets.coworker)
              this.game.canvas.dataset.lifeOfficeReviewMaiBadge = point;
            else this.game.canvas.dataset.lifeOfficeReviewDeskBadge = point;
          }
          if (
            office &&
            hooks.lifeOfficeFriendshipPreview &&
            (entity.id === lifeOffice.coworker ||
              entity.id === lifeOfficeFriendshipFixture.id)
          ) {
            this.officeFriendshipViews.set(entity.id, sprite);
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === lifeOffice.coworker)
              this.game.canvas.dataset.lifeOfficeFriendshipMaiBadge = badge;
            else
              this.game.canvas.dataset.lifeOfficeFriendshipCabinetBadge = badge;
          }
          if (
            map.id === lifeSunBirthdayMarket.world &&
            ((hooks.lifeWeeklyPayPreview &&
              entity.id === lifeSunBirthdayMarket.npc) ||
              (hooks.lifeSunBirthdayPreview &&
                (entity.id === lifeSunBirthdayMarket.npc ||
                  entity.id === lifeSunBirthdayMarket.card)))
          ) {
            this.sunBirthdayViews.set(entity.id, sprite);
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (hooks.lifeSunBirthdayPreview) {
              if (entity.id === lifeSunBirthdayMarket.npc)
                this.game.canvas.dataset.lifeSunBirthdaySunBadge = badge;
              else this.game.canvas.dataset.lifeSunBirthdayCardBadge = badge;
            }
          }
          if (beihai && entity.id === lifeBadmintonCourt.npc) {
            this.badmintonPartner = sprite;
            this.game.canvas.dataset.lifeBadmintonPartnerBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (hooks.lifeBistroPreview) {
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === lifeBistro.door)
              this.game.canvas.dataset.lifeBistroDoorBadge = badge;
            if (entity.id === lifeBistro.exit)
              this.game.canvas.dataset.lifeBistroExitBadge = badge;
            if (
              entity.id === lifeBistro.host ||
              entity.id === lifeBistro.tray ||
              entity.id === lifeBistro.table
            ) {
              this.refreshmentFixtures.set(entity.id, { entity, sprite });
              if (entity.id === lifeBistro.host)
                this.game.canvas.dataset.lifeBistroHostBadge = badge;
              if (entity.id === lifeBistro.tray)
                this.game.canvas.dataset.lifeBistroTrayBadge = badge;
              if (entity.id === lifeBistro.table)
                this.game.canvas.dataset.lifeBistroTableBadge = badge;
            }
          }
          if (hooks.lifeCafePreview) {
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === lifeCafe.door)
              this.game.canvas.dataset.lifeCafeDoorBadge = badge;
            if (entity.id === lifeCafe.exit)
              this.game.canvas.dataset.lifeCafeExitBadge = badge;
            if (
              entity.id === lifeCafe.barista ||
              entity.id === lifeCafe.pickup ||
              entity.id === lifeCafe.table
            ) {
              this.refreshmentFixtures.set(entity.id, { entity, sprite });
              if (entity.id === lifeCafe.barista)
                this.game.canvas.dataset.lifeCafeBaristaBadge = badge;
              if (entity.id === lifeCafe.pickup)
                this.game.canvas.dataset.lifeCafePickupBadge = badge;
              if (entity.id === lifeCafe.table)
                this.game.canvas.dataset.lifeCafeTableBadge = badge;
            }
          }
          if (
            hooks.lifeRestaurantDiningPreview &&
            this.pilotEnabled &&
            isPilotSeat(entity.id)
          ) {
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === "restaurant-seat-1")
              this.game.canvas.dataset.lifeRestaurantSeatBadge = badge;
            else this.game.canvas.dataset.lifeRestaurantSeat2Badge = badge;
          }
          if (
            hooks.lifeHomeMealPreview &&
            entity.kind === "portal" &&
            (entity.id === "back-hutong" ||
              entity.id === "return-street" ||
              entity.id === lifeHome.door)
          ) {
            this.game.canvas.dataset.lifeHomeRoutePortal = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            (hooks.getLifeHomeDecorSlot || hooks.lifeApartmentRenewalPreview) &&
            map.id === lifeHome.world &&
            entity.id === lifeHome.leaseDesk
          ) {
            this.homeMealObjects.push({ entity, sprite });
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (hooks.getLifeHomeDecorSlot)
              this.game.canvas.dataset.lifeHomeDecorDeskBadge = badge;
            if (hooks.lifeApartmentRenewalPreview)
              this.game.canvas.dataset.lifeApartmentRenewalDeskBadge = badge;
          }
          if (
            hooks.getLifeHomeDecorSlot &&
            map.id === lifeHome.world &&
            entity.id === lifeHomePlant.id
          )
            this.game.canvas.dataset.lifeHomePlantPosition = `${entity.x},${entity.y}`;
          if (
            hooks.lifeHomeLaundryPreview &&
            map.id === lifeHome.world &&
            entity.id === lifeHome.laundry
          ) {
            this.homeMealObjects.push({ entity, sprite });
            this.game.canvas.dataset.lifeHomeLaundryBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            hooks.lifeHomeCarePreview &&
            map.id === lifeHome.world &&
            entity.id === lifeHome.careDoor
          ) {
            this.homeMealObjects.push({ entity, sprite });
            this.game.canvas.dataset.lifeHomeCareDoorBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            hooks.lifeHomeWardrobePreview &&
            map.id === lifeHome.world &&
            entity.id === lifeHome.wardrobe
          ) {
            this.homeMealObjects.push({ entity, sprite });
            this.game.canvas.dataset.lifeHomeWardrobeBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            map.id === lifeHome.world &&
            ((hooks.lifeHomeMealPreview && entity.id === lifeHome.kitchen) ||
              ((hooks.lifeHomeMealPreview || hooks.lifeHomeCleaningPreview) &&
                entity.id === lifeHome.table))
          ) {
            this.homeMealObjects.push({ entity, sprite });
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === lifeHome.kitchen)
              this.game.canvas.dataset.lifeHomeKitchenBadge = badge;
            else this.game.canvas.dataset.lifeHomeTableBadge = badge;
          }
          if (sofaRepaired !== undefined) {
            this.homeMealObjects.push({ entity, sprite });
            this.game.canvas.dataset.lifeHomeSofaBadge = `${hit.badge.x},${hit.badge.y}`;
            this.game.canvas.dataset.lifeHomeSofaState = sofaRepaired
              ? "repaired"
              : "needs-repair";
          }
          if (builtFresh) {
            const d = this.game.canvas.dataset;
            const badge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === "market-egg-tray") d.lifeFreshEggBadge = badge;
            if (entity.id === "market-meat-case") d.lifeFreshMeatBadge = badge;
          }
          if (beihaiWalker) {
            beihaiWalker.sprite = sprite;
            beihaiWalker.hit = hit;
            this.recordBeihaiWalker();
          }
          if (
            ambientPreview &&
            map.id === beihaiWeekend.world &&
            entity.id === beihaiWeekend.lookout
          )
            this.game.canvas.dataset.lifeBeihaiLookoutBadge = `${hit.badge.x},${hit.badge.y}`;
          if (ambientPreview && map.id === "market") {
            if (entity.id === "sun")
              this.game.canvas.dataset.lifeMarketUrgentSunBadge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === "packing-station")
              this.game.canvas.dataset.lifeMarketUrgentPackingBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (rainActor) {
            rainActor.sprite = sprite;
            rainActor.hit = hit;
            this.markRainActor();
            const umbrella = this.add
              .graphics()
              .setPosition(p.x, p.y)
              .setDepth(sprite.depth + 0.15)
              .setVisible(false);
            const crown = -sprite.displayHeight - 3;
            umbrella
              .lineStyle(2, 0x45616c, 1)
              .lineBetween(5, crown + 5, 17, -sprite.displayHeight * 0.45);
            umbrella.fillStyle(0x285360, 1).fillEllipse(3, crown + 1.5, 52, 17);
            umbrella.fillStyle(0x558c97, 1).fillEllipse(3, crown - 1, 49, 14);
            umbrella
              .lineStyle(1, 0xb3d7d4, 0.9)
              .lineBetween(-5, crown - 6, -20, crown);
            umbrella.fillStyle(0xb7d0c7, 1).fillCircle(2, crown - 8, 1.7);
            rainActor.umbrella = umbrella;
          }
          if (meetingActor) {
            meetingActor.sprite = sprite;
            meetingActor.hit = hit;
            this.recordMarketMeetingPosition();
          }
          if (
            ambientPreview &&
            map.id === lifeStationDemo.world &&
            entity.id === "east-street"
          )
            this.game.canvas.dataset.lifeStationExitHit = `${hit.badge.x},${hit.badge.y}`;
          if (ambientPreview && map.id === lifeStationDemo.world) {
            if (entity.id === lifeStationDemo.board)
              this.game.canvas.dataset.lifeTransitPinBadge = `${hit.badge.x},${hit.badge.y}`;
            if (entity.id === "he")
              this.game.canvas.dataset.lifeTransitHeBadge = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            ambientPreview &&
            ((dongcheng && entity.id === lifeConvenienceHours.portal) ||
              (convenience && entity.id === "back-shop"))
          ) {
            this.game.canvas.dataset.lifeConvenienceDoorHit = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            ambientPreview &&
            ((hutong && entity.id === lifeRestaurantHours.portal) ||
              (restaurant && entity.id === "leave-food"))
          ) {
            this.game.canvas.dataset.lifeRestaurantDoorHit = `${hit.badge.x},${hit.badge.y}`;
          }
          if (
            ambientPreview &&
            ((dongcheng && entity.id === lifeOfficeHours.portal) ||
              (office && entity.id === lifeOffice.exit))
          ) {
            this.game.canvas.dataset.lifeOfficeDoorHit = `${hit.badge.x},${hit.badge.y}`;
          }
          if (factoryNpc) {
            factoryNpc.sprite = sprite;
            factoryNpc.hit = hit;
            if (factory) {
              // Reusable paper label: this prop has no hitbox or career state.
              const label = this.add.graphics().setVisible(false);
              label.fillStyle(0x293b48, 1).fillRoundedRect(-9, -7, 18, 14, 2);
              label.fillStyle(0xfff2ce, 1).fillRoundedRect(-8, -6, 16, 12, 1.5);
              label.fillStyle(0x17847e, 1).fillRect(-6, -4, 4, 3);
              label
                .fillStyle(0x385268, 1)
                .fillRect(-6, 0, 12, 1)
                .fillRect(-6, 3, 9, 1);
              factoryNpc.workLabel = label;
            }
            this.game.canvas.dataset.lifeFactoryNpcBadge = `${hit.badge.x.toFixed(3)},${hit.badge.y.toFixed(3)}`;
          }
        }
      }
      if (this.factoryNpc) {
        this.showFactoryNpc(this.factoryNpc.active);
        this.updateFactoryDuty();
      }
      if (cartoonFixtures.length)
        this.game.canvas.dataset.marketCartoonFixtures =
          cartoonFixtures.join(",");
      if (groundContacts.length) {
        if (paintMarketGroundContacts(this, groundContacts)) {
          this.game.canvas.dataset.marketGroundContact = "sprite-feet";
          this.game.canvas.dataset.marketGroundSupports = String(
            groundContacts.reduce(
              (count, patch) => count + patch.points.length,
              0,
            ),
          );
        } else {
          for (const c of fallbackContacts)
            paintedShadow(this, c.x, c.y, c.width, c.height, -12, "market");
        }
      }
      const p = this.project(this.point);
      this.marker = this.add.graphics().setDepth(1);
      this.questHalo = this.add.graphics().setDepth(3002);
      this.labelBox = this.add.graphics().setDepth(3020).setVisible(false);
      this.labelText = this.add
        .text(0, 0, "", {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "11px",
          resolution: this.renderDensity,
          fontStyle: "bold",
          color: "#f8f5ee",
        })
        .setOrigin(0.5, 0.5)
        .setDepth(3021)
        .setVisible(false);
      this.player = this.add
        .image(p.x, p.y, hooks.get().avatar)
        .setOrigin(0.5, 0.91)
        .setDepth(p.y);
      this.syncFactoryCartons();
      delete this.game.canvas.dataset.lifeLogisticsParcel;
      this.logisticsParcel =
        map.id === "market" && hooks.lifeLogisticsParcel
          ? createLogisticsParcel(this)
          : undefined;
      const fallbackActor = () => {
        this.actorModel = attachMapActor(
          this,
          this.player,
          () => hooks.get(),
          hooks.actorStyle,
        );
        this.actorModel?.rest(this.playerBack);
      };
      this.playerKey = hooks.get().avatar;
      this.playerBack = !!this.surface;
      this.applyPlayer();
      if (this.actorContact && getChibi(this.playerKey)) {
        this.playerFeet = attachMarketActorContact(this, this.player);
        this.game.canvas.dataset.marketActorFeet = String(
          this.playerFeet.update(),
        );
      }
      const ground = polish
        ? marketContactLight.player
        : { dx: 4, dy: 0, width: 38, height: this.surface ? 10 : 19 };
      this.playerShadow = paintedShadow(
        this,
        p.x + ground.dx,
        p.y + ground.dy,
        this.actorContact ? ground.width * 0.7 : ground.width,
        this.actorContact ? ground.height * 0.62 : ground.height,
        -9,
        polish ? "market" : "legacy",
      );
      if (this.actorContact)
        this.playerShadow?.setAlpha(premiumRestaurant ? 0.65 : 0.47);
      if (polish && this.playerShadow)
        this.game.canvas.dataset.marketContactShadow =
          this.playerShadow.texture.key;
      this.refreshDynamic();
      this.refreshMarketWalker();
      const cam = this.cameras.main;
      cam.setBackgroundColor(
        premiumRestaurant
          ? "#d4dbd5"
          : (themes[this.world.theme || ""]?.[0] ?? "#aac6a6"),
      );
      this.fit();
      this.follow(p);
      this.scale.on("resize", this.fit, this);
      // The host can change after Phaser's window resize callback (mobile
      // rotation, breakpoint or fullscreen layout). Read the final host size.
      const resize =
        (this.layered || customScale) && typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              if (customScale) {
                this.syncDensity();
                return;
              }
              const width = parent.clientWidth,
                height = parent.clientHeight;
              const canvas = this.game.canvas;
              if (
                width > 0 &&
                height > 0 &&
                (Math.abs(canvas.width - width) > 1 ||
                  Math.abs(canvas.height - height) > 1)
              )
                this.scale.setParentSize(width, height);
            })
          : undefined;
      resize?.observe(parent);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.clearLifeBadmintonRally();
        this.cancelPilotTap();
        if (this.publishedHours) hooks.lifePlaceHours?.(undefined);
        this.placeSigns.clear();
        if (this.stationDemo?.reported) hooks.lifeStationDeparture?.(undefined);
        this.stationDemo = undefined;
        delete this.game.canvas.dataset.lifeStationExitHit;
        delete this.game.canvas.dataset.lifeTransitPinBadge;
        delete this.game.canvas.dataset.lifeTransitHeBadge;
        this.publishedHours = undefined;
        delete this.game.canvas.dataset.lifeConvenienceDoorHit;
        delete this.game.canvas.dataset.lifeRestaurantDoorHit;
        delete this.game.canvas.dataset.lifeOfficeDoorHit;
        this.airportActors.clear();
        this.airportSpeech = undefined;
        this.airportTalkMs = 0;
        this.airportTalkFrozen = false;
        delete this.game.canvas.dataset.lifeOverheardSpeaker;
        showOverheard();
        this.logisticsWork = undefined;
        this.marketMeeting = undefined;
        delete this.game.canvas.dataset.lifeMarketMeetingPosition;
        delete this.game.canvas.dataset.lifeMarketMeetingBadge;
        delete this.game.canvas.dataset.lifeLogisticsWorkPose;
        this.officeWork = undefined;
        delete this.game.canvas.dataset.lifeOfficeWorkPose;
        this.factoryNpc = undefined;
        this.clearHomeMeal();
        this.foodSunSprites = [];
        this.foodMarketReady = false;
        delete this.game.canvas.dataset.lifeFreshEggBadge;
        delete this.game.canvas.dataset.lifeFreshMeatBadge;
        this.rainActor = undefined;
        this.resetBeihaiWalker();
        this.marketUrgentParcel = undefined;
        this.marketUrgentMode = undefined;
        delete this.game.canvas.dataset.lifeMarketUrgentTag;
        delete this.game.canvas.dataset.lifeMarketUrgentSunBadge;
        delete this.game.canvas.dataset.lifeMarketUrgentPackingBadge;
        this.setRainCardVisible(false);
        this.rainCardRuntime = undefined;
        this.checkRainCardReadiness();
        delete this.game.canvas.dataset.lifeRainActorPosition;
        delete this.game.canvas.dataset.lifeRainActorBadge;
        delete this.game.canvas.dataset.lifeFactoryNpcPosition;
        delete this.game.canvas.dataset.lifeFactoryNpcBadge;
        delete this.game.canvas.dataset.lifeFactoryNpcPhase;
        delete this.game.canvas.dataset.lifeFactoryWorkPose;
        this.clearRain();
        this.weatherGraphics = undefined;
        delete this.game.canvas.dataset.lifeWeather;
        this.lifeAmbient = undefined;
        delete this.game.canvas.dataset.lifeLight;
        resize?.disconnect();
        this.scale.off("resize", this.fit, this);
        this.events.off(
          Phaser.Scenes.Events.ADDED_TO_SCENE,
          this.trackWorldText,
          this,
        );
        this.worldText.clear();
        for (const view of this.dynamicViews.values()) view.destroy();
        this.dynamicViews.clear();
        this.dynamicHits = [];
        this.dynamicTargets = [];
        stopMarket?.();
        checkpointNpc();
        window.removeEventListener("pagehide", checkpointNpc);
        document.removeEventListener("visibilitychange", visibilityNpc);
        this.runtime = undefined;
        this.marketEvent = undefined;
        this.marketNpc = undefined;
        this.game.canvas.style.cursor = "";
        hooks.nearby?.(undefined);
      });
      this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
        if (this.stage3d || hooks.paused() || pointer.wasTouch) return;
        const screen = cam.getWorldPoint(pointer.x, pointer.y);
        const hovered = worldHit(
          screen,
          this.inputTargets(hitTargets),
          this.displayZoom(),
          false,
          this.layered,
        );
        if (hovered !== this.hoveredId) {
          this.hoveredId = hovered;
          this.game.canvas.style.cursor = hovered ? "pointer" : "";
          this.refreshLabel();
        }
      });
      const go = (screen: Point, worldPoint?: Point) => {
        if (hooks.paused() || this.sitting) return;
        if (hooks.isolatedWalk) this.standFromSeat();
        if (this.physicalSitting) return;
        const goal = worldPoint ?? this.ground(screen);
        this.cancelNavigation();
        if (!goal || (this.layered && !canStand(this.collision, goal))) {
          if (this.layered) hooks.blocked();
          return;
        }
        this.path =
          this.sidePilot &&
          clearSidePilotSegment(this.collision, this.point, goal)
            ? [goal]
            : route(this.collision, this.point, goal);
        for (const step of this.path.slice(0, -1)) {
          const wp = this.project(step);
          this.marker.fillStyle(0xf8f5ee, 0.52).fillCircle(wp.x, wp.y, 2.5);
        }
        const end = this.path.at(-1);
        if (end) {
          const t = this.project(end);
          this.marker
            .lineStyle(2, 0xf6c453, 0.9)
            .strokeEllipse(t.x, t.y, 26, 13);
          this.marker
            .lineStyle(1.5, 0xfff8e8, 0.6)
            .strokeEllipse(t.x, t.y, 34, 17);
        }
      };
      const interactAt = (
        pointer: Phaser.Input.Pointer,
        tapGround: boolean,
      ) => {
        if (this.stage3d || hooks.paused()) return;
        // A Life HUD can change height during a scene transition. Phaser's
        // cached bounds can still reference the previous scroll position on
        // the first click or tap. Resolve the native event against today's box.
        const event =
          ambientPreview || this.badmintonReady() ? pointer.event : undefined;
        const client =
          event && "changedTouches" in event
            ? Array.from(event.changedTouches).find(
                ({ identifier }) => identifier === pointer.identifier,
              )
            : event && "clientX" in event
              ? event
              : undefined;
        const rect = client
          ? this.game.canvas.getBoundingClientRect()
          : undefined;
        const screen =
          client && rect && rect.width > 0 && rect.height > 0
            ? cam.getWorldPoint(
                ((client.clientX - rect.left) / rect.width) * cam.width,
                ((client.clientY - rect.top) / rect.height) * cam.height,
              )
            : cam.getWorldPoint(pointer.x, pointer.y);
        const mark = this.badmintonMark;
        if (mark && distance(this.project(mark), screen) < 13) {
          this.cancelPilotTap();
          go(this.project(mark));
          return;
        }
        const target = worldHit(
          screen,
          this.inputTargets(hitTargets),
          this.displayZoom(),
          pointer.wasTouch,
          this.layered,
        );
        if (target) {
          this.cancelPilotTap();
          this.interact(target);
        } else if (!tapGround) go(screen);
        else {
          const current = {
            x: pointer.x,
            y: pointer.y,
            time: performance.now(),
          };
          if (this.pilotTap && isRestaurantDoubleTap(this.pilotTap, current)) {
            this.cancelPilotTap();
            this.pilotZoom =
              this.pilotZoom > defaultRestaurantZoom
                ? defaultRestaurantZoom
                : defaultRestaurantZoom + 1;
            this.fit();
            hooks.pilotControls?.({
              zoom: this.pilotZoom,
              running: this.pilotRun,
            });
            return;
          }
          if (this.pilotTap) {
            const previous = this.pilotTap;
            go(cam.getWorldPoint(previous.x, previous.y));
            this.cancelPilotTap();
          }
          this.pilotTap = {
            ...current,
            timer: window.setTimeout(() => {
              this.pilotTap = undefined;
              go(screen);
            }, restaurantTapWindow),
          };
        }
      };
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
        if (!this.pilotEnabled || !pointer.wasTouch) interactAt(pointer, false);
      });
      if (this.pilotEnabled) {
        this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
          if (
            pointer.wasTouch &&
            Math.hypot(pointer.x - pointer.downX, pointer.y - pointer.downY) <
              18
          )
            interactAt(pointer, true);
        });
        let wheelAt = -Infinity;
        const onWheel = (event: WheelEvent) => {
          if (this.stage3d || hooks.paused() || event.ctrlKey || !event.deltaY)
            return;
          event.preventDefault();
          const now = performance.now();
          if (now - wheelAt < 135) return;
          wheelAt = now;
          this.pilotCommand(event.deltaY < 0 ? "in" : "out");
        };
        this.game.canvas.addEventListener("wheel", onWheel, { passive: false });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
          this.game.canvas.removeEventListener("wheel", onWheel),
        );
        this.input.keyboard?.on("keydown-SPACE", (event: KeyboardEvent) => {
          if (
            event.repeat ||
            hooks.paused() ||
            (event.target instanceof HTMLElement &&
              event.target.closest(
                "input, select, textarea, button, a, [contenteditable]",
              ))
          )
            return;
          event.preventDefault();
          this.pilotCommand("jump");
        });
      }
      this.controls = this.input.keyboard?.addKeys(
        "W,A,S,D,UP,LEFT,DOWN,RIGHT,SHIFT",
        false,
        false,
      ) as typeof this.controls;
      this.input.keyboard?.on("keydown-ESC", () => this.standFromSeat());
      this.input.keyboard?.on("keydown-E", (event: KeyboardEvent) => {
        if (
          hooks.paused() ||
          event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLButtonElement
        )
          return;
        const e = this.nearest();
        if (e) this.interact(e.id);
      });
      this.foodMarketReady = this.world.id === "market" && this.layered;
      this.homeMealReady =
        !!(
          hooks.lifeHomeMealPreview ||
          hooks.lifeHomeCleaningPreview ||
          hooks.lifeHomeWardrobePreview ||
          hooks.lifeHomeCarePreview ||
          hooks.lifeHomeLaundryPreview ||
          hooks.getLifeHomeDecorSlot ||
          hooks.lifeApartmentRenewalPreview ||
          hooks.getLifeHomeSofaRepaired
        ) &&
        this.world.id === lifeHome.world &&
        this.layered;
      this.renderHomeMeal();
      this.refreshLifeRestaurantCompanion();
      // Use the actual navigation coordinates and the same action handlers in
      // both renderers. Do not replace the Phaser canvas or its accessibility hooks.
      const canvas = this.game.canvas;
      const events = this.game.events;
      let stopped = false;
      let announced = false;
      // Life keeps the loader over the Phaser surface until the chosen
      // presentation has actually painted. Travel keeps its own boot flow.
      const announce = () => {
        if (announced || stopped) return;
        announced = true;
        hooks.ready(this.marketLayout ? this.point : undefined);
      };
      let classicChosen = false;
      let bootTimer: ReturnType<typeof setTimeout> | undefined;
      const useClassic = () => {
        if (stopped || classicChosen) return;
        classicChosen = true;
        clearTimeout(bootTimer);
        events.off("postrender", renderWorld);
        this.stage3d?.dispose();
        this.stage3d = undefined;
        cam.setVisible(true);
        fallbackActor();
        events.once("postrender", announce);
      };
      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        clearTimeout(bootTimer);
        events.off("postrender", announce);
        events.off("postrender", renderWorld);
        this.stage3d?.dispose();
        this.stage3d = undefined;
        this.actorModel = undefined;
        cam.setVisible(true);
      };
      const renderWorld = () => {
        if (!this.stage3d || stopped) return;
        const rainCard = this.rainCardRuntime?.target();
        const extra = [...this.dynamicTargets];
        if (rainCard) extra.push(rainCard);
        const moveActor = (id: string, at?: Point) => {
          const actor = this.entity(id);
          if (at && actor) extra.push({ ...actor, ...at });
        };
        moveActor(marketAppointment.npc, this.marketMeeting?.motion.at);
        moveActor(beihaiWeekend.npc, this.beihaiWalker?.pose.at);
        moveActor(streetRainActor.id, this.rainActor?.motion.point);
        moveActor(lifeFactory.supervisor, this.factoryNpc?.point);
        const quiet = hooks.get().settings.reducedMotion;
        try {
          this.stage3d.paint({
            point: this.point,
            extra,
            quiet,
            gesture: this.gesture?.elapsed,
            female: this.playerKey === "traveler-female",
            hidden:
              this.factoryNpc && !this.factoryNpc.active
                ? [lifeFactory.supervisor]
                : [],
            seat: this.sitting?.id ?? this.physicalSitting?.entity.id,
            jump:
              this.pilotJumpMs === undefined
                ? 0
                : restaurantJumpHeight(this.pilotJumpMs, quiet) * 0.034,
            eat: canvas.dataset.pilotAction === "eat",
            lit: !!this.practiceLampView,
            quest: hooks.questTarget?.(),
            goal: this.badmintonMark ?? this.path.at(-1),
            zoom: restaurantZoomSteps[this.pilotZoom],
            weather: canvas.dataset.lifeWeather,
            light: canvas.dataset.lifeLight,
          });
          if (!announced && canvas.dataset.world3d === this.world.id) {
            clearTimeout(bootTimer);
            announce();
          }
        } catch (error) {
          console.warn("3D frame unavailable", error);
          useClassic();
        }
      };
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      if (new URLSearchParams(location.search).get("view") === "classic")
        useClassic();
      else {
        // A stalled optional model must not leave an offline player blocked;
        // a late download must never swap the scene after choosing fallback.
        if (hooks.isolatedWalk) bootTimer = setTimeout(useClassic, 15000);
        void import("./world3d/view.js")
          .then(({ openWorld }) =>
            openWorld(
              canvas,
              this.world,
              {
                role: "student",
                ...hooks.actorStyle,
                female: this.playerKey === "traveler-female",
              },
              {
                composite: true,
                stopped: () => stopped || classicChosen,
                paused: () => hooks.paused(),
                select: (id) => this.interact(id),
                walk: (point) => {
                  const goal =
                    this.badmintonMark &&
                    distance(this.badmintonMark, point) < 0.4
                      ? this.badmintonMark
                      : point;
                  go(this.project(goal), goal);
                },
              },
            ),
          )
          .then((stage) => {
            if (!stage) return;
            if (stopped || classicChosen) {
              stage.dispose();
              return;
            }
            this.stage3d = stage;
            cam.setVisible(false);
            events.on("postrender", renderWorld);
          })
          .catch((error) => {
            if (!stopped) {
              console.warn("3D models unavailable", error);
              useClassic();
            }
          });
      }
      if (!hooks.isolatedWalk) announce();
    }
    private addScenery() {
      const w = this.world,
        theme = w.theme;
      if (!theme) return;
      const sets: Record<string, Array<[number, number, string, number]>> = {
        street: [
          [11.2, 2.7, "streetfront", 0.73],
          [7, 0.7, "tree", 0.86],
          [2.5, 7.7, "tree", 0.7],
          [13.9, 7.7, "tree", 0.75],
          [11.4, 12.0, "city-ev", 0.78],
          [6.9, 10.28, "city-signal", 0.68],
          [9.18, 13.69, "city-signal", 0.58],
        ],
        airport: [
          [12, 1.7, "tree", 0.67],
          [2, 7.6, "tree", 0.67],
        ],
        metro: [
          [10.7, 1.4, "tree", 0.77],
          [1.7, 8, "tree", 0.62],
        ],
        hutong: [
          [9, -0.1, "tree", 0.81],
          [11, 1, "tree", 0.65],
          [-0.16, 4.5, "tree", 0.82],
          [1.4, 8.8, "tree", 0.85],
          [6.2, 3.6, "lamp", 0.69],
          [9.9, 4.5, "lamp", 0.67],
          [10.6, 8.5, "tree", 0.63],
          [8.7, 10.35, "city-signal", 0.66],
        ],
        park: [
          [2.2, 2.2, "tree", 0.89],
          [4.9, 0.5, "tree", 0.82],
          [8, 0.25, "tree", 0.75],
          [12.6, 2.2, "tree", 0.87],
          [13.2, 4.8, "tree", 0.76],
          [2.8, 4, "lamp", 0.68],
          [10, 2.4, "tree", 0.78],
          [14.1, 10.8, "tree", 0.76],
          [-0.2, 9.2, "tree", 0.83],
          [5.4, 10.8, "lamp", 0.66],
          [11.1, 12.3, "tree", 0.74],
        ],
        palace: [
          [11.6, 1.2, "redgate", 0.67],
          [1, 3.2, "tree", 0.8],
          [13.2, 3.5, "tree", 0.83],
          [2.8, 7.3, "lamp", 0.8],
          [12.9, 7.5, "lamp", 0.74],
          [3.7, 9.0, "tree", 0.62],
          [12.5, 10.8, "tree", 0.78],
        ],
      };
      for (const [x, y, prop, scale] of sets[theme] ?? []) {
        const look = modernTheme(theme) ? (modernProps[prop] ?? prop) : prop;
        const p = view(x, y);
        const sprite = this.add.image(p.x, p.y, look).setDepth(p.y - 0.2);
        applyClay(sprite, look, this.frameSet);
        sprite.setScale(sprite.scaleX * scale);
        paintedShadow(
          this,
          p.x + 6,
          p.y + 1,
          sprite.displayWidth * 0.87,
          24,
          -14,
        );
      }
    }
    private cameraLift() {
      if (this.world?.theme === "airport")
        return this.scale.width < 600 ? 34 : 92;
      if (this.world?.theme === "street" && this.scale.width >= 600) return 59;
      return modernTheme(this.world?.theme) ||
        ["park", "palace"].includes(this.world?.theme || "")
        ? this.scale.width < 600
          ? 25
          : 50
        : 0;
    }
    private restaurantLayout(world: World) {
      const restaurant = restaurantInterior(world, this.pilotEnabled);
      return hooks.isLifeRestaurantCompanionDue
        ? (withLifeRestaurantCompanionSeat(restaurant) ?? restaurant)
        : restaurant;
    }
    private fit() {
      const width = this.scale.width;
      this.syncLabelDensity();
      if (this.layered) {
        const cam = this.cameras.main;
        const logical = this.logicalCamera(cam);
        const at = this.project(this.point);
        cam.setZoom(
          layerCamera(this.world, logical, at, this.layeredFraming(logical))
            .zoom * this.renderDensity,
        );
        this.follow(at);
        if (this.labelBox) this.refreshLabel();
        return;
      }
      if (this.surface) {
        const cam = this.cameras.main;
        cam.setZoom(
          surfaceCamera(
            width,
            this.scale.height,
            this.surface,
            this.project(this.point).x,
          ).zoom,
        );
        this.follow(this.project(this.point));
        return;
      }
      this.cameras.main.setZoom(
        Math.max(
          this.cameraLift() && width < 600 ? 0.7 : 0.64,
          Math.min(this.world?.theme === "street" ? 1.07 : 1.16, width / 660),
        ),
      );
    }
    private shape(points: Point[], color: number) {
      this.floor.fillStyle(color).fillPoints(
        points.map((p) => new Phaser.Geom.Point(p.x, p.y)),
        true,
      );
    }
    private drawFloor() {
      const w = this.world;
      const corners = [
        view(0, 0),
        view(w.width, 0),
        view(w.width, w.height),
        view(0, w.height),
      ];
      for (const [i, d] of [21, 14, 8].entries()) {
        this.floor
          .fillStyle([0x729785, 0x83a88a, 0x9fb892][i], 0.46)
          .fillEllipse(
            22,
            ((w.width + w.height) * 16) / 2 + 28,
            Math.max(w.width, w.height) * 61 + d * 4,
            (w.width + w.height) * 16 * 0.88 + d * 2,
          );
      }
      this.shape(
        [
          corners[3],
          corners[2],
          { ...corners[2], y: corners[2].y + 15 },
          { ...corners[3], y: corners[3].y + 15 },
        ],
        0x729675,
      );
      this.shape(
        [
          corners[2],
          corners[1],
          { ...corners[1], y: corners[1].y + 15 },
          { ...corners[2], y: corners[2].y + 15 },
        ],
        0x5b8874,
      );
      for (let y = 0; y < w.height; y++)
        for (let x = 0; x < w.width; x++) {
          const ground = w.tiles[y * w.width + x],
            q = [
              view(x, y),
              view(x + 1, y),
              view(x + 1, y + 1),
              view(x, y + 1),
            ],
            p = view(x + 0.53, y + 0.54);
          const shade = (x * 19 + y * 23 + x * y) % 5;
          const grass = [0xa6cb91, 0xa2c88b, 0xa8ca91, 0x9dc38a, 0xa6c78b],
            path = [0xe5d6ad, 0xe7d8b0, 0xe0d0a4, 0xe3d5ae, 0xe9dcb7];
          const theme = themes[w.theme || ""];
          const tone = (ground === 1 ? grass : path)[shade];
          const tileColor = theme
            ? Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.IntegerToColor(tone),
                Phaser.Display.Color.IntegerToColor(
                  theme[ground === 1 ? 1 : 2],
                ),
                4,
                3,
              )
            : null;
          this.shape(
            q,
            tileColor
              ? Phaser.Display.Color.GetColor(
                  tileColor.r,
                  tileColor.g,
                  tileColor.b,
                )
              : tone,
          );
          if (ground === 2) {
            this.floor.lineStyle(0.6, 0xa98e69, 0.28).strokePoints(q, true);
          }
          if (ground === 1 && shade < 3) {
            const g = this.floor;
            g.fillStyle(shade === 0 ? 0xc8dca3 : 0x87b483, 0.85);
            g.fillEllipse(p.x + 6, p.y - 3, 4, 2);
            g.fillEllipse(p.x + 11, p.y - 7, 3, 2);
            g.fillEllipse(p.x - 8, p.y + 2, 3, 2);
            if (shade === 0) {
              g.fillStyle(0xf2ded1).fillCircle(p.x + 2, p.y + 4, 2);
              g.fillStyle(0xf3cb83).fillCircle(p.x - 2, p.y + 3, 1.5);
            }
          }
        }
    }
    private refreshQuestHalo() {
      const targetId = hooks.questTarget?.();
      this.lastQuestTarget = targetId;
      this.questHalo.clear();
      if (!targetId) return;
      const anchor = this.badgeAnchors.get(targetId);
      if (!anchor) return;
      this.questHalo.lineStyle(2.2, 0xd46b3e, 0.95);
      this.questHalo.strokeCircle(anchor.x, anchor.y, 13);
      this.questHalo.fillStyle(0xd46b3e, 1);
      this.questHalo.fillCircle(anchor.x + 9, anchor.y - 9, 5.5);
      this.questHalo.fillStyle(0xffffff, 1);
      this.questHalo.fillRect(anchor.x + 8.1, anchor.y - 12.2, 1.8, 4.2);
      this.questHalo.fillRect(anchor.x + 8.1, anchor.y - 7.1, 1.8, 1.5);
    }
    private refreshLabel() {
      if (this.sitting || this.physicalSitting || this.badmintonMark) {
        this.labelBox.setVisible(false);
        this.labelText.setVisible(false);
        return;
      }
      const activeId = this.hoveredId ?? this.nearEntityId;
      const entity = activeId ? this.entity(activeId) : undefined;
      const anchor = activeId ? this.badgeAnchors.get(activeId) : undefined;
      const hud = this.marketLayout ? this.game.canvas.dataset : undefined;
      if (!entity?.label || !anchor) {
        if (hud) {
          delete hud.marketPrompt;
          delete hud.marketPromptId;
        }
        this.labelBox.setVisible(false);
        this.labelText.setVisible(false);
        return;
      }
      const zoom = Math.max(0.7, this.displayZoom());
      const scale = 1 / zoom;
      const labelY = anchor.y - 22 * scale;
      const compact =
        Boolean(hud) && this.scale.width / this.renderDensity <= 480;
      const speech = compact
        ? undefined
        : this.runtime?.registry.get(entity.id)?.speech;
      if (hud) {
        const mode = compact ? "compact" : speech ? "speech" : "label";
        if (hud.marketPrompt !== mode) hud.marketPrompt = mode;
        if (hud.marketPromptId !== entity.id) hud.marketPromptId = entity.id;
      }
      this.labelText
        .setWordWrapWidth(compact ? 116 : speech ? 150 : 0)
        .setText(speech ? entity.label + "\n" + speech : entity.label)
        .setScale(scale);
      const padX = (compact ? 6 : 8) * scale;
      const padY = (compact ? 3 : 4) * scale;
      const boxW = this.labelText.displayWidth + padX * 2;
      const boxH = this.labelText.displayHeight + padY * 2;
      const clampedX = this.surface
        ? Math.max(
            boxW / 2 + 6,
            Math.min(this.surface.width - boxW / 2 - 6, anchor.x),
          )
        : anchor.x;
      this.labelBox.clear();
      this.labelBox.fillStyle(0x142230, 0.9);
      this.labelBox.lineStyle(1.2 * scale, 0xf6f2e9, 0.32);
      this.labelBox.fillRoundedRect(
        clampedX - boxW / 2,
        labelY - boxH / 2,
        boxW,
        boxH,
        7 * scale,
      );
      this.labelBox.strokeRoundedRect(
        clampedX - boxW / 2,
        labelY - boxH / 2,
        boxW,
        boxH,
        7 * scale,
      );
      this.labelBox.setVisible(true);
      this.labelText.setPosition(clampedX, labelY).setVisible(true);
    }
    nearest() {
      const lifeTarget = this.rainCardRuntime?.target();
      return this.world.entities
        .concat(this.dynamicTargets, lifeTarget ? [lifeTarget] : [])
        .filter(actionable)
        .sort((a, b) => distance(a, this.point) - distance(b, this.point))[0];
    }
    cancelNavigation() {
      this.requestedSeat = undefined;
      this.path = [];
      this.visitGreeting = false;
      this.target = undefined;
      this.marker?.clear();
    }
    marketEventStatus() {
      return this.marketEvent?.status();
    }
    cancelMarketEvent() {
      if (!this.marketEvent?.cancel()) return false;
      this.refreshDynamic();
      return true;
    }
    takeMarketHandoff(entityId: string) {
      return this.marketEvent?.takeHandoff(entityId);
    }
    marketQuestion(entityId: string) {
      return this.marketEvent?.question(entityId);
    }
    answerMarketQuestion(entityId: string, optionId: string) {
      if (!hooks.paused()) return;
      const result = this.marketEvent?.answer(entityId, optionId);
      if (result?.correct) this.refreshDynamic();
      return result;
    }
    interact(id: string) {
      if (hooks.paused() || this.sitting) return;
      const e = this.entity(id);
      if (!e || !actionable(e)) return;
      if (hooks.isolatedWalk) {
        if (this.physicalSitting?.entity.id === id) {
          hooks.open(e);
          return;
        }
        this.standFromSeat();
        if (
          physicalSeatTarget(this.world.id, id, window.location.search, true) &&
          this.sitAt(id)
        )
          return;
      }
      if (this.physicalSitting) return;
      this.requestedSeat = undefined;
      if (id !== restaurantGreetingNpc.id) this.visitGreeting = false;
      this.target = id;
      this.marker.clear();
      const anchor =
        (this.pilotEnabled && isPilotSeat(id)
          ? pilotSeatApproach(this.collision, id)
          : undefined) ??
        this.world.navigation?.approaches[id] ??
        restaurantDoorApproach(this.world.id, id, window.location.search) ??
        hotelDoorApproach(this.world.id, id, window.location.search) ??
        (this.world.id === "dongcheng" &&
        isConvenienceDoor(this.world.id, id, window.location.search)
          ? convenienceDeparture
          : undefined);
      if (
        anchor
          ? distance(anchor, this.point) <= 0.18
          : distance(e, this.point) <= 1.12
      ) {
        this.finish(e);
        return;
      }
      if (anchor) {
        this.path = route(this.collision, this.point, anchor, 0.11);
        const stop = this.path.at(-1) ?? this.point;
        if (distance(stop, anchor) > 0.18) this.path = [];
      } else this.path = interactionRoute(this.collision, this.point, e);
      if (!this.path.length) {
        this.visitGreeting = false;
        this.target = undefined;
        hooks.blocked();
      }
    }
    private finish(e: Entity) {
      if (this.layered && (this.marketLayout || e.kind !== "portal"))
        this.saveMove();
      this.path = [];
      this.target = undefined;
      this.marker.clear();
      const requested = this.requestedSeat;
      this.requestedSeat = undefined;
      if (requested?.id === e.id) {
        const target = physicalSeatTarget(
          this.world.id,
          e.id,
          window.location.search,
          hooks.isolatedWalk,
        );
        const texture = physicalSeatTexture(this.playerKey);
        if (
          !target ||
          !texture ||
          !this.textures.exists(texture) ||
          distance(requested.point, this.point) > 0.18 ||
          !canStand(this.collision, this.point)
        )
          return;
        const at = this.project({
          x: e.x + target.offset.x,
          y: e.y + target.offset.y,
        });
        this.physicalSitting = {
          entity: e,
          at: { x: at.x, y: at.y - target.lift },
          texture,
          elapsed: 0,
        };
        this.nearEntityId = undefined;
        this.hoveredId = undefined;
        hooks.nearby?.(undefined);
        this.refreshLabel();
        this.game.canvas.dataset.physicalSeat = e.id;
        hooks.physicalSeat?.(e);
        if (hooks.isolatedWalk) hooks.open(e);
        return;
      }
      const greeting = this.visitGreeting && e.id === restaurantGreetingNpc.id;
      this.visitGreeting = false;
      if (greeting && this.pilotGreetingNear()) {
        hooks.pilotGreeting?.(true);
        return;
      }
      if (this.pilotEnabled && isPilotSeat(e.id)) {
        const approach = pilotSeatApproach(this.collision, e.id);
        if (!approach || distance(approach, this.point) > 0.18) return;
        this.pilotJumpMs = undefined;
        this.sitting = { id: e.id, chair: e, elapsed: 0 };
        this.nearEntityId = undefined;
        hooks.nearby?.(undefined);
        this.refreshLabel();
        hooks.pilotSeat?.(e.id);
        return;
      }
      if (e.kind === "portal" && e.target) {
        if (
          this.placeSigns.has(lifeConvenienceHours.portal) &&
          e.id === lifeConvenienceHours.portal &&
          e.target === lifeConvenienceHours.target &&
          isConvenienceDoor(this.world.id, e.id, window.location.search)
        ) {
          const live = hooks.lifeFactoryClock?.();
          const hours = this.readScenePlaceHours(lifeConvenienceHours, live);
          if (
            !resolveLifeShopEntry(hours, hooks.lifeRetailStaff === true).allowed
          ) {
            factoryClock = live;
            this.refreshPlaceHours();
            this.reportPlaceHours();
            hooks.lifeShopClosed?.();
            return;
          }
        }
        if (e.id === stationTrainIds.board && this.hasStationTicketPreview()) {
          if (this.ticketPractice !== "validated") {
            hooks.stationTicketBlocked?.(
              stationTicketNotice(this.ticketPractice),
            );
            return;
          }
          this.ticketPractice = nextStationTicket(this.ticketPractice, "board");
          this.publishStationTicket();
        }
        this.marketEvent?.leave();
        const next = hooks.isolatedWalk
          ? lifeWorldById(
              hooks.experience === "beijing" ? "china" : "uk",
              e.target,
            )
          : worldById.get(e.target);
        if (!next) {
          hooks.blocked();
          return;
        }
        if (
          this.getTransitPresence() &&
          (e.id === "east-street" ||
            e.id === "back-airport" ||
            e.id === "station-train-board")
        )
          hooks.lifeTransitLeaving?.(e.id);
        hooks.visit(
          next.id,
          (hooks.isolatedWalk &&
          hooks.experience === "beijing" &&
          this.world.id === lifeHome.world &&
          e.id === lifeHome.exit
            ? { ...lifeHome.doorstep }
            : hooks.isolatedWalk &&
                hooks.experience === "beijing" &&
                this.world.id === lifeOffice.world &&
                e.id === lifeOffice.exit
              ? { ...lifeOffice.doorstep }
              : hooks.isolatedWalk &&
                  hooks.experience === "beijing" &&
                  this.world.id === lifeFactory.world &&
                  e.id === lifeFactory.exit
                ? { ...lifeFactory.doorstep }
                : undefined) ??
            (hooks.lifeBistroPreview &&
            e.id === lifeBistro.exit &&
            next.id === lifeBistro.street
              ? lifeBistro.doorstep
              : undefined) ??
            (hooks.lifeCafePreview &&
            e.id === lifeCafe.exit &&
            next.id === lifeCafe.street
              ? lifeCafe.doorstep
              : undefined) ??
            (next.id !== stationTrainIds.platform ||
            usesLayeredStation(next.id, window.location.search)
              ? stationTrainArrival(this.world.id, e.id, next)
              : undefined) ??
            courtyardArrival(this.world.id, next.id, window.location.search) ??
            tutorialStationArrival(
              this.world.id,
              e.id,
              next.id,
              window.location.search,
            ) ??
            beihaiArrival(this.world.id, next.id, window.location.search) ??
            palaceArrival(
              this.world.id,
              e.id,
              next.id,
              window.location.search,
            ) ??
            hutongArrival(this.world.id, next.id, window.location.search) ??
            dongchengArrival(
              this.world.id,
              e.id,
              next,
              window.location.search,
            ) ??
            restaurantArrival(
              this.world.id,
              e.id,
              next.id,
              window.location.search,
            ) ??
            hotelArrival(
              this.world.id,
              e.id,
              next.id,
              window.location.search,
            ) ??
            (isConvenienceDoor(this.world.id, e.id, window.location.search)
              ? next.id === "convenience"
                ? convenienceEntry
                : convenienceDeparture
              : { ...next.spawn }),
        );
        this.scene.restart();
      } else if (e.id === this.rainCardRuntime?.target()?.id) {
        hooks.open(e);
      } else if (e.id.startsWith("dyn:")) {
        const result =
          this.marketEvent?.read(e) ??
          this.marketNpc?.talk(e) ??
          this.runtime?.interact(e, this.point);
        if (result) {
          this.refreshDynamic();
          if (
            this.layered &&
            e.id === marketWalker.id &&
            !hooks.get().settings.reducedMotion
          ) {
            this.npcGreetingMs = 0;
            this.refreshMarketWalker(true, 0);
          }
          hooks.open(result);
        }
      } else hooks.open(e);
    }
    update(time: number, delta: number) {
      if (
        document.hidden ||
        hooks.paused() ||
        this.sitting ||
        this.physicalSitting
      )
        this.walkClock.reset();
      const current = hooks.get();
      this.paintRain(delta, current.settings.reducedMotion);
      this.stepRainActor(delta, current.settings.reducedMotion);
      this.stepBeihaiWalker(delta, current.settings.reducedMotion);
      if (this.rainActor) this.checkRainCardReadiness();
      this.stepFactoryNpc(delta, current.settings.reducedMotion);
      this.stepFactoryWork(delta, current.settings.reducedMotion);
      this.stepOfficeWork(delta, current.settings.reducedMotion);
      this.stepMarketMeeting(delta, current.settings.reducedMotion);
      this.stepLogisticsWork(delta, current.settings.reducedMotion);
      this.stepAirportTalk(delta, current.settings.reducedMotion);
      this.reportPlaceHours();
      this.reportStationDemo();
      if (this.playerKey !== current.avatar) {
        this.playerKey = current.avatar;
        this.applyPlayer();
      }
      if (hooks.questTarget?.() !== this.lastQuestTarget) {
        this.refreshQuestHalo();
      }
      if (
        this.marketNpc?.tick(
          delta,
          hooks.paused() || document.hidden || this.target === marketWalker.id,
        )
      ) {
        this.refreshMarketWalker();
      }
      if (this.npcGreetingMs !== undefined) {
        const frame =
          !hooks.paused() || current.settings.reducedMotion || document.hidden
            ? undefined
            : marketGreetingFrame(this.npcGreetingMs);
        if (frame === undefined) {
          this.npcGreetingMs = undefined;
          this.refreshMarketWalker(true);
        } else {
          this.npcGreetingMs += Math.max(0, Math.min(delta, 50));
          if (this.game.canvas.dataset.marketAttendantPose !== "greet:" + frame)
            this.refreshMarketWalker(true, frame);
        }
      } else if (
        this.layered &&
        (hooks.paused() || current.settings.reducedMotion) &&
        this.game.canvas.dataset.marketAttendantPose !== "idle"
      )
        this.refreshMarketWalker(true);
      if (this.npcPackingReady && this.npcGreetingMs === undefined) {
        const quiet =
          hooks.paused() || current.settings.reducedMotion || document.hidden;
        const pose = this.packingPose(quiet);
        const rendered = this.game.canvas.dataset.marketAttendantPose;
        if (
          pose !== undefined
            ? rendered !== "pack:" + pose
            : rendered?.startsWith("pack:")
        )
          this.refreshMarketWalker(quiet);
      }
      const closest =
        this.sitting || this.physicalSitting ? undefined : this.nearest();
      const activeNear =
        closest && distance(closest, this.point) <= 1.35 ? closest : undefined;
      if ((activeNear?.id ?? undefined) !== this.nearEntityId) {
        this.nearEntityId = activeNear?.id;
        hooks.nearby?.(activeNear);
        this.refreshLabel();
      }
      this.renderGreeting(delta, current.settings.reducedMotion);
      if (this.renderSeat(delta, current.settings.reducedMotion)) return;
      if (
        this.physicalSitting &&
        hooks.isolatedWalk &&
        !hooks.paused() &&
        !document.activeElement?.matches("input, select, textarea") &&
        ["LEFT", "RIGHT", "UP", "DOWN", "A", "D", "W", "S"].some(
          (key) => this.controls?.[key]?.isDown,
        )
      )
        this.standFromSeat();
      if (this.renderPhysicalSeat(delta, current.settings.reducedMotion))
        return;
      this.actorModel?.pause();
      const gait = this.layered && !!getChibi(this.playerKey);
      if (hooks.paused()) {
        if (this.footTrace) delete this.game.canvas.dataset.sideFootTrace;
        if (this.plantFeet) {
          if (this.footLock.offset)
            this.player.setX(this.project(this.point).x);
          this.footLock = restFootLock;
        }
        if (gait) this.updateWalk(0, 0, 0, current.settings.reducedMotion);
        return;
      }
      const blockedTarget =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement;
      const k = (key: string) =>
        !blockedTarget && !!this.controls?.[key]?.isDown;
      const ax = Number(k("RIGHT") || k("D")) - Number(k("LEFT") || k("A"));
      const ay = Number(k("DOWN") || k("S")) - Number(k("UP") || k("W"));
      const running = this.pilotEnabled && (this.pilotRun || k("SHIFT"));
      const walkMs = this.walkClock.tick(
        time,
        !document.hidden && !!(ax || ay || this.path.length),
      );
      const jumpHeight =
        this.pilotJumpMs === undefined
          ? 0
          : restaurantJumpHeight(
              this.pilotJumpMs,
              current.settings.reducedMotion,
            );
      if (this.pilotJumpMs !== undefined) {
        this.pilotJumpMs += Math.min(delta, 40);
        if (this.pilotJumpMs >= restaurantJumpDuration)
          this.pilotJumpMs = undefined;
      }
      const past = this.point;
      if (ax || ay) {
        this.requestedSeat = undefined;
        this.visitGreeting = false;
        this.target = undefined;
        this.path = [];
        this.marker.clear();
        const d = this.stage3d
          ? this.stage3d.direction(ax, ay)
          : this.surface
            ? { x: ax, y: ay * 1.38 }
            : this.layered
              ? layerUnproject({ x: ax * 31, y: ay * 22 })
              : unproject({ x: ax * 32, y: ay * 23 });
        this.point = advanceWorldWalk(
          this.collision,
          this.point,
          walkMs,
          running,
          { direction: d },
        );
      } else if (this.path.length) {
        this.point = advanceWorldWalk(
          this.collision,
          this.point,
          walkMs,
          running,
          { path: this.path },
        );
        if (!this.path.length) {
          this.marker.clear();
          if (this.target) {
            const target = this.entity(this.target);
            // Broad furniture and exterior buildings may have safe approaches
            // beyond the legacy radius around the center of their sprite.
            const seatApproach =
              this.requestedSeat?.id === this.target
                ? this.requestedSeat?.point
                : undefined;
            const authoredApproach =
              seatApproach ??
              (this.pilotEnabled && target && isPilotSeat(target.id)
                ? pilotSeatApproach(this.collision, target.id)
                : (hooks.isolatedWalk && target?.kind === "object") ||
                    this.world.id === "dongcheng" ||
                    (this.marketMeeting?.settled &&
                      this.target === marketAppointment.npc) ||
                    (this.beihaiWalker?.following &&
                      this.world.id === beihaiWeekend.world &&
                      this.target === beihaiWeekend.lookout &&
                      distance(
                        this.beihaiWalker.pose.at,
                        beihaiWeekend.arrival,
                      ) < 1e-6) ||
                    (this.world.id === lifeSunBirthdayMarket.world &&
                      hooks.lifeSunBirthdayPreview &&
                      this.target === lifeSunBirthdayMarket.card) ||
                    (this.world.id === lifeBadmintonCourt.world &&
                      this.target === lifeBadmintonCourt.npc) ||
                    (this.world.id === lifeBistro.world &&
                      this.target === lifeBistro.table) ||
                    this.world.id === lifeHome.world ||
                    this.world.id === lifeOffice.world ||
                    this.world.id === lifeFactory.world ||
                    this.world.id === "hotel-guest-room" ||
                    this.world.id === stationTrainIds.room ||
                    (this.world.id === stationTrainIds.platform &&
                      this.target === stationTrainIds.board) ||
                    (this.world.id === "hotel" &&
                      this.target === "to-guest-room")
                  ? this.world.navigation?.approaches[this.target]
                  : undefined);
            if (
              target &&
              (authoredApproach
                ? distance(authoredApproach, this.point) <= 0.18
                : distance(target, this.point) < 1.28)
            ) {
              if (gait)
                this.updateWalk(0, 0, 0, current.settings.reducedMotion);
              this.finish(target);
              return;
            }
            this.requestedSeat = undefined;
            this.target = undefined;
            hooks.blocked();
          }
        }
      }
      const displacement = distance(past, this.point),
        moving = displacement > 0.0001,
        p = this.project(this.point);
      if (moving) {
        this.travelAt += delta;
        this.elapsed += delta;
        if (this.elapsed > 120) {
          this.elapsed = 0;
          this.saveMove();
        }
      } else if (this.elapsed) {
        this.elapsed = 0;
        this.saveMove();
      }
      const old = this.project(past),
        dx = p.x - old.x,
        dy = p.y - old.y;
      this.actorModel?.move(
        dx,
        dy,
        displacement,
        current.settings.reducedMotion,
      );
      if (gait) {
        this.updateWalk(dx, dy, displacement, current.settings.reducedMotion);
      } else if (moving && getChibi(this.playerKey) && Math.abs(dy) > 0.16) {
        const back = dy < 0;
        if (back !== this.playerBack) {
          this.playerBack = back;
          this.applyPlayer();
        }
      }
      if (
        !gait &&
        moving &&
        Math.abs(dx) > 0.25 &&
        (!this.surface || Math.abs(dx) > Math.abs(dy) * 2)
      )
        this.player.setFlipX(dx < 0);
      const bob =
        !gait && moving && !current.settings.reducedMotion
          ? Math.sin(this.travelAt * 0.022) * 1.7
          : 0;
      const data = this.game.canvas.dataset;
      if (this.pilotEnabled) {
        const action =
          jumpHeight > 0
            ? "jump"
            : moving && running
              ? "run"
              : moving
                ? "walk"
                : "idle";
        if (data.pilotAction !== action) data.pilotAction = action;
      }
      const left = data.facing === "side-left";
      const sole =
        (this.footTrace || this.plantFeet) &&
        moving &&
        (left || data.facing === "side-right") &&
        data.playerPose
          ? sideSoleMarker(this.playerKey, data.playerPose, left)
          : undefined;
      if (this.plantFeet) {
        const transfer =
          this.carrySideSupport && this.playerKey === "traveler-female";
        data.plantFeet = transfer ? "side-transfer" : "side";
        this.footLock = advanceSideFootLock(
          this.footLock,
          p.x,
          sole ? { ...sole, left } : undefined,
          delta,
          transfer,
        );
      }
      this.player
        .setPosition(p.x + this.footLock.offset, p.y + bob - jumpHeight)
        .setDepth(p.y + 0.2);
      if (this.layered) data.playerDepth = this.player.depth.toFixed(1);
      if (this.footTrace) {
        if (sole) {
          data.sideFootTrace = [
            left ? "left" : "right",
            sole.support,
            sole.frame,
            p.x.toFixed(2),
            (this.player.x + sole.dx).toFixed(2),
          ].join(",");
        } else if (data.sideFootTrace !== undefined) delete data.sideFootTrace;
      }
      this.playerHeight();
      if (this.refreshmentCupPlacement?.phase === "picked-up")
        this.placeLifeRefreshmentDrink();
      if (this.marketUrgentMode === "ready" && this.marketUrgentParcel) {
        const sign = data.facing === "side-left" ? -1 : 1;
        const height = this.player.displayHeight;
        this.marketUrgentParcel.container
          .setPosition(
            this.player.x + sign * height * 0.19,
            this.player.y - height * 0.34,
          )
          .setDepth(this.player.depth + (data.facing === "back" ? -0.08 : 0.1))
          .setScale(Math.min(1.2, height / 89));
      }
      this.syncFactoryCartons();
      if (this.logisticsParcel) {
        const show = hooks.lifeLogisticsParcel?.();
        this.logisticsParcel.container.setVisible(!!show);
        if (show) {
          const direction = data.facing === "side-left" ? -1 : 1;
          const height = this.player.displayHeight;
          this.logisticsParcel.container
            .setPosition(
              this.player.x + direction * height * 0.18,
              this.player.y - height * 0.33,
            )
            .setScale(Math.min(1.3, height / 92))
            .setDepth(
              this.player.depth + (data.facing === "back" ? -0.08 : 0.08),
            );
          if (data.lifeLogisticsParcel !== show) {
            this.logisticsParcel.label.setText(
              show === "sugar" ? "白糖" : "盐",
            );
            data.lifeLogisticsParcel = show;
          }
        } else if (data.lifeLogisticsParcel) delete data.lifeLogisticsParcel;
      }
      if (this.actorContact) {
        if (!getChibi(this.playerKey)) {
          this.playerFeet?.destroy();
          this.playerFeet = undefined;
          delete data.marketActorFeet;
        } else {
          this.playerFeet ??= attachMarketActorContact(this, this.player);
          const count = String(this.playerFeet.update());
          if (data.marketActorFeet !== count) data.marketActorFeet = count;
        }
      }
      const light = this.marketLayout ? marketContactLight.player : undefined;
      this.playerShadow?.setPosition(
        p.x + (light?.dx ?? 4),
        p.y + (light?.dy ?? 1),
      );
      if (this.lightTrace && this.playerShadow) {
        const trace = [p.x, p.y, this.playerShadow.x, this.playerShadow.y]
          .map((value) => value.toFixed(2))
          .join(",");
        if (data.playerShadowTrace !== trace) data.playerShadowTrace = trace;
      }
      if (this.surface)
        this.playerShadow?.setDisplaySize(
          42 * surfaceScale(p.y, this.surface),
          11 * surfaceScale(p.y, this.surface),
        );
      this.player.setAngle(
        !gait && moving && !current.settings.reducedMotion
          ? Math.sin(this.travelAt * 0.016) * 2.4
          : 0,
      );
      const factor = current.settings.reducedMotion
        ? 1
        : Math.min(1, delta / 76);
      this.follow(p, factor, delta, current.settings.reducedMotion);
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    scene: Trip,
    scale: { mode: customScale ? Phaser.Scale.NONE : Phaser.Scale.RESIZE },
    transparent: false,
    banner: false,
    fps: { target: 60 },
    render: { antialias: true },
  });
  return {
    setMarketMeetingInput: (input: MarketAppointmentInput | undefined) => {
      if (ambientPreview) marketMeetingInput = input;
    },
    getMarketMeetingPresence: () => scene?.marketMeetingPresence(),
    joinOverheard: () => scene?.joinOverheard(),
    dismissOverheard: () => scene?.dismissOverheard(),
    toggleOverheard: () => scene?.toggleOverheard(),
    setLifeWorkClock: (clock: LifeClock | undefined) => {
      if (!ambientPreview) return;
      factoryClock = clock;
      factoryActivity = factoryWorkActivity();
      officeWorking = officeOnDuty();
      logisticsWorking =
        !!clock && readLifeSchedule("logistics", clock).dayStatus === "active";
      scene?.updateFactoryDuty();
      scene?.refreshPlaceHours();
      scene?.refreshStationDemo();
    },
    setFactoryLunch: (next: boolean) => {
      if (!ambientPreview || factoryLunch === next) return;
      factoryLunch = next;
      scene?.updateFactoryDuty();
    },
    getMarketUrgentPoint: () => scene?.getMarketUrgentPoint(),
    getMarketFoodScene: (id: string) => scene?.getMarketFoodScene(id),
    getLifeSunBirthdayScene: (id: string) => scene?.getLifeSunBirthdayScene(id),
    getLifeOfficeFriendshipScene: (id: string) =>
      scene?.getLifeOfficeFriendshipScene(id),
    getHomeMealScene: (id: string) => scene?.getHomeMealScene(id),
    getLifeHomeCheckinPoint: () => scene?.getLifeHomeCheckinPoint(),
    lifeSavingsSceneReady: () => scene?.lifeSavingsSceneReady() ?? false,
    refreshHomeDecor: () => scene?.refreshHomeDecor(),
    refreshHomeSofa: () => scene?.refreshHomeSofa(),
    setHomeMealStage: (stage: HomeMealStage | undefined) => {
      homeMealStage = stage;
      scene?.renderHomeMeal();
    },
    setMarketUrgentTag: (mode?: "active" | "ready") =>
      scene?.setMarketUrgentTag(mode),
    getTransitPresence: () => scene?.getTransitPresence(),
    setRainCardVisible: (visible: boolean) =>
      scene?.setRainCardVisible(visible) ?? false,
    getRainCardPresence: () => scene?.getRainCardPresence(),
    getBeihaiPresence: () => scene?.getBeihaiPresence(),
    getLifeBadmintonPresence: () => scene?.getLifeBadmintonPresence(),
    isLifeBadmintonShuttleReady: () =>
      scene?.isLifeBadmintonShuttleReady() ?? false,
    showLifeBadmintonRally: (
      rally?: { index: number; side: "left" | "right" },
      returnedFrom?: Point,
    ) => scene?.showLifeBadmintonRally(rally, returnedFrom),
    setBeihaiWalking: (active: boolean) => scene?.setBeihaiWalking(active),
    setLifeWeather: (next: LifeWeather | undefined) => {
      if (!ambientPreview || next?.episode === weather?.episode) return;
      weather = next;
      scene?.refreshLifeAmbient();
    },
    setLifeLight: (phase: LifeDayPhase | undefined) => {
      if (!ambientPreview || phase === lifeLight) return;
      lifeLight = phase;
      scene?.refreshLifeAmbient();
    },
    interact: (id: string) => scene?.interact(id),
    getLifeCafeScene: (id: LifeCafeTarget) => scene?.getLifeCafeScene(id),
    showLifeCafeDrink: (visit?: LifeCafeVisit) =>
      scene?.showLifeCafeDrink(visit),
    getLifeBistroScene: (id: LifeBistroSceneTarget) =>
      scene?.getLifeBistroScene(id),
    showLifeBistroDrink: (visit?: LifeBistroVisit) =>
      scene?.showLifeBistroDrink(visit),
    setLifeCafeEvening: (open: boolean) => scene?.setLifeCafeEvening(open),
    showPracticeScale: (step: number) => scene?.showPracticeScale(step),
    showOrderScale: (quantity: number) => scene?.showOrderScale(quantity),
    showPackedApples: (visible: boolean) => scene?.showPackedApples(visible),
    togglePracticeLamp: () => scene?.togglePracticeLamp() ?? false,
    stationTicketAction: (action: StationTicketAction) =>
      scene?.stationTicketAction(action) ?? false,
    sitAt: (id: string) => scene?.sitAt(id) ?? false,
    standFromSeat: () => scene?.standFromSeat(),
    pilotFindSeat: () => scene?.pilotFindSeat(),
    pilotVisitGreeting: () => scene?.pilotVisitGreeting(),
    pilotGreetingNear: () => scene?.pilotGreetingNear() ?? false,
    pilotGesture: (gesture: GreetingGesture) => scene?.pilotGesture(gesture),
    pilotStand: () => scene?.pilotStand(),
    getLifeRestaurantSeat: () => scene?.getLifeRestaurantSeat(),
    refreshLifeRestaurantCompanion: () =>
      scene?.refreshLifeRestaurantCompanion() ?? false,
    isLifeRestaurantCompanionSeated: () =>
      scene?.isLifeRestaurantCompanionSeated() ?? false,
    canTalkToLifeRestaurantCompanion: () =>
      scene?.canTalkToLifeRestaurantCompanion() ?? false,
    showLifeCompanionOrder: (visible: boolean) =>
      scene?.showLifeCompanionOrder(visible),
    pilotEat: () => scene?.pilotEat(),
    pilotPlate: (dish?: RestaurantDishId | "empty" | "noodles-empty") =>
      scene?.pilotPlate(dish),
    pilotCommand: (command: "in" | "out" | "run" | "jump") =>
      scene?.pilotCommand(command),
    cancelNavigation: () => scene?.cancelNavigation(),
    marketQuestion: (entityId: string) => scene?.marketQuestion(entityId),
    takeMarketHandoff: (entityId: string) => scene?.takeMarketHandoff(entityId),
    marketEventStatus: () => scene?.marketEventStatus(),
    cancelMarketEvent: () => scene?.cancelMarketEvent() ?? false,
    answerMarketQuestion: (entityId: string, optionId: string) =>
      scene?.answerMarketQuestion(entityId, optionId),
    nearest: () => scene?.nearest(),
    destroy: () => {
      // Role and wardrobe swaps recreate the Life renderer. Retire its canvas before
      // Phaser's deferred frame cleanup to avoid two interactive surfaces.
      if (
        (hooks.actorStyle || hooks.lifeHomeWardrobePreview) &&
        game.canvas?.parentNode === parent
      )
        game.canvas.remove();
      game.destroy(true);
    },
  };
}
