import {
  marketCartoonProp,
  marketCartoonProps,
  usesMarketCartoon,
} from "./market-cartoon.ts";
import {
  loadRestaurantPilotArt,
  restaurantPilotProp,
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
import { marketFloorRaster, marketTextureNames } from "./world-art-registry.ts";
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
import {
  canStand,
  distance,
  interactionRoute,
  move,
  project,
  route,
  unproject,
  type Entity,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { avatars, type Profile } from "../../../packages/core/profile.ts";

type Hooks = {
  experience: ExperienceId;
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
  questTarget?: () => string | undefined;
  nearby?: (entity: Entity | undefined) => void;
};
type SceneWithHooks = Phaser.Scene & {
  interact: (id: string) => void;
  cancelNavigation: () => void;
  marketQuestion: ReturnType<typeof createMarketRuleEvent>["question"];
  takeMarketHandoff: ReturnType<typeof createMarketRuleEvent>["takeHandoff"];
  marketEventStatus: ReturnType<typeof createMarketRuleEvent>["status"];
  cancelMarketEvent: ReturnType<typeof createMarketRuleEvent>["cancel"];
  answerMarketQuestion: ReturnType<typeof createMarketRuleEvent>["answer"];
  nearest: () => Entity | undefined;
};
const view = (x: number, y: number) => project({ x, y });
const themes: Record<string, [string, number, number]> = {
  airport: ["#a7bfc2", 0xb5c9c5, 0xe6dfbf],
  metro: ["#92acb1", 0x99b2ac, 0xc1c8aa],
  "metro-car": ["#b3c8cf", 0x819da8, 0xd4e5e9],
  street: ["#b4c1aa", 0xa9b990, 0xddc9a5],
  hutong: ["#b8b6ad", 0xa3b28b, 0xd4bca4],
  hotel: ["#b8aa93", 0xb5ad85, 0xdfcaa4],
  "hotel-room": ["#bdcbd2", 0xa4b7c0, 0xe7e8de],
  food: ["#c0a891", 0xc1a887, 0xe6c9a1],
  market: ["#b8bf9e", 0xb1c58f, 0xe3cd93],
  shop: ["#aec9b5", 0xa8c4af, 0xdedbc0],
  park: ["#a5c4a8", 0xa3c793, 0xe3d2aa],
  palace: ["#c0aaa5", 0xc2ae8c, 0xe1c5a5],
};
const art = [
  "city-wayfinding",
  "city-ev",
  "city-signal",
  "city-kiosk",
  "city-railing",
  "city-lamp",
  "terminal",
  "train",
  "streetfront",
  "siheyuan",
  "redgate",
  "counter",
  "dining",
  "marketstall",
  "shelf",
  "luggage",
  "paper-bag",
  "tasting-card",
  "lake",
  "pagoda",
  "tree",
  "building",
  "pond",
  "fence",
  "lamp",
  "object",
  "portal",
  "npc",
  ...avatars.filter((key) => !getChibi(key)),
];
const surfaceTexture = (id: string) => "walkable-scene:" + id;
const actionable = (e: Entity) => !!e.label;
const modernProps: Record<string, string> = {
  portal: "city-wayfinding",
  object: "city-kiosk",
  fence: "city-railing",
  lamp: "city-lamp",
};
export function createGame(parent: HTMLElement, hooks: Hooks) {
  let scene!: SceneWithHooks;
  class Trip extends Phaser.Scene {
    private world!: World;
    private player!: Phaser.GameObjects.Image;
    private frameSet!: ReturnType<typeof sceneFrames>;
    private playerKey: Profile["avatar"] = "player";
    private playerBack = false;
    private walkPose = idleWalk;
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
    private sidePilot = false;
    private footTrace = false;
    private plantFeet = false;
    private carrySideSupport = false;
    private footLock = restFootLock;
    private marketLayout?: ReturnType<typeof marketFloorPosition>;

    private saveMove() {
      if (this.marketLayout) {
        this.marketLayout.move(this.point);
        hooks.move(this.point, false);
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

    private follow(screen: Point, factor = 1, delta = 0, snap = true) {
      const cam = this.cameras.main;
      const mid = cam.midPoint;
      if (this.layered) {
        const view = layerCamera(this.world, cam, screen);
        const next = followLayerCamera(mid, view, delta, snap);
        if (next.x !== mid.x || next.y !== mid.y) cam.centerOn(next.x, next.y);
        const state = this.game.canvas.dataset;
        const x = next.x.toFixed(1),
          y = next.y.toFixed(1),
          zoom = cam.zoom.toFixed(3);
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
      this.collision = registry
        ? { ...this.world, ...registry.collisionSurface() }
        : this.world;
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
      return (
        this.world.entities.find((e) => e.id === id) ??
        this.dynamicTargets.find((e) => e.id === id)
      );
    }

    private inputTargets(staticHits: WorldHit[]) {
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
      if (usesRestaurantPremiumPilot(id, search)) loadRestaurantPilotArt(this);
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
    private updateWalk(
      dx: number,
      dy: number,
      displacement: number,
      reduced: boolean,
    ) {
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
            .setScale(87 / this.player.frame.realHeight);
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
          (93 * surfaceScale(this.player.y, this.surface)) / frame.realHeight,
        );
      }
    }
    private applyPlayer() {
      const asset = getChibi(this.playerKey);
      const key = this.playerKey + (asset && this.playerBack ? "-back" : "");
      if (asset && this.textures.exists(key)) {
        this.player.setTexture(key).setOrigin(0.5, 0.97);
        this.player.setScale(87 / this.player.frame.realHeight);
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
      // eslint-disable-next-line @typescript-eslint/no-this-alias -- Phaser constructs the scene instance.
      scene = this;
      const map = worldById.get(hooks.get().world)!;
      const texture = surfaceTexture(map.id);
      const cartoonGuest = usesGuestRoomCartoon(map.id, window.location.search);
      if (cartoonGuest) this.game.canvas.dataset.guestRoomArt = "cartoon";
      else delete this.game.canvas.dataset.guestRoomArt;
      const {
        restaurant,
        hotel,
        hotelRoom,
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
      delete this.game.canvas.dataset.cameraX;
      delete this.game.canvas.dataset.cameraY;
      delete this.game.canvas.dataset.cameraZoom;
      delete this.game.canvas.dataset.playerDepth;
      delete this.game.canvas.dataset.playerPose;
      delete this.game.canvas.dataset.playerMirrored;
      this.walkPose = idleWalk;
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

      this.world = this.layered
        ? trainRoom
          ? stationTrainVestibule(map)
          : hotelRoom
            ? hotelGuestRoom(map)
            : starterStation
              ? tutorialStation(map)
              : palace
                ? palaceCourtyard(map)
                : dongcheng
                  ? dongchengStreet(map)
                  : restaurant
                    ? restaurantInterior(map)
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
                                  ? hutongLane(map)
                                  : beihai
                                    ? beihaiPark(map)
                                    : courtyard
                                      ? tutorialCourtyard(map)
                                      : polish
                                        ? designMarketFloor(map)
                                        : marketNavigation(map)
        : this.surface
          ? { ...exterior, entities: exterior.entities.filter(actionable) }
          : exterior;
      let storage: Storage | undefined;
      if (map.id === "market") {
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
      const savedPosition = this.marketLayout?.load() ?? sharedPosition;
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
        else if (beihai) paintBeihaiPark(this, this.world);
        else if (courtyard) paintTutorialCourtyard(this, this.world);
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
        (restaurant ||
          hotel ||
          hotelRoom ||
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
      for (const entity of this.world.entities) {
        if (
          (beihai && entity.id === "large-lake") ||
          (courtyard && entity.id === "pond")
        )
          continue;
        const p = this.project(
          station && entity.id === stationTrainIds.board
            ? stationTrainBoardArt
            : entity,
        );
        const look =
          entity.look && this.textures.exists(entity.look)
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
        const built = builtTrain
          ? stationTrainFurniture.image(this, entity.id, p, 0)
          : builtGuest
            ? ((cartoonGuest
                ? guestRoomCartoonImage(this, entity.id, p)
                : undefined) ??
              hotelGuestRoomFurniture.image(this, entity.id, p, 0))
            : starterStation
              ? tutorialStationFurniture.image(this, entity.id, p, 0)
              : palace
                ? palaceFurniture.image(this, entity.id, p, 0)
                : dongcheng
                  ? dongchengFurniture.image(this, entity.id, p, 0)
                  : hotel
                    ? ((cartoonHotel
                        ? hotelCartoonImage(this, entity.id, p)
                        : undefined) ??
                      hotelFurnitureImage(this, entity.id, p, fixtureHeight))
                    : restaurant
                      ? ((premiumRestaurant
                          ? restaurantPilotProp(this, entity.id, p)
                          : undefined) ??
                        diningFurniture.image(
                          this,
                          entity.id,
                          p,
                          fixtureHeight,
                        ))
                      : station
                        ? stationFurniture.image(this, entity.id, p, 0)
                        : convenience
                          ? convenienceFurniture.image(
                              this,
                              entity.id,
                              p,
                              fixtureHeight,
                            )
                          : airport
                            ? ((cartoonAirport
                                ? airportCartoonImage(this, entity.id, p)
                                : undefined) ??
                              airportFurniture.image(this, entity.id, p, 0))
                            : londonCafe
                              ? ((cartoonCafe
                                  ? londonCafeCartoonImage(this, entity.id, p)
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
                                  ? hutongFurniture.image(this, entity.id, p, 0)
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
        const sprite =
          built ??
          this.add.image(p.x, p.y - fixtureHeight, cityLook).setDepth(p.y);
        if (!built)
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
        if (built && !fixtureHeight) {
          if (builtTrain) {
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
          paintedShadow(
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
        }
        if (polish && entity.id === "sun") {
          this.game.canvas.dataset.marketVendorTexture = sprite.texture.key;
          if (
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
            palace ||
            starterStation) &&
          entity.kind === "npc"
        ) {
          attachMarketActorContact(this, sprite).update();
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
        if (actionable(entity)) {
          const bob =
            entity.kind === "npc"
              ? 67
              : entity.kind === "portal"
                ? urban
                  ? 68
                  : 83
                : 61;
          const top =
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
          const badgeRadius = npc ? 9 : portal ? 7.5 : 6;
          if (
            (!hotel &&
              !hotelRoom &&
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
          )
            this.add
              .circle(
                p.x,
                top,
                this.layered ? badgeRadius * 0.7 : badgeRadius,
                badgeColor,
              )
              .setStrokeStyle(2, 0xf8f5ee)
              .setDepth(3000);
          if (npc) {
            const speech = this.add.graphics().setDepth(3001);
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
          this.badgeAnchors.set(entity.id, { x: p.x, y: top });
          const bounds = sprite.getBounds();
          hitTargets.push({
            id: entity.id,
            ...(this.layered
              ? {
                  depth: sprite.depth,
                  opaqueAt: (at: Point) => spriteBodyOpaque(sprite, at),
                }
              : {}),
            badge: {
              x: p.x,
              y:
                (hotel ||
                  hotelRoom ||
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
          });
        }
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
      if (this.actorContact) this.playerShadow?.setAlpha(0.47);
      if (polish && this.playerShadow)
        this.game.canvas.dataset.marketContactShadow =
          this.playerShadow.texture.key;
      this.refreshDynamic();
      this.refreshMarketWalker();
      const cam = this.cameras.main;
      cam.setBackgroundColor(themes[this.world.theme || ""]?.[0] ?? "#aac6a6");
      this.fit();
      this.follow(p);
      this.scale.on("resize", this.fit, this);
      // The host can change after Phaser's window resize callback (mobile
      // rotation, breakpoint or fullscreen layout). Read the final host size.
      const resize =
        this.layered && typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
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
        resize?.disconnect();
        this.scale.off("resize", this.fit, this);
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
        if (hooks.paused() || pointer.wasTouch) return;
        const screen = cam.getWorldPoint(pointer.x, pointer.y);
        const hovered = worldHit(
          screen,
          this.inputTargets(hitTargets),
          cam.zoom,
          false,
          this.layered,
        );
        if (hovered !== this.hoveredId) {
          this.hoveredId = hovered;
          this.game.canvas.style.cursor = hovered ? "pointer" : "";
          this.refreshLabel();
        }
      });
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
        if (hooks.paused()) return;
        const screen = cam.getWorldPoint(pointer.x, pointer.y);
        const target = worldHit(
          screen,
          this.inputTargets(hitTargets),
          cam.zoom,
          pointer.wasTouch,
          this.layered,
        );
        if (target) {
          this.interact(target);
          return;
        }
        const goal = this.ground(screen);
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
      });
      this.controls = this.input.keyboard?.addKeys(
        "W,A,S,D,UP,LEFT,DOWN,RIGHT",
        false,
        false,
      ) as typeof this.controls;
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
      hooks.ready(this.marketLayout ? this.point : undefined);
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
    private fit() {
      const width = this.scale.width;
      if (this.layered) {
        const cam = this.cameras.main;
        const at = this.project(this.point);
        cam.setZoom(layerCamera(this.world, cam, at).zoom);
        this.follow(at);
        if (this.marketLayout && this.labelBox) this.refreshLabel();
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
      const zoom = Math.max(0.7, this.cameras.main.zoom);
      const scale = 1 / zoom;
      const labelY = anchor.y - 22 * scale;
      const compact = Boolean(hud) && this.scale.width <= 480;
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
      return this.world.entities
        .concat(this.dynamicTargets)
        .filter(actionable)
        .sort((a, b) => distance(a, this.point) - distance(b, this.point))[0];
    }
    cancelNavigation() {
      this.path = [];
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
      if (hooks.paused()) return;
      const e = this.entity(id);
      if (!e || !actionable(e)) return;
      this.target = id;
      this.marker.clear();
      const anchor =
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
      if (e.kind === "portal" && e.target) {
        this.marketEvent?.leave();
        const next = worldById.get(e.target)!;
        hooks.visit(
          next.id,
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
    update(_time: number, delta: number) {
      const current = hooks.get();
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
      const closest = this.nearest();
      const activeNear =
        closest && distance(closest, this.point) <= 1.35 ? closest : undefined;
      if ((activeNear?.id ?? undefined) !== this.nearEntityId) {
        this.nearEntityId = activeNear?.id;
        hooks.nearby?.(activeNear);
        this.refreshLabel();
      }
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
      const step = Math.min(delta, 40) * 0.0052;
      const past = this.point;
      if (ax || ay) {
        this.target = undefined;
        this.path = [];
        this.marker.clear();
        const d = this.surface
          ? { x: ax, y: ay * 1.38 }
          : this.layered
            ? layerUnproject({ x: ax * 31, y: ay * 22 })
            : unproject({ x: ax * 32, y: ay * 23 });
        const l = Math.max(1, Math.hypot(d.x, d.y));
        this.point = move(this.collision, this.point, {
          x: (d.x * step) / l,
          y: (d.y * step) / l,
        });
      } else if (this.path.length) {
        const next = this.path[0],
          l = distance(next, this.point);
        if (l <= Math.max(0.007, step)) {
          this.point = move(this.collision, this.point, {
            x: next.x - this.point.x,
            y: next.y - this.point.y,
          });
          this.path.shift();
        } else
          this.point = move(this.collision, this.point, {
            x: ((next.x - this.point.x) * step) / l,
            y: ((next.y - this.point.y) * step) / l,
          });
        if (distance(past, this.point) < 0.0001 && l > 0.01) this.path.shift();
        if (!this.path.length) {
          this.marker.clear();
          if (this.target) {
            const target = this.entity(this.target);
            // Broad furniture and exterior buildings may have safe approaches
            // beyond the legacy radius around the center of their sprite.
            const authoredApproach =
              this.world.id === "dongcheng" ||
              this.world.id === "hotel-guest-room" ||
              this.world.id === stationTrainIds.room ||
              (this.world.id === stationTrainIds.platform &&
                this.target === stationTrainIds.board) ||
              (this.world.id === "hotel" && this.target === "to-guest-room")
                ? this.world.navigation?.approaches[this.target]
                : undefined;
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
        .setPosition(p.x + this.footLock.offset, p.y + bob)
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
    scale: { mode: Phaser.Scale.RESIZE },
    transparent: false,
    banner: false,
    fps: { target: 60 },
    render: { antialias: true },
  });
  return {
    interact: (id: string) => scene?.interact(id),
    cancelNavigation: () => scene?.cancelNavigation(),
    marketQuestion: (entityId: string) => scene?.marketQuestion(entityId),
    takeMarketHandoff: (entityId: string) => scene?.takeMarketHandoff(entityId),
    marketEventStatus: () => scene?.marketEventStatus(),
    cancelMarketEvent: () => scene?.cancelMarketEvent() ?? false,
    answerMarketQuestion: (entityId: string, optionId: string) =>
      scene?.answerMarketQuestion(entityId, optionId),
    nearest: () => scene?.nearest(),
    destroy: () => game.destroy(true),
  };
}
