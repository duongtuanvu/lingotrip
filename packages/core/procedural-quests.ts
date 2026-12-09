import { worldById } from "./content.ts";
import { experienceOwnsWorld, type ExperienceId } from "./experiences.ts";
import { gameRandom } from "./game-random.ts";
import { distance, route, type Entity, type World } from "./world.ts";
import type { GameEvent } from "./game-events.ts";

const recoveryNames = {
  paperBag: "chiếc túi giấy của quầy",
  letter: "lá thư",
  roomCard: "tấm thẻ phòng",
} as const;
const shoppingUnits = {
  apple: "quả táo",
  water: "chai nước",
  umbrella: "chiếc ô",
} as const;

type CandidateBase = {
  id: string;
  version: number;
  world: string;
  npc: string;
  skill: string;
};
export type QuestCandidate = CandidateBase &
  (
    | { kind: "recover"; prop: string; item: keyof typeof recoveryNames }
    | { kind: "collect-items"; props: readonly string[] }
    | { kind: "buy"; item: keyof typeof shoppingUnits; quantity: number }
    | { kind: "directions"; portal: string }
    | { kind: "challenge"; exercise: string }
    | { kind: "conversation"; scenario: string }
    | { kind: "correct-order"; tray: string; scenario: string }
    | { kind: "decode"; note: string; puzzle: string; target: string }
    | { kind: "guide"; portal: string; puzzle: string; targetNpc: string }
    | { kind: "reweigh"; scale: string; puzzle: string }
    | {
        kind: "pack-order";
        stops: readonly { point: string; puzzle: string }[];
        finish: string;
      }
    | {
        kind: "return-owner";
        station: string;
        item: keyof typeof recoveryNames;
      }
    | { kind: "find-person"; portal: string; targetNpc: string }
    | {
        kind: "deliver";
        portal: string;
        targetNpc: string;
        item: keyof typeof shoppingUnits;
        quantity: number;
      }
  );
type Objective =
  | { kind: "interact"; world: string; entityId: string }
  | {
      kind: "collect" | "give";
      world: string;
      itemId: string;
      instanceId: string;
      npcId?: string;
      source?: string;
    }
  | {
      kind: "buy";
      world: string;
      itemId: string;
      vendorId: string;
      min: number;
    }
  | {
      kind: "deliver";
      world: string;
      itemId: string;
      npcId: string;
      count: number;
    }
  | { kind: "enter"; world: string; from: string }
  | { kind: "answer"; world: string; exerciseId: string }
  | { kind: "conversation"; world: string; npcId: string; scenarioId: string };

export type ProceduralQuest = Readonly<{
  id: string;
  version: number;
  experience: ExperienceId;
  kind: QuestCandidate["kind"];
  skill: string;
  instruction: string;
  rewardId: string;
  objectives: readonly Readonly<Objective>[];
}>;
export type QuestResources = {
  merchantOffers: Readonly<Record<string, readonly string[]>>;
  recoverables: Readonly<
    Record<
      string,
      Readonly<{ item: string; instanceId: string; directPickup?: true }>
    >
  >;
  collectables?: Readonly<
    Record<
      string,
      Readonly<{ item: string; instanceId: string; label: string }>
    >
  >;
  exercises: Readonly<Record<string, readonly string[]>>;
  puzzles?: Readonly<Record<string, readonly string[]>>;
  authoredActors?: Readonly<Record<string, readonly Readonly<Entity>[]>>;
  conversations?: Readonly<Record<string, readonly string[]>>;
};
const verified = new WeakSet<object>();
const key = /^[a-z][a-z0-9-]{0,35}$/;
const isKey = (input: unknown): input is string =>
  typeof input === "string" && key.test(input);
const actorId = (input: unknown): input is string =>
  isKey(input) ||
  (typeof input === "string" && /^dyn:[a-z][a-z0-9-]{0,35}$/.test(input));
const number = (
  input: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): input is number =>
  typeof input === "number" &&
  Number.isSafeInteger(input) &&
  input >= min &&
  input <= max;
const record = (input: unknown): input is Record<string, unknown> =>
  !!input && typeof input === "object" && !Array.isArray(input);
const ownerKey = (world: string, entity: string) => world + "/" + entity;

