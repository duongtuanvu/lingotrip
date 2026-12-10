import Phaser from "phaser";
import {
  createDistanceClock,
  walkDirection,
  type WalkDirection,
} from "./distance-clock.ts";
import {
  canStand,
  distance,
  move,
  project,
  route,
  unproject,
  type Point,
} from "../../packages/core/world.ts";
import {
  palettes,
  previewCamera,
  roomGeometry,
  rooms,
  type RoomId,
  type StyleId,
} from "./rooms.ts";
import { createPreviewSprite, queuePreviewPack } from "./textures.ts";
import {
  drawApartmentFloor,
  drawApartmentShell,
  drawApartmentProp,
} from "./apartment-art.ts";
import {
  drawStreet,
  drawStreetShell,
  drawStreetProp,
  streetShadow,
} from "./street-art.ts";
import {
  drawCafeFloor,
  drawCafeWalls,
  drawCafeProp,
  drawCafeGroundShadow,
} from "./cafe-art.ts";
import {
  composeDialogueCenter,
  fitWithinScene,
  followCenter,
} from "./camera-controls.ts";
import {
  drawWorkplaceFloor,
  drawWorkplaceShell,
  drawWorkplaceProp,
} from "./workplace-art.ts";
import { drawStoreFloor, drawStoreProp } from "./store-art.ts";
import {
  dockFacingSofa,
  seatedPose,
  sitMotion,
  sofaDock,
  sofaFootprint,
  sofaFrameHeight,
  sofaPose,
  sofaPosePivot,
  sofaShadow,
  standMotion,
} from "./sofa-motion.ts";
import {
  parcelArtHeight,
  parcelApproach,
  parcelFrames,
  parcelHeightProjection,
  parcelModes,
  parcelPathAllows,
  parcelPose,
  parcelRoot,
  parcelStudyCollision,
  parcelStudyOrigin,
} from "./parcel-study.ts";
import { attendantTalkId, mountAttendantTalk } from "./attendant-talk.ts";
import { mountPhonePreview } from "./phone-preview.ts";
import { deskActionLength, deskComposition, deskPose } from "./desk-action.ts";
import "./style.css";
import { mountInteractionDock } from "./interaction-dock.ts";
import { attendant } from "./workplace-attendant.ts";
import {
  drawAnnexFloor,
  drawAnnexShell,
  drawAnnexPortal,
} from "./apartment-annex-art.ts";

import { drawRestaurantFloor, drawRestaurantShell } from "./restaurant-art.ts";
import {
  laneClear,
  laneEnd,
  laneLength,
  laneStart,
  runHeight,
  runFloorContact,
  sampleRun,
  studyMetersPerSecond,
  walkStudyStride,
} from "./run-study.ts";
import { drawParkFloor, drawParkShell } from "./park-art.ts";
import { drawMetroFloor, drawMetroShell } from "./metro-art.ts";
import { platformSprites } from "./metro-room.ts";

import { mountStreetStroller } from "./street-stroller.ts";

const streetMotion =
  document.querySelector<HTMLSelectElement>("#street-motion")!;
const streetMotionControl = document.querySelector<HTMLElement>(
  "#street-motion-control",
)!;
const worldHost = document.querySelector<HTMLDivElement>("#world")!;
const restaurantExperiment =
  new URLSearchParams(location.search).get("restaurant-study") === "1";
const runExperiment =
  new URLSearchParams(location.search).get("run-study") === "1";
type LaneMode = "walk" | "run";
const parkExperiment =
  new URLSearchParams(location.search).get("park-study") === "1";
const metroExperiment =
  new URLSearchParams(location.search).get("metro-study") === "1";
const sofaExperiment =
  new URLSearchParams(location.search).get("sofa-study") === "1";
const dialoguePortrait = matchMedia(
  "(max-width: 38rem) and (orientation: portrait)",
);
let dialogueTop: number | undefined;
const talkExperiment =
  new URLSearchParams(location.search).get("talk-study") === "1";
const phoneExperiment =
  new URLSearchParams(location.search).get("phone-study") === "1";
const parcelExperiment =
  new URLSearchParams(location.search).get("parcel-study") === "1";
type ParcelPhase =
  | "approach"
  | "pickup"
  | "holding"
  | "carry"
  | "carried"
  | "lowerAtOrigin";
const interactionDock = mountInteractionDock(
  worldHost,
  (top) => {
    dialogueTop = top;
    if (dialoguePortrait.matches && game.scene.isActive("visual-lab"))
      (game.scene.getScene("visual-lab") as LabScene).configureCamera();
  },
  (id) => {
    if (game.scene.isActive("visual-lab"))
      (game.scene.getScene("visual-lab") as LabScene).attendantDialogue(id);
  },
);
dialoguePortrait.addEventListener("change", () => {
  if (game.scene.isActive("visual-lab"))
    (game.scene.getScene("visual-lab") as LabScene).configureCamera();
});
const roomControl = document.querySelector<HTMLSelectElement>("#room")!;
const styleControl = document.querySelector<HTMLSelectElement>("#style")!;
const lightingControl = document.querySelector<HTMLSelectElement>("#lighting")!;
const reset = document.querySelector<HTMLButtonElement>("#reset")!;
const zoomControl = document.querySelector<HTMLSelectElement>("#camera-zoom")!;
const followControl =
  document.querySelector<HTMLSelectElement>("#camera-follow")!;
const reduceCamera = matchMedia("(prefers-reduced-motion: reduce)");
const message = document.querySelector<HTMLElement>("#interaction")!;
const artStatus = document.querySelector<HTMLElement>("#art-status")!;
const actions = document.querySelector<HTMLDivElement>("#object-actions")!;

for (const room of Object.values(rooms))
  if (
    (room.id !== "metro" || metroExperiment) &&
    (room.id !== "park" || parkExperiment) &&
    (room.id !== "restaurant" || restaurantExperiment)
  )
    roomControl.add(new Option(room.label, room.id));
for (const [id, palette] of Object.entries(palettes))
  styleControl.add(new Option(palette.label, id));

let roomId: RoomId = restaurantExperiment
  ? "restaurant"
  : parkExperiment
    ? "park"
    : metroExperiment
      ? "metro"
      : "street";
let styleId: StyleId =
  restaurantExperiment || parkExperiment || metroExperiment
    ? "premium"
    : "cozy";
let position: Point = { ...rooms[roomId].spawn };
roomControl.value = roomId;
styleControl.value = styleId;
type Prop = (typeof rooms)[RoomId]["props"][number];
const heldKeys = new Set<string>();
const directions: Record<string, Point> = {
  ArrowUp: { x: -1, y: -1 },
  ArrowDown: { x: 1, y: 1 },
  ArrowLeft: { x: -1, y: 1 },
  ArrowRight: { x: 1, y: -1 },
};