function reachable(world: World, entity: Entity) {
  // A solid prop is a target you approach, not a tile you stand on.
  const end = route(world, world.spawn, entity, 0.95).at(-1) ?? world.spawn;
  return distance(end, entity) <= 1.15;
}

export function buildQuestCatalog(
  experience: ExperienceId,
  candidates: readonly unknown[],
  resources: QuestResources,
): readonly ProceduralQuest[] {
  if (!["beijing", "london"].includes(experience) || candidates.length > 1024)
    return [];
  const results: ProceduralQuest[] = [];
  const ids = new Set<string>();
  const mechanisms = new Set<string>();
  for (const raw of candidates) {
    if (
      !record(raw) ||
      !isKey(raw.id) ||
      !number(raw.version, 1, 65535) ||
      typeof raw.world !== "string" ||
      !experienceOwnsWorld(experience, raw.world) ||
      !actorId(raw.npc) ||
      !isKey(raw.skill) ||
      ids.has(raw.id)
    )
      continue;
    const world = worldById.get(raw.world)!;
    const targets = world.entities.concat(
      (resources.authoredActors?.[world.id] ?? []).filter(
        (e) => e.id.startsWith("dyn:") && actorId(e.id),
      ),
    );
    const npc = targets.find((e) => e.id === raw.npc && e.kind === "npc");
    if (!npc?.label || !reachable(world, npc)) continue;
    const prefix: Objective = {
      kind: "interact",
      world: world.id,
      entityId: npc.id,
    };
    const objectives: Objective[] = [prefix];
    let instruction: string;
    if (
      raw.kind === "recover" &&
      actorId(raw.prop) &&
      typeof raw.item === "string" &&
      Object.hasOwn(recoveryNames, raw.item)
    ) {
      const item = raw.item as keyof typeof recoveryNames;
      const found = targets.find(
        (e) => e.id === raw.prop && e.kind === "object" && e.label,
      );
      const provision =
        found && resources.recoverables[ownerKey(world.id, found.id)];
      if (
        !found?.label ||
        !reachable(world, found) ||
        provision?.item !== item ||
        !isKey(provision.instanceId)
      )
        continue;
      // The market pickup transaction itself is the physical interaction proof.
      if (!provision.directPickup)
        objectives.push({
          kind: "interact",
          world: world.id,
          entityId: found.id,
        });
      objectives.push({
        kind: "collect",
        world: world.id,
        itemId: item,
        instanceId: provision.instanceId,
      });
      objectives.push({
        kind: "give",
        world: world.id,
        itemId: item,
        instanceId: provision.instanceId,
        npcId: npc.id,
      });
      instruction = provision.directPickup
        ? `Bạn hãy tìm ${recoveryNames[item]} cạnh lối đi và mang món đồ ấy đến cho ${npc.label}.`
        : `Bạn hãy tìm ${recoveryNames[item]} gần ${found.label.toLocaleLowerCase("vi-VN")} rồi mang món đồ ấy đến cho ${npc.label}.`;
    } else if (
      raw.kind === "collect-items" &&
      Array.isArray(raw.props) &&
      raw.props.length >= 2 &&
      raw.props.length <= 5 &&
      new Set(raw.props).size === raw.props.length
    ) {
      const named: string[] = [];
      const instances = new Set<string>();
      for (const prop of raw.props) {
        const point = actorId(prop)
          ? targets.find((e) => e.id === prop && e.kind === "object")
          : undefined;
        const provision =
          point && resources.collectables?.[ownerKey(world.id, point.id)];
        if (
          !point?.label ||
          !reachable(world, point) ||
          !provision?.label ||
          !isKey(provision.item.toLowerCase()) ||
          !isKey(provision.instanceId) ||
          instances.has(provision.instanceId)
        )
          break;
        instances.add(provision.instanceId);
        objectives.push({
          kind: "collect",
          world: world.id,
          source: point.id,
          itemId: provision.item,
          instanceId: provision.instanceId,
        });
        named.push(
          `${provision.label} tại ${point.label.toLocaleLowerCase("vi-VN")}`,
        );
      }
      if (named.length !== raw.props.length) continue;
      instruction = `Bạn hãy nói chuyện với ${npc.label} rồi lần lượt lấy ${named.join(", sau đó lấy ")}.`;
    } else if (
      raw.kind === "buy" &&
      typeof raw.item === "string" &&
      Object.hasOwn(shoppingUnits, raw.item) &&
      number(raw.quantity, 1, 5)
    ) {
      const item = raw.item as keyof typeof shoppingUnits;
      if (!resources.merchantOffers[ownerKey(world.id, npc.id)]?.includes(item))
        continue;
      objectives.push({
        kind: "buy",
        world: world.id,
        itemId: item,
        vendorId: npc.id,
        min: raw.quantity,
      });
      instruction = `Bạn hãy mua đúng ${raw.quantity} ${shoppingUnits[item]} tại quầy của ${npc.label}.`;
    } else if (
      raw.kind === "deliver" &&
      isKey(raw.portal) &&
      isKey(raw.targetNpc) &&
      typeof raw.item === "string" &&
      Object.hasOwn(shoppingUnits, raw.item) &&
      number(raw.quantity, 1, 5)
    ) {
      const item = raw.item as keyof typeof shoppingUnits;
      const portal = world.entities.find(
        (e) => e.kind === "portal" && e.id === raw.portal,
      );
      const target = portal?.target ? worldById.get(portal.target) : undefined;
      const person = target?.entities.find(
        (e) => e.kind === "npc" && e.id === raw.targetNpc,
      );
      if (
        !portal ||
        !target ||
        !person?.label ||
        !reachable(world, portal) ||
        !reachable(target, person) ||
        !experienceOwnsWorld(experience, target.id) ||
        !resources.merchantOffers[ownerKey(world.id, npc.id)]?.includes(item)
      )
        continue;
      objectives.push({
        kind: "buy",
        world: world.id,
        itemId: item,
        vendorId: npc.id,
        min: raw.quantity,
      });
      objectives.push({ kind: "enter", world: target.id, from: world.id });
      objectives.push({
        kind: "deliver",
        world: target.id,
        itemId: item,
        npcId: person.id,
        count: raw.quantity,
      });
      instruction = `Bạn hãy mua ${raw.quantity} ${shoppingUnits[item]} từ ${npc.label}, rồi mang sang ${target.title} giao cho ${person.label}.`;
    } else if (
      raw.kind === "guide" &&
      isKey(raw.portal) &&
      isKey(raw.targetNpc) &&
      isKey(raw.puzzle) &&
      resources.puzzles?.[ownerKey(world.id, npc.id)]?.includes(raw.puzzle)
    ) {
      const portal = world.entities.find(
        (entity) => entity.kind === "portal" && entity.id === raw.portal,
      );
      const target = portal?.target ? worldById.get(portal.target) : undefined;
      const person = target?.entities.find(
        (entity) => entity.kind === "npc" && entity.id === raw.targetNpc,
      );
      if (
        !portal ||
        !target ||
        world.id === target.id ||
        !person?.label ||
        !experienceOwnsWorld(experience, target.id) ||
        !reachable(world, portal) ||
        !reachable(target, person)
      )
        continue;
      objectives.push({
        kind: "answer",
        world: world.id,
        exerciseId: raw.puzzle,
      });
      objectives.push({ kind: "enter", world: target.id, from: world.id });
      objectives.push({
        kind: "interact",
        world: target.id,
        entityId: person.id,
      });
      instruction = `Bạn hãy nói cho ${npc.label} biết đường đến ${target.title}, đi đúng lối rồi gặp ${person.label} tại đó.`;
    } else if (
      raw.kind === "find-person" &&
      isKey(raw.portal) &&
      isKey(raw.targetNpc)
    ) {
      const portal = world.entities.find(
        (e) => e.kind === "portal" && e.id === raw.portal,
      );
      const target = portal?.target ? worldById.get(portal.target) : undefined;
      const person =
        target &&
        target.entities.find((e) => e.kind === "npc" && e.id === raw.targetNpc);
      if (
        !portal ||
        !target ||
        target.id === world.id ||
        !experienceOwnsWorld(experience, target.id) ||
        !person?.role ||
        !reachable(world, portal) ||
        !reachable(target, person)
      )
        continue;
      objectives.push({ kind: "enter", world: target.id, from: world.id });
      objectives.push({
        kind: "interact",
        world: target.id,
        entityId: person.id,
      });
      instruction = `Bạn hãy hỏi ${npc.label} về người có vai trò “${person.role}” ở ${target.title}, rồi sang đó để gặp người ấy.`;
    } else if (raw.kind === "directions" && isKey(raw.portal)) {
      const portal = world.entities.find(
        (e) => e.kind === "portal" && e.id === raw.portal,
      );
      const target = portal?.target ? worldById.get(portal.target) : undefined;
      if (
        !portal ||
        !target ||
        target.id === world.id ||
        !experienceOwnsWorld(experience, target.id) ||
        !reachable(world, portal)
      )
        continue;
      objectives.push({ kind: "enter", world: target.id, from: world.id });
      instruction = `Bạn hãy hỏi ${npc.label} đường đến ${target.title}, rồi đi qua cổng dẫn tới đó.`;
    } else if (
      raw.kind === "challenge" &&
      typeof raw.exercise === "string" &&
      /^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,95}$/.test(raw.exercise) &&
      resources.exercises[ownerKey(world.id, npc.id)]?.includes(raw.exercise)
    ) {
      objectives.push({
        kind: "answer",
        world: world.id,
        exerciseId: raw.exercise,
      });
      instruction = `Bạn hãy nói chuyện với ${npc.label} và hoàn thành bài luyện được giao.`;
    } else if (
      raw.kind === "return-owner" &&
      actorId(raw.station) &&
      typeof raw.item === "string" &&
      Object.hasOwn(recoveryNames, raw.item)
    ) {
      const point = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.station,
      );
      const provision =
        point && resources.recoverables[ownerKey(world.id, point.id)];
      if (
        !point?.label ||
        !reachable(world, point) ||
        provision?.item !== raw.item ||
        !isKey(provision.instanceId)
      )
        continue;
      objectives.push({
        kind: "interact",
        world: world.id,
        entityId: point.id,
      });
      objectives.push({
        kind: "give",
        world: world.id,
        itemId: raw.item,
        instanceId: provision.instanceId,
        npcId: npc.id,
      });
      instruction = `Bạn hãy hỏi ${npc.label} cách nhận ra túi giấy của người ấy, kiểm tra các túi tại ${point.label.toLocaleLowerCase("vi-VN")} rồi trả đúng túi.`;
    } else if (
      raw.kind === "pack-order" &&
      Array.isArray(raw.stops) &&
      raw.stops.length === 2 &&
      actorId(raw.finish)
    ) {
      const finish = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.finish,
      );
      if (!finish?.label) continue;
      const stops = new Set<string>();
      const puzzleIds = new Set<string>();
      let previous = route(world, world.spawn, npc, 0.95).at(-1) ?? world.spawn;
      for (const stop of raw.stops) {
        if (
          !record(stop) ||
          !actorId(stop.point) ||
          !isKey(stop.puzzle) ||
          stop.point === finish.id ||
          stops.has(stop.point) ||
          puzzleIds.has(stop.puzzle) ||
          !resources.puzzles?.[ownerKey(world.id, stop.point)]?.includes(
            stop.puzzle,
          )
        )
          break;
        const point = targets.find(
          (entity) => entity.kind === "object" && entity.id === stop.point,
        );
        if (!point?.label || !reachable(world, point)) break;
        const endpoint = route(world, previous, point, 0.95).at(-1) ?? previous;
        if (distance(endpoint, point) > 1.15) break;
        stops.add(stop.point);
        puzzleIds.add(stop.puzzle);
        previous = endpoint;
        objectives.push({
          kind: "interact",
          world: world.id,
          entityId: point.id,
        });
        objectives.push({
          kind: "answer",
          world: world.id,
          exerciseId: stop.puzzle,
        });
      }
      const endpoint = route(world, previous, finish, 0.95).at(-1) ?? previous;
      if (
        stops.size !== 2 ||
        !reachable(world, finish) ||
        distance(endpoint, finish) > 1.15
      )
        continue;
      objectives.push({
        kind: "interact",
        world: world.id,
        entityId: finish.id,
      });
      instruction = `Bạn hãy nhận phiếu từ ${npc.label}, đối chiếu nhãn tiếng Trung của hai món ở hai quầy rồi chuyển phiếu tới ${finish.label.toLocaleLowerCase("vi-VN")}.`;
    } else if (
      raw.kind === "reweigh" &&
      actorId(raw.scale) &&
      isKey(raw.puzzle) &&
      resources.puzzles?.[ownerKey(world.id, npc.id)]?.includes(raw.puzzle)
    ) {
      const point = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.scale,
      );
      if (!point?.label || !reachable(world, point)) continue;
      objectives.push({
        kind: "interact",
        world: world.id,
        entityId: point.id,
      });
      objectives.push({
        kind: "answer",
        world: world.id,
        exerciseId: raw.puzzle,
      });
      objectives.push({
        kind: "interact",
        world: world.id,
        entityId: point.id,
      });
      instruction = `Bạn hãy kiểm tra số trên ${point.label.toLocaleLowerCase("vi-VN")}, nhờ ${npc.label} cân lại khi thấy lệch, rồi xem số mới trên cân.`;
    } else if (
      raw.kind === "decode" &&
      actorId(raw.note) &&
      actorId(raw.target) &&
      raw.note !== raw.target &&
      isKey(raw.puzzle) &&
      resources.puzzles?.[ownerKey(world.id, raw.note)]?.includes(raw.puzzle)
    ) {
      const note = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.note,
      );
      const target = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.target,
      );
      if (
        !note?.label ||
        !target?.label ||
        !reachable(world, note) ||
        !reachable(world, target)
      )
        continue;
      objectives.push({ kind: "interact", world: world.id, entityId: note.id });
      objectives.push({
        kind: "answer",
        world: world.id,
        exerciseId: raw.puzzle,
      });
      objectives.push({
        kind: "interact",
        world: world.id,
        entityId: target.id,
      });
      instruction = `Bạn hãy hỏi ${npc.label} về lời nhắn, đọc lời nhắn tại ${note.label.toLocaleLowerCase("vi-VN")} rồi tìm đúng điểm hẹn.`;
    } else if (
      raw.kind === "correct-order" &&
      actorId(raw.tray) &&
      isKey(raw.scenario) &&
      resources.conversations?.[ownerKey(world.id, npc.id)]?.includes(
        raw.scenario,
      )
    ) {
      const tray = targets.find(
        (entity) => entity.kind === "object" && entity.id === raw.tray,
      );
      if (!tray?.label || !reachable(world, tray)) continue;
      objectives.push({ kind: "interact", world: world.id, entityId: tray.id });
      objectives.push({
        kind: "conversation",
        world: world.id,
        npcId: npc.id,
        scenarioId: raw.scenario,
      });
      instruction = `Bạn hãy hỏi ${npc.label}, kiểm tra món tại ${tray.label.toLocaleLowerCase("vi-VN")}, rồi quay lại nhờ nhân viên đổi món.`;
    } else if (
      raw.kind === "conversation" &&
      isKey(raw.scenario) &&
      resources.conversations?.[ownerKey(world.id, npc.id)]?.includes(
        raw.scenario,
      )
    ) {
      objectives.push({
        kind: "conversation",
        world: world.id,
        npcId: npc.id,
        scenarioId: raw.scenario,
      });
      instruction = `Bạn hãy nói chuyện với ${npc.label} và hoàn thành cuộc hội thoại.`;
    } else continue;
    const signature = JSON.stringify(objectives);
    if (mechanisms.has(signature)) continue;
    mechanisms.add(signature);
    ids.add(raw.id);
    const quest: ProceduralQuest = Object.freeze({
      id: raw.id,
      kind: raw.kind,
      experience,
      version: raw.version,
      skill: raw.skill,
      instruction,
      rewardId: "quest-" + raw.id + "-v" + raw.version,
      objectives: Object.freeze(objectives.map((step) => Object.freeze(step))),
    });
    verified.add(quest);
    results.push(quest);
  }
  return Object.freeze(
    results.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  );
}