worldHost.addEventListener("keydown", (event) => {
  if (!Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  heldKeys.add(event.key);
});
worldHost.addEventListener("keyup", (event) => heldKeys.delete(event.key));
worldHost.addEventListener("blur", () => heldKeys.clear());
window.addEventListener("blur", () => heldKeys.clear());
reset.addEventListener("click", () =>
  switchRoom(roomId, "Đã về điểm bắt đầu."),
);
roomControl.addEventListener("change", () => {
  const value = roomControl.value;
  if (Object.hasOwn(rooms, value)) switchRoom(value as RoomId);
});
styleControl.addEventListener("change", () => {
  const value = styleControl.value;
  if (!Object.hasOwn(palettes, value)) return;
  styleId = value as StyleId;
  launchScene();
});
lightingControl.addEventListener("change", () => {
  if (game.scene.isActive("visual-lab"))
    (game.scene.getScene("visual-lab") as LabScene).applyLighting();
});

for (const control of [zoomControl, followControl]) {
  control.addEventListener("change", () => {
    if (game.scene.isActive("visual-lab"))
      (game.scene.getScene("visual-lab") as LabScene).configureCamera();
  });
}

function switchRoom(
  id: RoomId,
  notice = `Bạn đã đến ${rooms[id].label}.`,
  arrival?: Point,
) {
  interactionDock.close();
  const room = rooms[id];
  roomId = id;
  position = {
    ...(arrival && canStand(roomGeometry(room), arrival)
      ? arrival
      : room.spawn),
  };
  roomControl.value = roomId;
  message.textContent = notice;
  launchScene();
}

function launchScene() {
  interactionDock.close();
  worldHost.dataset.ready = "false";
  if (!game.scene.isActive("visual-lab")) return;
  heldKeys.clear();
  game.scene.stop("visual-lab");
  game.scene.start("visual-lab");
}

function fill(
  g: Phaser.GameObjects.Graphics,
  p: Point[],
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(p, true);
}

// The same geometry drives screen projection, obstacle footprints and picking
// regardless of paint style, preview sprites, lighting or viewport size.
class LabScene extends Phaser.Scene {
  private palette = palettes.cozy as (typeof palettes)[StyleId];
  private world = roomGeometry(rooms.street);
  private props: Prop[] = [];

  private waypoints: Point[] = [];
  private targetProp: Prop | undefined;
  private actor!: Phaser.GameObjects.Container;
  private actorSprite?: ReturnType<typeof createPreviewSprite>;
  private sofaDockArt?: ReturnType<typeof createPreviewSprite>;
  private sofaSitArt?: ReturnType<typeof createPreviewSprite>;
  private sofaActive?: "approach" | "sitting" | "seated" | "standing";
  private sofaElapsed = 0;
  private sofaRestPose = false;
  private sofaButton?: HTMLButtonElement;
  private runPoseArt?: ReturnType<typeof createPreviewSprite>;
  private walkPoseArt?: ReturnType<typeof createPreviewSprite>;
  private laneState?: { mode: LaneMode; phase: "approach" | "move" };
  private laneControls: HTMLButtonElement[] = [];
  private attendantTalk?: ReturnType<typeof mountAttendantTalk>;
  private phonePreview?: ReturnType<typeof mountPhonePreview>;
  private parcelActor?: ReturnType<typeof createPreviewSprite>;
  private parcelBox?: ReturnType<typeof createPreviewSprite>;
  private parcelGrip?: ReturnType<typeof createPreviewSprite>;
  private parcelButton?: HTMLButtonElement;
  private parcelPhase?: ParcelPhase;
  private parcelTime = 0;
  private parcelIdle = false;
  private deskWork?: ReturnType<typeof createPreviewSprite>;
  private deskIdle?: ReturnType<typeof createPreviewSprite>;
  private deskFeet?: Point;
  private deskPending = false;
  private deskTime?: number;
  private walkingSprite?: ReturnType<typeof createPreviewSprite>;
  private readonly directedWalk = new Map<
    WalkDirection,
    NonNullable<ReturnType<typeof createPreviewSprite>>
  >();
  private readonly distanceClock = createDistanceClock({
    strideWorldUnits: 0.8,
    frameCount: 6,
    maxContinuousStep: 0.3,
  });
  private distanceFrame = this.distanceClock.reset();
  private renderedProps: string[] = [];
  private shadow!: Phaser.GameObjects.Ellipse;
  private overlay!: Phaser.GameObjects.Graphics;
  private woodDoor?: Phaser.GameObjects.Sprite;
  private doorOpening = false;
  private center: Point = { x: 0, y: 0 };
  private loadedRoom?: RoomId;
  private loadedStyle?: StyleId;
  private streetStroller?: ReturnType<typeof mountStreetStroller>;
  private initialized = false;
  private textureAssets = new Map<string, never>() as ReturnType<
    typeof queuePreviewPack
  >;

  constructor() {
    super("visual-lab");
  }

  preload() {
    this.initialized = false;
    this.loadedRoom = roomId;
    this.loadedStyle = styleId;
    const required = new Set([
      "adult-player",
      "adult-player-walk",
      ...["ne", "nw", "se", "sw"].map(
        (direction) => `adult-player-walk-${direction}`,
      ),
      ...rooms[roomId].props.flatMap((item) => [
        item.assetId,
        ...(item.attachments ?? []).map((asset) => asset.assetId),
      ]),
    ]);
    if (roomId === "workplace" && styleId === "premium") {
      required.add("workplace-desk-action");
      required.add("workplace-desk-idle");
      required.add(attendant.assetId);
    }
    if (styleId === "premium" && roomId === "apartment")
      required.add("lab-door-open-wood");
    this.textureAssets = queuePreviewPack(this, styleId, required);
    if (talkExperiment && roomId === "workplace" && styleId === "premium") {
      for (const [id, asset] of queuePreviewPack(this, "talk-study"))
        this.textureAssets.set(id, asset);
    }
    if (phoneExperiment && roomId === "workplace" && styleId === "premium") {
      for (const [id, asset] of queuePreviewPack(this, "phone-study"))
        this.textureAssets.set(id, asset);
    }
    if (parcelExperiment && roomId === "workplace" && styleId === "premium") {
      for (const [id, asset] of queuePreviewPack(this, "parcel-study"))
        this.textureAssets.set(id, asset);
    }
    if (sofaExperiment && roomId === "apartment" && styleId === "premium") {
      for (const [id, asset] of queuePreviewPack(this, "sofa-study"))
        this.textureAssets.set(id, asset);
    }
    if (roomId === "restaurant") {
      for (const [id, asset] of queuePreviewPack(this, "restaurant"))
        this.textureAssets.set(id, asset);
    }
    if (runExperiment && roomId === "park" && styleId === "premium") {
      for (const [id, asset] of queuePreviewPack(this, "run-study"))
        this.textureAssets.set(id, asset);
    }
    if (roomId === "park") {
      for (const [id, asset] of queuePreviewPack(this, "park"))
        this.textureAssets.set(id, asset);
    }
    if (roomId === "metro") {
      for (const [id, asset] of queuePreviewPack(this, "metro"))
        this.textureAssets.set(id, asset);
    }
    if (roomId === "street") {
      for (const [id, asset] of queuePreviewPack(this, "street-stroller"))
        this.textureAssets.set(id, asset);
    }
    if (roomId === "annex") {
      for (const [id, texture] of queuePreviewPack(this, "annex"))
        this.textureAssets.set(id, texture);
    }
  }

  create() {
    if (this.loadedRoom !== roomId || this.loadedStyle !== styleId) {
      // A setting changed after Phaser queued the last room's assets. Finish
      // that load, then start only the current request without drawing a
      // scene assembled from the wrong textures.
      this.game.events.once(Phaser.Core.Events.POST_STEP, () => {
        if (this.sys.isActive()) launchScene();
      });
      return;
    }
    const room = rooms[roomId];
    this.props =
      roomId === "workplace" && this.textureAssets.has(attendant.assetId)
        ? [...room.props, attendant]
        : room.props;
    if (
      this.textureAssets.has("apartment-sofa-calibrated") &&
      this.textureAssets.has("adult-sofa-dock") &&
      this.textureAssets.has("adult-sofa-sit")
    ) {
      this.props = this.props.map((prop) =>
        prop.id === "flat-sofa"
          ? {
              ...prop,
              assetId: "apartment-sofa-calibrated",
              footprint: sofaFootprint,
              artHeight: sofaFrameHeight,
            }
          : prop,
      );
    }
    this.world = roomGeometry({ ...room, props: this.props });
    this.parcelActor = undefined;
    this.parcelBox = undefined;
    this.parcelGrip = undefined;
    this.parcelButton = undefined;
    this.parcelPhase = undefined;
    this.parcelIdle = false;
    delete worldHost.dataset.parcelPhase;
    delete worldHost.dataset.parcelFrame;
    delete worldHost.dataset.parcelContact;

    this.sofaDockArt = undefined;
    this.sofaSitArt = undefined;
    this.sofaActive = undefined;
    this.sofaButton = undefined;
    this.sofaRestPose = false;
    delete worldHost.dataset.sofaAction;
    delete worldHost.dataset.sofaFrame;
    this.palette = palettes[styleId];
    this.waypoints = [];
    this.targetProp = undefined;
    this.actorSprite = undefined;
    this.deskWork = undefined;
    this.deskIdle = undefined;
    this.deskFeet = undefined;
    this.deskPending = false;
    this.deskTime = undefined;
    this.walkingSprite = undefined;
    this.directedWalk.clear();
    this.distanceFrame = this.distanceClock.reset();
    delete worldHost.dataset.movementFrame;
    delete worldHost.dataset.movementArt;
    this.renderedProps = [];
    this.woodDoor = undefined;
    this.doorOpening = false;
    delete worldHost.dataset.doorFrame;

    const floor = this.add.graphics().setDepth(-100);
    if (roomId === "apartment") {
      drawApartmentFloor(floor, rooms.apartment, this.palette);
      drawApartmentShell(
        this.add.graphics().setDepth(-95),
        rooms.apartment,
        this.palette,
      );
    } else if (roomId === "annex") {
      drawAnnexFloor(floor, rooms.annex, this.palette);
      drawAnnexShell(
        this.add.graphics().setDepth(-95),
        rooms.annex,
        this.palette,
      );
    } else if (roomId === "restaurant") {
      drawRestaurantFloor(floor, this.palette);
      drawRestaurantShell(this.add.graphics().setDepth(-95), this.palette);
    } else if (roomId === "park") {
      drawParkFloor(floor, this.palette);
      drawParkShell(this.add.graphics().setDepth(-95));
    } else if (roomId === "metro") {
      drawMetroFloor(floor, rooms.metro, this.palette);
      drawMetroShell(this.add.graphics().setDepth(-95), this.palette);
      for (const tile of platformSprites) {
        const base = project(tile);
        const platform = createPreviewSprite(
          this,
          this.textureAssets,
          "metro-platform-edge",
          base.x,
          base.y + tile.rootDownPx,
          tile.artHeight,
        );
        if (platform) platform.sprite.setDepth(-98);
      }
      if (this.textureAssets.has("metro-platform-edge"))
        this.renderedProps.push("metro-platform-edge");
    } else if (roomId === "workplace") {
      drawWorkplaceFloor(floor, rooms.workplace, this.palette);
      drawWorkplaceShell(
        this.add.graphics().setDepth(-95),
        rooms.workplace,
        this.palette,
      );
    } else if (roomId === "cafe") {
      drawCafeFloor(floor, rooms.cafe, styleId, this.palette);
      drawCafeWalls(
        this.add.graphics().setDepth(-95),
        rooms.cafe,
        styleId,
        this.palette,
      );
    } else if (roomId === "store") {
      drawStoreFloor(
        floor,
        this.add.graphics().setDepth(-95),
        rooms.store,
        styleId,
        this.palette,
      );
    } else {
      drawStreet(floor, rooms.street, styleId, this.palette);
      drawStreetShell(
        this.add.graphics().setDepth(-94),
        rooms.street,
        this.palette,
      );
    }
    for (const prop of this.props) this.addProp(prop);
    this.overlay = this.add.graphics().setDepth(9999);
    this.shadow = this.add.ellipse(0, 0, 34, 12, 0x161619, 0.38).setDepth(-90);
    this.actor = this.add.container(0, 0);
    const matchedDirections = ["ne", "nw", "se", "sw"] as const;
    const hasDirectionalAtlas = matchedDirections.every((direction) =>
      this.textureAssets.has(`adult-player-walk-${direction}`),
    );
    // Preserve the contact model's pixel-to-world scale from the D04 trial.
    const walkingFrameHeight = 304 / 2.478788;
    const actorHeight =
      this.textureAssets.has("apartment-sofa-calibrated") ||
      this.textureAssets.has("study-adult-parcel-carry")
        ? sofaFrameHeight
        : hasDirectionalAtlas
          ? walkingFrameHeight * (2.62 / 2.71)
          : roomId === "street"
            ? 82
            : 107;
    this.actorSprite = createPreviewSprite(
      this,
      this.textureAssets,
      "adult-player",
      0,
      0,
      actorHeight,
    );
    if (this.actorSprite) {
      this.actor.add(this.actorSprite.sprite);
      this.walkingSprite = createPreviewSprite(
        this,
        this.textureAssets,
        "adult-player-walk",
        0,
        0,
        actorHeight,
      );
      if (this.walkingSprite)
        this.actor.add(this.walkingSprite.sprite.setVisible(false));
      if (hasDirectionalAtlas) {
        for (const direction of matchedDirections) {
          const entry = createPreviewSprite(
            this,
            this.textureAssets,
            `adult-player-walk-${direction}`,
            0,
            0,
            walkingFrameHeight,
          );
          if (entry) {
            this.directedWalk.set(direction, entry);
            this.actor.add(entry.sprite.setVisible(false));
          }
        }
      }
    } else {
      // Deliberately recognizable as a geometry marker, never final art.
      this.actor.add([
        this.add
          .rectangle(0, -25, 23, 34, this.palette.actor)
          .setStrokeStyle(2, 0xffffff),
        this.add
          .circle(0, -52, 14, 0xe4b891)
          .setStrokeStyle(2, this.palette.backdrop),
        this.add.rectangle(-5, -4, 6, 8, 0x253043),
        this.add.rectangle(5, -4, 6, 8, 0x253043),
      ]);
    }

    this.configureCamera();
    const desk = this.props.find((prop) => prop.workplaceKind === "desk");
    if (desk?.visualAnchor && roomId === "workplace" && styleId === "premium") {
      const composed = deskComposition(desk.visualAnchor);
      this.deskWork = createPreviewSprite(
        this,
        this.textureAssets,
        "workplace-desk-action",
        0,
        0,
        composed.torsoHeight,
      );
      this.deskIdle = createPreviewSprite(
        this,
        this.textureAssets,
        "workplace-desk-idle",
        0,
        0,
        composed.torsoHeight,
      );
      if (
        this.deskWork &&
        this.deskIdle &&
        canStand(this.world, composed.feet)
      ) {
        this.deskFeet = composed.feet;
        this.actor.add([
          this.deskWork.sprite.setVisible(false),
          this.deskIdle.sprite.setVisible(false),
        ]);
      } else {
        this.deskWork?.sprite.destroy();
        this.deskIdle?.sprite.destroy();
        this.deskWork = undefined;
        this.deskIdle = undefined;
      }
    }
    if (
      this.textureAssets.has("apartment-sofa-calibrated") &&
      canStand(this.world, sofaDock)
    ) {
      this.sofaDockArt = createPreviewSprite(
        this,
        this.textureAssets,
        "adult-sofa-dock",
        0,
        0,
        sofaFrameHeight,
      );
      this.sofaSitArt = createPreviewSprite(
        this,
        this.textureAssets,
        "adult-sofa-sit",
        0,
        0,
        sofaFrameHeight,
      );
      this.sofaDockArt?.sprite.setVisible(false);
      this.sofaSitArt?.sprite.setVisible(false);
    }
    if (this.textureAssets.has("study-small-kraft-parcel"))
      this.prepareParcel();
    this.laneState = undefined;
    this.runPoseArt = undefined;
    this.walkPoseArt = undefined;
    this.laneControls = [];
    delete worldHost.dataset.lanePhase;
    delete worldHost.dataset.laneMode;
    delete worldHost.dataset.laneFrame;
    delete worldHost.dataset.laneResult;
    if (this.textureAssets.has("study-adult-run-sw") && laneClear(this.world)) {
      this.runPoseArt = createPreviewSprite(
        this,
        this.textureAssets,
        "study-adult-run-sw",
        0,
        0,
        runHeight,
      );
      this.walkPoseArt = createPreviewSprite(
        this,
        this.textureAssets,
        "adult-player-walk-sw",
        0,
        0,
        runHeight,
      );
      if (this.runPoseArt && this.walkPoseArt) {
        this.runPoseArt.sprite.setVisible(false);
        this.walkPoseArt.sprite.setVisible(false);
        const guide = this.add.graphics().setDepth(-89);
        const start = project(laneStart),
          end = project(laneEnd);
        guide.lineStyle(2.1, 0xcd9c52, 0.76);
        for (let i = 0; i < 9; i++) {
          const at = (v: number) =>
            new Phaser.Math.Vector2(
              Phaser.Math.Linear(start.x, end.x, v),
              Phaser.Math.Linear(start.y, end.y, v),
            );
          guide.strokePoints([at(i / 9), at((i + 0.55) / 9)]);
        }
        guide.strokeCircle(start.x, start.y, 4.6);
        guide.strokeCircle(end.x, end.y, 4.6);
      } else {
        this.runPoseArt?.sprite.destroy();
        this.walkPoseArt?.sprite.destroy();
        this.runPoseArt = this.walkPoseArt = undefined;
      }
    }
    this.placeActor();
    this.phonePreview = mountPhonePreview(this, this.textureAssets, worldHost, {
      allowed: () =>
        !this.parcelPhase &&
        !this.sofaActive &&
        !this.doorOpening &&
        !this.deskPending &&
        this.deskTime === undefined &&
        !this.targetProp &&
        !this.waypoints.length &&
        !heldKeys.size &&
        canStand(this.world, position),
      reduced: () => reduceCamera.matches,
      position: () => position,
      enter: () => {
        interactionDock.close();
        heldKeys.clear();
        this.actorSprite?.sprite.setVisible(false);
        this.walkingSprite?.sprite.setVisible(false);
        this.parcelActor?.sprite.setVisible(false);
        this.parcelGrip?.sprite.setVisible(false);
        this.parcelIdle = false;
        delete worldHost.dataset.parcelFrame;
        for (const item of this.directedWalk.values())
          item.sprite.setVisible(false);
        const feet = project({ x: position.x, y: position.y + 0.154 });
        this.shadow.setPosition(feet.x, feet.y);
        delete worldHost.dataset.movementArt;
        delete worldHost.dataset.movementFrame;
        message.textContent =
          "Bạn đang xem điện thoại mẫu. Không có thông tin cá nhân trên màn hình.";
      },
      exit: () => {
        heldKeys.clear();
        this.actorSprite?.sprite.setVisible(true);
        this.placeActor();
        message.textContent = "Bạn đã hạ điện thoại mẫu và có thể đi tiếp.";
      },
    });
    this.streetStroller =
      roomId === "street"
        ? mountStreetStroller(this, this.world, this.textureAssets, worldHost)
        : undefined;
    streetMotionControl.hidden = !this.streetStroller;
    this.applyLighting();
    this.renderActionButtons();

    this.input.on("pointerdown", this.onFloorPointer, this);
    this.scale.on("resize", this.configureCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.laneState = undefined;
      delete worldHost.dataset.lanePhase;
      delete worldHost.dataset.laneMode;
      delete worldHost.dataset.laneFrame;
      this.attendantTalk?.dispose();
      this.attendantTalk = undefined;
      this.phonePreview?.dispose();
      this.phonePreview = undefined;
      this.streetStroller?.dispose();
      this.streetStroller = undefined;
      streetMotionControl.hidden = true;
      this.stopDeskAction();
      this.input.off("pointerdown", this.onFloorPointer, this);
      this.scale.off("resize", this.configureCamera, this);
    });

    artStatus.textContent =
      roomId === "restaurant"
        ? "Xem bàn ăn, ghế và quầy phục vụ; nhà hàng thử nghiệm không nhận gọi món hay thanh toán."
        : roomId === "park"
          ? "Hãy đi theo lối lát đá quanh bồn cây để khám phá ghế dài, bồn hoa và đèn đọc sách."
          : roomId === "metro"
            ? "Bạn có thể xem máy bán vé, đi vòng qua cổng đang đóng và đến gần dải gờ nổi. Ga thử nghiệm không bán vé hoặc đón tàu."
            : roomId === "annex"
              ? "Khu căn hộ dùng bốn vật dụng có mô hình riêng. Đây là bố cục xem thử."
              : roomId === "store"
                ? "Cửa hàng chỉ thử bố cục, lối đi và điểm tương tác; chưa có mua bán."
                : roomId === "cafe"
                  ? "Nội thất dùng hình vẽ thử nghiệm và tài nguyên mẫu để kiểm tra lối đi; chưa duyệt đồ họa."
                  : this.textureAssets.size > 0
                    ? "Đang dùng các tài nguyên đã đóng gói cục bộ. Vật thể chưa có tài nguyên dùng khối thử; chưa duyệt art."
                    : "Tài nguyên khối mẫu chỉ dành cho kiểm tra kỹ thuật.";
    worldHost.dataset.renderedAssets = [
      ...(this.actorSprite ? [this.actorSprite.asset.id] : []),
      ...this.renderedProps,
    ].join(",");
    if (!performance.getEntriesByName("visual-lab:ready").length)
      performance.mark("visual-lab:ready");
    worldHost.dataset.room = roomId;
    worldHost.dataset.floorplan =
      roomId === "restaurant"
        ? "restaurant-dining-art-v1"
        : roomId === "park"
          ? "park-courtyard-art-v1"
          : roomId === "metro"
            ? "metro-station-art-v1"
            : roomId === "apartment"
              ? "apartment-cutaway-v2"
              : roomId === "annex"
                ? "apartment-annex-v1"
                : roomId === "workplace"
                  ? "workplace-logistics-v1"
                  : roomId === "cafe"
                    ? "cafe-shop-floorplan-v1"
                    : roomId === "store"
                      ? "store-aisle-floorplan-v1"
                      : "street-sidewalk-v2";
    worldHost.dataset.style = styleId;
    this.initialized = true;
    worldHost.dataset.ready = "true";
  }

  configureCamera() {
    this.updateCamera(0, true);
    this.applyLighting();
  }

  private updateCamera(delta: number, snap = false) {
    const camera = this.cameras.main;
    const room = rooms[roomId];
    const base = previewCamera(room, camera.width, camera.height);
    const mode = followControl.value === "on";
    const factor =
      zoomControl.value === "1.5"
        ? 1.5
        : zoomControl.value === "1.25"
          ? 1.25
          : 1;
    const zoom = base.zoom * factor;
    let target = { x: base.x, y: base.y, zoom };
    if (mode) {
      const p = project(position);
      target = fitWithinScene(
        p,
        {
          left: -32 * room.height - 36,
          right: 32 * room.width + 36,
          top: -118,
          bottom: 16 * (room.width + room.height) + 36,
        },
        camera,
        zoom,
      );
    }
    const composed =
      dialoguePortrait.matches &&
      dialogueTop !== undefined &&
      roomId === "workplace"
        ? composeDialogueCenter(
            target,
            [project(position), project(attendant.visualAnchor)],
            camera,
            dialogueTop,
          )
        : undefined;
    if (composed) target = composed;
    this.center = mode
      ? followCenter(this.center, target, delta, snap || reduceCamera.matches)
      : target;
    camera.setZoom(zoom).centerOn(this.center.x, this.center.y);
    worldHost.dataset.camera = `${this.center.x.toFixed(2)},${this.center.y.toFixed(2)}`;
    worldHost.dataset.cameraZoom = zoom.toFixed(3);
    worldHost.dataset.cameraFollow = mode ? "on" : "off";
    if (composed) worldHost.dataset.dialogueCamera = "framed";
    else delete worldHost.dataset.dialogueCamera;
  }

  applyLighting() {
    if (!this.overlay) return;
    const evening = lightingControl.value === "evening";
    this.cameras.main.setBackgroundColor(
      evening ? 0x121a35 : this.palette.backdrop,
    );
    this.overlay.clear();
    if (evening) {
      this.overlay.fillStyle(0x203258, 0.36).fillRect(-2600, -1400, 5200, 2800);
    }
    worldHost.dataset.lighting = evening ? "evening" : "day";
  }

  attendantDialogue(id?: string) {
    if (id === attendant.id) this.attendantTalk?.cue();
    else this.attendantTalk?.close();
  }

  private addProp(prop: Prop) {
    const { left, top, right, bottom } = prop.footprint;
    const [a, b, c, d] = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ].map(project);
    const raised = [a, b, c, d].map((p) => ({ x: p.x, y: p.y - prop.height }));
    const anchor = project(
      prop.visualAnchor ?? { x: (left + right) / 2, y: bottom },
    );
    const depth = c.y;
    const edgeInspector = prop.silhouette === "metro-edge-inspection";
    const art = edgeInspector
      ? undefined
      : createPreviewSprite(
          this,
          this.textureAssets,
          prop.id === "flat-door" &&
            this.textureAssets.has("lab-door-open-wood")
            ? "lab-door-open-wood"
            : prop.assetId,
          anchor.x,
          anchor.y,
          prop.artHeight ?? prop.height * 1.25,
        );
    const ground = this.add.graphics().setDepth(-89);
    if (roomId !== "cafe" && !edgeInspector) {
      fill(
        ground,
        roomId === "street"
          ? streetShadow(prop.footprint)
          : [a, b, c, d].map(({ x, y }) => ({ x: x + 2, y: y + 2 })),
        0x252744,
        0.25,
      );
    }

    const marker = this.add.graphics().setDepth(depth);
    if (art) {
      if (roomId === "cafe") drawCafeGroundShadow(ground, prop.footprint);
      art.sprite.setDepth(depth);
      const talk = this.textureAssets.get(attendantTalkId);
      if (prop.id === attendant.id && talk && this.textures.exists(talk.key)) {
        this.attendantTalk = mountAttendantTalk(
          art.sprite,
          talk.key,
          worldHost,
          () => reduceCamera.matches,
        );
      }
      if (art.asset.id === "lab-door-open-wood") {
        this.woodDoor = art.sprite.setFrame(0);
        worldHost.dataset.doorFrame = "0";
      }
      this.renderedProps.push(prop.assetId);
      for (const attachment of prop.attachments ?? []) {
        const at = project(attachment.point);
        const layer = createPreviewSprite(
          this,
          this.textureAssets,
          attachment.assetId,
          at.x,
          at.y - attachment.z,
          attachment.artHeight,
        );
        if (!layer) continue;
        layer.sprite.setDepth(depth + 0.02);
        this.renderedProps.push(attachment.assetId);
      }
    } else if (
      !edgeInspector &&
      !drawAnnexPortal(marker, prop, this.palette) &&
      !drawApartmentProp(marker, prop, this.palette) &&
      !drawStreetProp(marker, prop, this.palette) &&
      !drawCafeProp(marker, ground, prop, styleId) &&
      !drawWorkplaceProp(marker, prop, this.palette) &&
      !drawStoreProp(marker, prop, styleId)
    ) {
      fill(marker, [b, c, raised[2], raised[1]], this.palette.front);
      fill(marker, [c, d, raised[3], raised[2]], this.palette.side);
      fill(marker, raised, prop.exit ? this.palette.wall : this.palette.top);
      marker.lineStyle(1, 0x242e45, 0.5).strokePoints(raised, true);
    }
    // Fixed geometry-derived hit area: swapping palettes/assets cannot move it.
    // Narrow the tower's hotspot to the real doorway without changing collision.
    const frame = prop.interactionFrame;
    const framePoints = frame
      ? [
          { x: frame.footprint.left, y: frame.footprint.top },
          { x: frame.footprint.right, y: frame.footprint.top },
          { x: frame.footprint.right, y: frame.footprint.bottom },
          { x: frame.footprint.left, y: frame.footprint.bottom },
        ].map(project)
      : [a, b, c, d];
    const [fa, fb, fc, fd] = framePoints;
    const raise = (p: Point) => ({
      x: p.x,
      y: p.y - (frame?.height ?? prop.height),
    });
    const polygon = new Phaser.Geom.Polygon([
      raise(fa),
      raise(fb),
      fb,
      fc,
      fd,
      raise(fd),
    ]);
    const hit = this.add.graphics().setDepth(depth + 0.05);
    hit.setInteractive(polygon, Phaser.Geom.Polygon.Contains);
    hit.on(
      "pointerdown",
      (
        _pointer: Phaser.Input.Pointer,
        _x: number,
        _y: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        worldHost.focus({ preventScroll: true });
        if (
          prop.workplaceKind === "desk" &&
          this.deskFeet &&
          (distance(position, prop.approach) < 0.2 ||
            distance(position, this.deskFeet) < 0.2)
        )
          this.requestDeskAction();
        else this.routeToProp(prop);
      },
    );
  }

  private renderActionButtons() {
    actions.replaceChildren();
    if (this.deskFeet) {
      const work = document.createElement("button");
      work.type = "button";
      work.textContent = "Thử gõ bàn phím tại bàn điều phối";
      work.addEventListener("click", () => this.requestDeskAction());
      actions.append(work);
    }
    if (this.sofaDockArt && this.sofaSitArt) {
      const sofa = document.createElement("button");
      sofa.type = "button";
      sofa.textContent = "Thử ngồi trên ghế sofa";
      sofa.addEventListener("click", () => this.toggleSofa());
      this.sofaButton = sofa;
      actions.append(sofa);
    }
    if (this.parcelActor && this.parcelBox && this.parcelGrip) {
      this.parcelButton = document.createElement("button");
      this.parcelButton.type = "button";
      this.parcelButton.textContent = "Nhấc kiện hàng mẫu";
      this.parcelButton.addEventListener("click", () => this.toggleParcel());
      actions.append(this.parcelButton);
    }
    if (this.runPoseArt && this.walkPoseArt) {
      this.laneControls = [
        ["Đi bộ trên đoạn thử", () => this.beginLane("walk")],
        ["Chạy trên đoạn thử", () => this.beginLane("run")],
        ["Dừng ở vị trí hiện tại", () => this.endLane("cancelled")],
      ].map(([label, action]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label as string;
        button.addEventListener("click", action as () => void);
        actions.append(button);
        return button;
      });
      this.laneControls[2].disabled = true;
    }
    if (this.phonePreview) actions.append(this.phonePreview.button);
    for (const prop of this.props) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = prop.exit
        ? `Đi qua: ${prop.label}`
        : prop.npc
          ? `Nói chuyện: ${prop.label}`
          : `Đến gần: ${prop.label}`;
      button.addEventListener("click", () => this.routeToProp(prop));
      actions.append(button);
    }
  }

  private beginLane(mode: LaneMode) {
    if (
      !this.runPoseArt ||
      !this.walkPoseArt ||
      this.laneState ||
      !laneClear(this.world)
    )
      return;
    if (mode === "run" && reduceCamera.matches) {
      message.textContent =
        "Chế độ giảm chuyển động tắt đoạn chạy thử. Bạn vẫn có thể đi bộ.";
      return;
    }
    const path = route(this.world, position, laneStart);
    if (distance(path.at(-1) ?? position, laneStart) > 0.001) {
      message.textContent = "Không tìm được lối tới vạch thử.";
      return;
    }
    interactionDock.close();
    heldKeys.clear();
    this.targetProp = undefined;
    this.waypoints = path;
    this.laneState = { mode, phase: "approach" };
    this.laneControls[0].disabled = this.laneControls[1].disabled = true;
    this.laneControls[2].disabled = false;
    worldHost.dataset.lanePhase = "approach";
    worldHost.dataset.laneMode = mode;
    delete worldHost.dataset.laneFrame;
    delete worldHost.dataset.laneResult;
  }

  private endLane(result: "finished" | "cancelled") {
    if (!this.laneState) return;
    this.laneState = undefined;
    this.shadow.setAlpha(1);
    this.waypoints = [];
    heldKeys.clear();
    this.runPoseArt?.sprite.setVisible(false);
    this.walkPoseArt?.sprite.setVisible(false);
    this.walkingSprite?.sprite.setVisible(false);
    for (const entry of this.directedWalk.values())
      entry.sprite.setVisible(false);
    this.actorSprite?.sprite.setVisible(true);
    this.placeActor();
    this.laneControls[0].disabled = this.laneControls[1].disabled = false;
    this.laneControls[2].disabled = true;
    delete worldHost.dataset.lanePhase;
    delete worldHost.dataset.laneMode;
    delete worldHost.dataset.laneFrame;
    worldHost.dataset.laneResult = result;
    message.textContent =
      result === "finished"
        ? "Bạn đã tới cuối đoạn thử. Bạn có thể đi tiếp."
        : "Bạn đã dừng ở vị trí hiện tại.";
  }

  private advanceLane(delta: number) {
    const state = this.laneState;
    if (!state) return false;
    if (heldKeys.size || (state.mode === "run" && reduceCamera.matches)) {
      this.endLane("cancelled");
      return true;
    }
    if (state.phase !== "move") return false;
    const remaining = laneEnd.y - position.y;
    const metres = Math.min(
      remaining,
      (Math.min(65, delta) / 1000) * studyMetersPerSecond[state.mode],
    );
    if (remaining < 0.0005) {
      this.endLane("finished");
      return true;
    }
    const got = move(this.world, position, { x: 0, y: metres });
    if (Math.abs(got.y - position.y - metres) > 0.0001) {
      this.endLane("cancelled");
      return true;
    }
    position = got;
    this.placeActor();
    const travel = Math.min(laneLength, position.y - laneStart.y);
    const running = state.mode === "run";
    const sample = running
      ? sampleRun(travel)
      : {
          index: Math.floor(((travel % walkStudyStride) / walkStudyStride) * 6),
          visualBacktrack: 0,
          airborne: false,
        };
    const poseArt = running ? this.runPoseArt! : this.walkPoseArt!;
    const at = project({
      x: position.x,
      y: position.y - sample.visualBacktrack,
    });
    this.actorSprite?.sprite.setVisible(false);
    this.walkingSprite?.sprite.setVisible(false);
    for (const entry of this.directedWalk.values())
      entry.sprite.setVisible(false);
    poseArt.sprite
      .setVisible(true)
      .setPosition(at.x, at.y)
      .setDepth(at.y + 0.018);
    poseArt.sprite.setFrame(sample.index);
    const contact = running ? runFloorContact(sample.index) : { x: 0, y: 0 };
    const floor = project({
      x: position.x + contact.x,
      y: position.y - sample.visualBacktrack + contact.y,
    });
    this.shadow
      .setPosition(floor.x, floor.y)
      .setAlpha(sample.airborne ? 0.64 : 1);
    worldHost.dataset.laneFrame = String(sample.index);
    return true;
  }

  private parcelWorld(onFloor: boolean) {
    this.world = roomGeometry({
      ...rooms[roomId],
      props: onFloor ? [...this.props, parcelStudyCollision] : this.props,
    });
  }

  private prepareParcel() {
    const floorWorld = roomGeometry({
      ...rooms[roomId],
      props: [...this.props, parcelStudyCollision],
    });
    // Palette changes keep the avatar's position. Do not restore the carton
    // on top of an avatar that was standing at the carried pose.
    if (!canStand(floorWorld, position)) return;
    const make = (id: string) =>
      createPreviewSprite(this, this.textureAssets, id, 0, 0, parcelArtHeight);
    this.parcelBox = make("study-small-kraft-parcel");
    this.parcelActor = make("study-adult-parcel-carry");
    this.parcelGrip = make("study-foreground-parcel-grip");
    if (this.parcelBox && this.parcelActor && this.parcelGrip) {
      this.parcelActor.sprite.setVisible(false);
      this.parcelGrip.sprite.setVisible(false);
      this.world = floorWorld;
      this.paintParcelBox(0);
    } else {
      this.parcelBox?.sprite.destroy();
      this.parcelActor?.sprite.destroy();
      this.parcelGrip?.sprite.destroy();
    }
  }

  private paintParcelBox(index: number, onTopOfBody = false) {
    const frame = parcelFrames[index];
    const box = project({
      x: parcelStudyOrigin.x + frame.parcelModelM[0],
      y: parcelStudyOrigin.y - frame.parcelModelM[1],
    });
    const body = project(parcelRoot(index));
    this.parcelBox!.sprite.setPosition(
      box.x,
      box.y - frame.parcelLiftM * parcelHeightProjection,
    ).setDepth(onTopOfBody ? body.y + 0.04 : box.y);
    worldHost.dataset.parcelContact =
      frame.parcelLiftM > 0 ? "attached" : "floor";
  }

  private toggleParcel() {
    if (this.phonePreview?.active()) return;
    if (
      !this.parcelButton ||
      !this.parcelActor ||
      !this.parcelBox ||
      !this.parcelGrip
    )
      return;
    if (reduceCamera.matches && !this.parcelPhase) {
      message.textContent =
        "Chế độ giảm chuyển động không phát thử động tác nhấc kiện hàng.";
      return;
    }
    if (this.parcelPhase === "holding" || this.parcelPhase === "carried") {
      const next = this.parcelPhase === "holding" ? "carry" : "lowerAtOrigin";
      if (!parcelPathAllows(this.world, position, parcelModes[next])) return;
      this.parcelPhase = next;
      this.parcelTime = 0;
      this.parcelButton.disabled = true;
      return;
    }
    if (this.parcelPhase) return;
    this.stopDeskAction();
    interactionDock.close();
    const path = route(this.world, position, parcelApproach);
    if (distance(path.at(-1) ?? position, parcelApproach) > 0.025) return;
    const toOrigin = move(this.world, parcelApproach, {
      x: 0,
      y: parcelStudyOrigin.y - parcelApproach.y,
    });
    if (distance(toOrigin, parcelStudyOrigin) > 0.001) return;
    heldKeys.clear();
    this.targetProp = undefined;
    this.waypoints = [...path, parcelStudyOrigin];
    this.parcelPhase = "approach";
    worldHost.dataset.parcelPhase = "approach";
    this.parcelButton.disabled = true;
  }

  private paintParcel(index: number) {
    if (worldHost.dataset.parcelFrame === String(index)) return;
    const target = parcelRoot(index);
    const next = move(this.world, position, {
      x: target.x - position.x,
      y: target.y - position.y,
    });
    if (distance(target, next) > 0.001) return;
    position = next;
    this.placeActor();
    const root = project(parcelStudyOrigin);
    const body = project(target);
    this.parcelActor!.sprite.setVisible(true)
      .setFrame(index)
      .setPosition(root.x, root.y)
      .setDepth(body.y + 0.02);
    this.parcelGrip!.sprite.setVisible(index >= 3)
      .setFrame(index)
      .setPosition(root.x, root.y)
      .setDepth(body.y + 0.06);
    this.paintParcelBox(index, index >= 3);
    const contacts = parcelFrames[index].handsAndFeet.filter(
      ({ soleModelM }) => soleModelM[2] === 0,
    );
    const x =
      contacts.reduce((sum, p) => sum + p.soleModelM[0], 0) / contacts.length;
    const y =
      contacts.reduce((sum, p) => sum + p.soleModelM[1], 0) / contacts.length;
    const feet = project({
      x: parcelStudyOrigin.x + x,
      y: parcelStudyOrigin.y - y,
    });
    this.shadow.setPosition(feet.x, feet.y);
    this.actorSprite?.sprite.setVisible(false);
    this.walkingSprite?.sprite.setVisible(false);
    for (const entry of this.directedWalk.values())
      entry.sprite.setVisible(false);
    delete worldHost.dataset.movementArt;
    delete worldHost.dataset.movementFrame;
    worldHost.dataset.parcelFrame = String(index);
  }

  private advanceParcel(delta: number) {
    const current = this.parcelPhase;
    if (!current || current === "approach") return false;
    if (current === "holding" || current === "carried") return true;
    const pose = parcelPose(current, this.parcelTime);
    worldHost.dataset.parcelPhase = current;
    if (pose !== undefined) {
      if (current === "pickup" && pose === 4) this.parcelWorld(false);
      this.paintParcel(pose);
      this.parcelTime += Math.min(65, delta);
      return true;
    }
    if (current === "pickup" || current === "carry") {
      this.parcelPhase = current === "pickup" ? "holding" : "carried";
      this.parcelButton!.textContent =
        current === "pickup"
          ? "Mang kiện hàng hai bước"
          : "Mang về và đặt kiện hàng xuống";
      worldHost.dataset.parcelPhase = this.parcelPhase;
    } else {
      this.paintParcel(0);
      this.parcelWorld(true);
      this.parcelIdle = true;
      this.parcelPhase = undefined;
      this.parcelButton!.textContent = "Nhấc kiện hàng mẫu";
      delete worldHost.dataset.parcelPhase;
    }
    this.parcelButton!.disabled = false;
    return true;
  }

  private toggleSofa() {
    if (!this.sofaDockArt || !this.sofaSitArt || this.doorOpening) return;
    if (reduceCamera.matches && !this.sofaActive) {
      message.textContent =
        "Chế độ giảm chuyển động không phát động tác ngồi. Bạn vẫn có thể học từ ghế sofa.";
      return;
    }
    if (this.sofaActive === "seated") {
      this.sofaActive = "standing";
      this.sofaElapsed = 0;
      this.sofaButton!.disabled = true;
      return;
    }
    if (this.sofaActive) return;
    interactionDock.close();
    const path = route(this.world, position, sofaDock);
    if (!path.length || distance(path.at(-1)!, sofaDock) > 0.001) return;
    heldKeys.clear();
    this.targetProp = undefined;
    this.waypoints = path;
    this.sofaActive = "approach";
    worldHost.dataset.sofaAction = "approach";
    this.sofaButton!.disabled = true;
  }

  private paintSofaPose(pose: NonNullable<ReturnType<typeof sofaPose>>) {
    const active = pose.asset === "dock" ? this.sofaDockArt! : this.sofaSitArt!;
    if (worldHost.dataset.sofaFrame === pose.asset + ":" + pose.frame) return;
    const at = project(sofaPosePivot);
    this.sofaDockArt!.sprite.setVisible(pose.asset === "dock");
    this.sofaSitArt!.sprite.setVisible(pose.asset === "sit");
    active.sprite
      .setFrame(pose.frame)
      .setPosition(at.x, at.y)
      .setDepth(
        Math.max(
          at.y + 0.05,
          project({ x: sofaFootprint.right, y: sofaFootprint.bottom }).y + 0.05,
        ),
      );
    this.actorSprite?.sprite.setVisible(false);
    this.walkingSprite?.sprite.setVisible(false);
    for (const entry of this.directedWalk.values())
      entry.sprite.setVisible(false);
    const heels = project(sofaShadow(pose));
    this.shadow.setPosition(heels.x, heels.y);
    delete worldHost.dataset.movementFrame;
    delete worldHost.dataset.movementArt;
    worldHost.dataset.sofaFrame = pose.asset + ":" + pose.frame;
  }

  private advanceSofa(delta: number) {
    if (this.sofaActive === "seated") return true;
    if (this.sofaActive !== "sitting" && this.sofaActive !== "standing")
      return false;
    worldHost.dataset.sofaAction = this.sofaActive;
    const pose = sofaPose(
      this.sofaActive === "sitting" ? sitMotion : standMotion,
      this.sofaElapsed,
    );
    if (pose) {
      this.paintSofaPose(pose);
      this.sofaElapsed += Math.min(65, delta);
      return true;
    }
    if (this.sofaActive === "sitting") {
      this.sofaActive = "seated";
      this.paintSofaPose(seatedPose);
      this.sofaButton!.textContent = "Đứng dậy khỏi ghế sofa";
      this.sofaButton!.disabled = false;
      worldHost.dataset.sofaAction = "seated";
      return true;
    }
    this.sofaActive = undefined;
    // Hold the animation's exact entry frame after reversing, rather than
    // popping back to the default south-facing idle pose at the same point.
    this.sofaRestPose = true;
    this.paintSofaPose(dockFacingSofa);
    this.sofaButton!.textContent = "Thử ngồi trên ghế sofa";
    this.sofaButton!.disabled = false;
    delete worldHost.dataset.sofaAction;
    return true;
  }

  private requestDeskAction() {
    if (this.phonePreview?.active()) return;
    if (this.parcelPhase) return;
    interactionDock.close();
    if (!this.deskFeet) return;
    this.stopDeskAction();
    heldKeys.clear();
    this.targetProp = undefined;
    this.waypoints = route(this.world, position, this.deskFeet);
    if (distance(position, this.deskFeet) < 0.025) {
      this.beginDeskAction();
    } else if (this.waypoints.length) {
      this.deskPending = true;
      message.textContent = "Bạn đang đi đến vị trí đứng trước bàn phím.";
    }
  }

  private beginDeskAction() {
    if (!this.deskFeet || distance(position, this.deskFeet) >= 0.025) return;
    this.deskPending = false;
    position = { ...this.deskFeet };
    this.waypoints = [];
    this.placeActor();
    this.deskTime = 0;
    this.showDeskPose();
    message.textContent = "Bạn đang thử gõ bàn phím tại bàn điều phối.";
  }

  private showDeskPose() {
    if (this.deskTime === undefined || !this.deskWork || !this.deskIdle) return;
    const pose = deskPose(this.deskTime, reduceCamera.matches);
    const label = reduceCamera.matches
      ? "still"
      : pose === null
        ? "idle"
        : "work";
    if (
      worldHost.dataset.deskAction === label &&
      worldHost.dataset.deskPose === (pose === null ? "idle" : String(pose))
    )
      return;
    if (pose !== null) this.deskWork.sprite.setFrame(pose);
    this.deskWork.sprite.setVisible(pose !== null);
    this.deskIdle.sprite.setVisible(pose === null);
    this.actorSprite?.sprite.setVisible(false);
    this.walkingSprite?.sprite.setVisible(false);
    for (const entry of this.directedWalk.values())
      entry.sprite.setVisible(false);
    delete worldHost.dataset.movementFrame;
    delete worldHost.dataset.movementArt;
    worldHost.dataset.deskAction = label;
    worldHost.dataset.deskPose = pose === null ? "idle" : String(pose);
    if (pose === null)
      message.textContent =
        "Bạn đã thử gõ bàn phím. Hãy chọn một vị trí trên sàn để đi tiếp.";
  }

  private stopDeskAction() {
    this.deskPending = false;
    if (this.deskTime === undefined) return;
    this.deskTime = undefined;
    this.deskWork?.sprite.setVisible(false);
    this.deskIdle?.sprite.setVisible(false);
    this.actorSprite?.sprite.setVisible(true);
    delete worldHost.dataset.deskAction;
    delete worldHost.dataset.deskPose;
  }

  private routeToProp(prop: Prop) {
    if (this.laneState) {
      this.endLane("cancelled");
      return;
    }
    if (this.phonePreview?.active()) return;
    if (this.doorOpening || this.sofaActive || this.parcelPhase) return;
    interactionDock.close();
    this.stopDeskAction();
    this.targetProp = prop;
    this.waypoints = route(this.world, position, prop.approach);
    if (distance(position, prop.approach) < 0.16) this.arrive();
    else if (!this.waypoints.length) {
      this.targetProp = undefined;
      message.textContent = "Không tìm thấy lối đi tới vật thể này.";
    }
  }

  private onFloorPointer(pointer: Phaser.Input.Pointer) {
    if (this.laneState) {
      this.endLane("cancelled");
      return;
    }
    if (this.phonePreview?.active()) return;
    if (this.doorOpening || this.sofaActive || this.parcelPhase) return;
    const target = unproject(
      pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2,
    );
    interactionDock.close();
    this.stopDeskAction();
    worldHost.focus({ preventScroll: true });
    this.targetProp = undefined;
    if (!canStand(this.world, target)) {
      this.waypoints = [];
      message.textContent =
        "Vị trí này không có chỗ đứng. Hãy chọn một điểm trên sàn.";
      return;
    }
    this.waypoints = route(this.world, position, target);
  }

  private arrive() {
    const prop = this.targetProp;
    this.targetProp = undefined;
    if (!prop || distance(position, prop.approach) >= 0.17) return;
    if (prop.exit) {
      const destination = prop.exit;
      const travel = () =>
        switchRoom(
          destination,
          `Bạn đã đi qua ${prop.label.toLocaleLowerCase("vi")}.`,
          prop.arrival,
        );
      if (prop.id === "flat-door" && this.woodDoor && !reduceCamera.matches) {
        this.playApartmentDoor(travel);
      } else travel();
      return;
    }
    message.textContent = prop.npc
      ? `Bạn đang trò chuyện với ${prop.label.toLocaleLowerCase("vi")}.`
      : `Bạn đang đứng cạnh ${prop.label.toLocaleLowerCase("vi")}.`;
    interactionDock.open(prop.id);
  }

  private playApartmentDoor(travel: () => void) {
    const frames = [90, 100, 110, 115, 130, 190] as const;
    this.doorOpening = true;
    this.waypoints = [];
    message.textContent = "Cánh cửa đang mở.";
    const frameAt = (index: number) => {
      if (!this.sys.isActive() || !this.woodDoor) return;
      this.woodDoor.setFrame(index);
      worldHost.dataset.doorFrame = String(index);
      this.time.delayedCall(frames[index], () => {
        if (index + 1 === frames.length) travel();
        else frameAt(index + 1);
      });
    };
    frameAt(0);
  }

  private placeActor() {
    const at = project(position);
    this.actor.setPosition(at.x, at.y).setDepth(at.y + 0.015);
    this.shadow.setPosition(at.x, at.y);
    worldHost.dataset.position = `${position.x.toFixed(3)},${position.y.toFixed(3)}`;
  }

  update(_now: number, delta: number) {
    if (!this.initialized) return;
    this.attendantTalk?.update(delta);
    this.streetStroller?.update(
      position,
      delta,
      !reduceCamera.matches && streetMotion.value === "on" && !document.hidden,
    );
    if (followControl.value === "on") this.updateCamera(delta);
    if (this.advanceLane(delta)) return;
    if (this.phonePreview?.active()) {
      heldKeys.clear();
      this.phonePreview.update(delta);
      return;
    }
    if (
      this.doorOpening ||
      this.advanceSofa(delta) ||
      this.advanceParcel(delta)
    )
      return;
    const limit = Math.min(65, delta) * 0.00335;
    const keyDirection: Point = { x: 0, y: 0 };
    for (const key of heldKeys) {
      keyDirection.x += directions[key].x;
      keyDirection.y += directions[key].y;
    }
    let dx = keyDirection.x,
      dy = keyDirection.y;
    if (this.sofaActive === "approach" || this.parcelPhase === "approach") {
      dx = dy = 0;
      heldKeys.clear();
    }
    if (dx || dy) {
      this.stopDeskAction();
      this.waypoints = [];
      this.targetProp = undefined;
    } else {
      while (
        this.waypoints[0] &&
        distance(position, this.waypoints[0]) < (this.laneState ? 0.001 : 0.025)
      )
        this.waypoints.shift();
      if (this.waypoints[0]) {
        dx = this.waypoints[0].x - position.x;
        dy = this.waypoints[0].y - position.y;
      } else if (this.laneState?.phase === "approach") {
        if (distance(position, laneStart) > 0.001) this.endLane("cancelled");
        else {
          this.laneState.phase = "move";
          worldHost.dataset.lanePhase = "move";
          this.advanceLane(delta);
        }
        return;
      } else if (this.parcelPhase === "approach") {
        if (
          distance(position, parcelStudyOrigin) < 0.025 &&
          !reduceCamera.matches
        ) {
          this.parcelPhase = "pickup";
          this.parcelTime = 0;
          this.advanceParcel(0);
        } else {
          this.parcelPhase = undefined;
          this.parcelButton!.disabled = false;
          delete worldHost.dataset.parcelPhase;
        }
        return;
      } else if (this.sofaActive === "approach") {
        if (distance(position, sofaDock) < 0.025 && !reduceCamera.matches) {
          this.sofaActive = "sitting";
          this.sofaElapsed = 0;
          this.advanceSofa(0);
        } else {
          this.sofaActive = undefined;
          this.sofaButton!.disabled = false;
          delete worldHost.dataset.sofaAction;
        }
        return;
      } else if (this.deskPending) {
        if (this.deskFeet && distance(position, this.deskFeet) < 0.025)
          this.beginDeskAction();
        else this.deskPending = false;
        return;
      } else if (this.targetProp) {
        this.arrive();
        return;
      }
    }
    if (this.deskTime !== undefined) {
      if (!reduceCamera.matches)
        this.deskTime = Math.min(
          deskActionLength,
          this.deskTime + Math.min(65, delta),
        );
      this.showDeskPose();
      return;
    }
    const length = Math.hypot(dx, dy);
    if (length) {
      const ratio = Math.min(1, limit / length);
      const next = move(this.world, position, { x: dx * ratio, y: dy * ratio });
      if (distance(next, position) > 0.00001) {
        if (this.parcelIdle) {
          this.parcelIdle = false;
          this.parcelActor?.sprite.setVisible(false);
          this.parcelGrip?.sprite.setVisible(false);
          delete worldHost.dataset.parcelFrame;
        }
        if (this.sofaRestPose) {
          this.sofaRestPose = false;
          this.sofaDockArt?.sprite.setVisible(false);
          this.sofaSitArt?.sprite.setVisible(false);
          delete worldHost.dataset.sofaFrame;
        }
        const before = position;
        position = next;
        this.placeActor();
        const direction = walkDirection(before, next);
        const directional = this.directedWalk.get(direction);
        if (directional) {
          this.distanceFrame = this.distanceClock.advance(
            this.distanceFrame,
            before,
            next,
          );
          for (const entry of this.directedWalk.values())
            entry.sprite.setVisible(entry === directional);
          this.actorSprite?.sprite.setVisible(false);
          this.walkingSprite?.sprite.setVisible(false);
          directional.sprite.setFrame(this.distanceFrame.frame);
          worldHost.dataset.movementArt = directional.asset.id;
          worldHost.dataset.movementFrame = String(this.distanceFrame.frame);
          return;
        }
        const animated = this.walkingSprite ?? this.actorSprite;
        if (animated) {
          const front = dx + dy >= 0;
          const side = dx - dy >= 0;
          const direction = front ? (side ? "se" : "sw") : side ? "ne" : "nw";
          const walk =
            animated.asset.animations.find(({ key }) =>
              key.endsWith(`:walk-${direction}`),
            ) ??
            animated.asset.animations.find(({ key }) => key.includes(":walk-"));
          if (walk) {
            animated.sprite.anims.play(walk.key, true);
            animated.sprite.setVisible(true);
            if (this.walkingSprite && this.actorSprite)
              this.actorSprite.sprite.setVisible(false);
            worldHost.dataset.movementArt = animated.asset.id;
          }
        }
        return;
      }
      if (!heldKeys.size) {
        this.waypoints = [];
        this.targetProp = undefined;
      }
    }
    if (this.sofaRestPose || this.parcelIdle) return;
    if (this.directedWalk.size) {
      for (const entry of this.directedWalk.values())
        entry.sprite.setVisible(false);
      this.actorSprite?.sprite.setVisible(true);
      delete worldHost.dataset.movementFrame;
      delete worldHost.dataset.movementArt;
    }
    if (this.walkingSprite) {
      this.walkingSprite.sprite.anims.stop();
      this.walkingSprite.sprite.setVisible(false);
      this.actorSprite?.sprite.setVisible(true);
      delete worldHost.dataset.movementArt;
    } else if (this.actorSprite?.sprite.anims.isPlaying) {
      this.actorSprite.sprite.anims.stop();
      delete worldHost.dataset.movementArt;
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: worldHost,
  scene: LabScene,
  backgroundColor: palettes.cozy.backdrop,
  banner: false,
  audio: { noAudio: true },
  render: { antialias: true },
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
});