export function chooseProceduralQuest(
  catalog: readonly ProceduralQuest[],
  seed: string,
  options: {
    experience: ExperienceId;
    world: string;
    skills?: readonly string[];
    claimed?: readonly string[];
  },
): ProceduralQuest | undefined {
  const available = catalog.filter(
    (q) =>
      verified.has(q) &&
      q.experience === options.experience &&
      q.objectives[0]?.world === options.world &&
      !options.claimed?.includes(q.rewardId),
  );
  const relevant = options.skills?.length
    ? available.filter((q) => options.skills?.includes(q.skill))
    : [];
  const pool = (relevant.length ? relevant : available).sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  return pool.length ? pool[gameRandom(seed).integer(pool.length)] : undefined;
}

function matches(step: Objective, event: GameEvent) {
  if (event.world !== step.world) return false;
  switch (step.kind) {
    case "interact":
      return (
        event.type === "PLAYER_INTERACT" &&
        event.payload.entityId === step.entityId
      );
    case "collect":
      return (
        event.type === "PLAYER_COLLECT_ITEM" &&
        event.payload.itemId === step.itemId &&
        event.payload.instanceId === step.instanceId &&
        event.payload.count === 1
      );
    case "give":
      return (
        event.type === "PLAYER_GIVE_ITEM" &&
        event.payload.itemId === step.itemId &&
        event.payload.npcId === step.npcId &&
        event.payload.instanceId === step.instanceId &&
        event.payload.count === 1
      );
    case "buy":
      return (
        event.type === "PLAYER_BUY_ITEM" &&
        event.payload.itemId === step.itemId &&
        event.payload.vendorId === step.vendorId &&
        event.payload.count === step.min
      );
    case "deliver":
      return (
        event.type === "PLAYER_GIVE_ITEM" &&
        event.payload.itemId === step.itemId &&
        event.payload.npcId === step.npcId &&
        event.payload.instanceId === undefined &&
        event.payload.count === step.count
      );
    case "enter":
      return (
        event.type === "PLAYER_ENTER_ZONE" &&
        event.payload.previousWorld === step.from
      );
    case "conversation":
      return (
        event.type === "NPC_CONVERSATION_COMPLETED" &&
        event.payload.npcId === step.npcId &&
        event.payload.scenarioId === step.scenarioId
      );
    case "answer":
      return (
        event.type === "PLAYER_CORRECT_ANSWER" &&
        event.payload.exerciseId === step.exerciseId &&
        !event.payload.assisted
      );
  }
}

export function playProceduralQuest(quest: ProceduralQuest, session: string) {
  if (!verified.has(quest) || !/^[a-z0-9][a-zA-Z0-9-]{0,63}$/.test(session))
    throw new TypeError("Invalid quest session");
  const evidence: GameEvent[] = [];
  let status: "active" | "completed" | "cancelled" = "active";
  function accept(event: GameEvent) {
    if (
      status !== "active" ||
      event?.session !== session ||
      event.experience !== quest.experience ||
      typeof event.id !== "string" ||
      !number(event.sequence, (evidence.at(-1)?.sequence ?? 0) + 1) ||
      evidence.some((item) => item.id === event.id) ||
      !matches(quest.objectives[evidence.length], event)
    )
      return false;
    evidence.push(structuredClone(event));
    if (evidence.length === quest.objectives.length) status = "completed";
    return true;
  }
  return {
    accept,
    cancel: () => {
      if (status !== "active") return false;
      status = "cancelled";
      return true;
    },
    view: () => ({
      status,
      completed: evidence.length,
      total: quest.objectives.length,
      next: quest.objectives[evidence.length],
      // This is a claim key, not a grant. The inventory ledger executes it once.
      rewardId: status === "completed" ? quest.rewardId : undefined,
    }),
    snapshot: () => ({
      version: 1,
      quest: quest.id,
      definitionVersion: quest.version,
      session,
      experience: quest.experience,
      objectiveKey: JSON.stringify(quest.objectives),
      cancelled: status === "cancelled",
      evidence: structuredClone(evidence),
    }),
  };
}

export function restoreProceduralQuest(
  quest: ProceduralQuest,
  session: string,
  input: unknown,
) {
  if (
    !verified.has(quest) ||
    !record(input) ||
    input.version !== 1 ||
    input.quest !== quest.id ||
    input.definitionVersion !== quest.version ||
    input.experience !== quest.experience ||
    input.session !== session ||
    input.objectiveKey !== JSON.stringify(quest.objectives) ||
    typeof input.cancelled !== "boolean" ||
    !Array.isArray(input.evidence) ||
    input.evidence.length > quest.objectives.length
  )
    return;
  const run = playProceduralQuest(quest, session);
  try {
    for (const event of input.evidence)
      if (!run.accept(event as GameEvent)) return;
  } catch {
    return;
  }
  if (input.cancelled && !run.cancel()) return;
  return run;
}
