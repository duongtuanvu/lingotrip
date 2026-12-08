import assert from "node:assert/strict";
import test from "node:test";
import {
  buildQuestCatalog,
  chooseProceduralQuest,
  playProceduralQuest,
  restoreProceduralQuest,
  type QuestCandidate,
} from "../packages/core/procedural-quests.ts";
import {
  gameEventBus,
  type GameEventInput,
} from "../packages/core/game-events.ts";
import {
  inventoryFromProfile,
  transactInventory,
} from "../packages/core/inventory.ts";
import { fresh } from "../packages/core/profile.ts";

const base = {
  version: 1,
  world: "market",
  npc: "sun",
  skill: "shopping",
} as const;
const options = [
  {
    ...base,
    id: "retrieve-market-bag",
    kind: "recover",
    prop: "fruit-crate",
    item: "paperBag",
  },
  { ...base, id: "order-two-apples", kind: "buy", item: "apple", quantity: 2 },
  {
    ...base,
    id: "ask-hutong",
    kind: "directions",
    skill: "directions",
    portal: "back-hutong",
  },
  {
    ...base,
    id: "prove-market-skill",
    kind: "challenge",
    exercise: "fixture-market-question",
  },
] satisfies QuestCandidate[];
const fixtures = {
  merchantOffers: { "market/sun": ["apple"] },
  recoverables: {
    "market/fruit-crate": {
      item: "paperBag",
      instanceId: "market-bag-fixture",
    },
  },
  exercises: { "market/sun": ["fixture-market-question"] },
};
function emitFor(session: string) {
  const source = gameEventBus({ experience: "beijing", session });
  let tick = 0;
  return (
    input:
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_INTERACT" }>,
          "type" | "payload"
        >
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_COLLECT_ITEM" }>,
          "type" | "payload"
        >
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_GIVE_ITEM" }>,
          "type" | "payload"
        >
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_BUY_ITEM" }>,
          "type" | "payload"
        >
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_ENTER_ZONE" }>,
          "type" | "payload"
        >
      | Pick<
          Extract<GameEventInput, { type: "PLAYER_CORRECT_ANSWER" }>,
          "type" | "payload"
        >,
    world = "market",
  ) => {
    ++tick;
    assert.equal(
      source.publish({ ...input, world, tick, id: "ev-" + tick }),
      "accepted",
    );
    return source.snapshot().events.at(-1)!;
  };
}
const start = {
  type: "PLAYER_INTERACT" as const,
  payload: { entityId: "sun" },
};
const by = (kind: QuestCandidate["kind"]) =>
  buildQuestCatalog("beijing", options, fixtures).find(
    (quest) => quest.kind === kind,
  )!;

test("compiler admits four mechanisms, uses full Vietnamese instructions and rejects invalid variants", () => {
  const catalog = buildQuestCatalog(
    "beijing",
    [
      ...options,
      { ...options[0], id: "copy-same-mechanic" },
      { ...options[1], id: "unsupported-stock", item: "water" },
      { ...options[1], id: "impossible-count", quantity: 100 },
      { ...options[1], id: "outside-world", world: "london-cafe" },
      { ...options[2], id: "wrong-portal", portal: "market-scale" },
      { ...options[3], id: "missing-exam", exercise: "does-not-exist" },
    ],
    fixtures,
  );
  assert.deepEqual(
    new Set(catalog.map((quest) => quest.kind)),
    new Set(["recover", "buy", "directions", "challenge"]),
  );
  assert.equal(catalog.length, 4);
  assert.match(
    catalog.find((quest) => quest.kind === "buy")!.instruction,
    /^Bạn hãy mua đúng 2 quả táo tại quầy của Tôn Mỹ\.$/,
  );
});

test("seeded selection respects world, skill, previous claims and order, not label variations", () => {
  const catalog = buildQuestCatalog("beijing", options, fixtures);
  const settings = { experience: "beijing", world: "market" } as const;
  const picked = new Set<string>();
  for (let seed = 0; seed < 50; seed++) {
    const one = chooseProceduralQuest(catalog, "seed-" + seed, settings);
    const two = chooseProceduralQuest(
      [...catalog].reverse(),
      "seed-" + seed,
      settings,
    );
    assert.equal(one?.id, two?.id);
    if (one) picked.add(one.id);
  }
  assert.equal(picked.size, 4);
  assert.equal(
    chooseProceduralQuest(catalog, "x", { ...settings, skills: ["directions"] })
      ?.kind,
    "directions",
  );
  assert.equal(
    chooseProceduralQuest(catalog, "x", {
      ...settings,
      claimed: catalog.map((quest) => quest.rewardId),
    }),
    undefined,
  );
  assert.equal(
    chooseProceduralQuest(catalog, "x", {
      experience: "london",
      world: "london-cafe",
    }),
    undefined,
  );
});

test("retrieve/return requires the right instance, scope, order and receiver; reward is one ledger claim", () => {
  const q = by("recover"),
    emit = emitFor("main-session"),
    other = emitFor("other");
  let session = playProceduralQuest(q, "main-session");
  assert.equal(session.accept(other(start)), false);
  assert.ok(session.accept(emit(start)));
  assert.ok(
    session.accept(
      emit({ type: "PLAYER_INTERACT", payload: { entityId: "fruit-crate" } }),
    ),
  );
  const core = { itemId: "paperBag", count: 1 };
  assert.equal(
    session.accept(
      emit({
        type: "PLAYER_COLLECT_ITEM",
        payload: { ...core, instanceId: "wrong-bag", actionId: "other-bag" },
      }),
    ),
    false,
  );
  const pick = emit({
    type: "PLAYER_COLLECT_ITEM",
    payload: { ...core, instanceId: "market-bag-fixture", actionId: "collect" },
  });
  assert.ok(session.accept(pick));
  session = restoreProceduralQuest(
    q,
    "main-session",
    JSON.parse(JSON.stringify(session.snapshot())),
  )!;
  assert.equal(session.view().completed, 3);
  assert.equal(session.accept(pick), false);
  assert.equal(
    session.accept(
      emit({
        type: "PLAYER_GIVE_ITEM",
        payload: {
          ...core,
          instanceId: "market-bag-fixture",
          npcId: "someone-else",
          actionId: "wrong",
        },
      }),
    ),
    false,
  );
  assert.ok(
    session.accept(
      emit({
        type: "PLAYER_GIVE_ITEM",
        payload: {
          ...core,
          instanceId: "market-bag-fixture",
          npcId: "sun",
          actionId: "give",
        },
      }),
    ),
  );
  assert.equal(session.view().status, "completed");
  const reward = {
    id: session.view().rewardId!,
    type: "credit" as const,
    fen: 100,
  };
  const applied = transactInventory(
    inventoryFromProfile(fresh("market"), "beijing")!,
    reward,
  );
  assert.ok(applied.ok);
  assert.deepEqual(transactInventory(applied.state, reward), {
    ok: false,
    reason: "duplicate",
  });
});

test("buy, directions and contrastive challenge require distinct successful evidence", () => {
  const emit = emitFor("play");
  function open(kind: QuestCandidate["kind"]) {
    const r = playProceduralQuest(by(kind), "play");
    assert.ok(r.accept(emit(start)));
    return r;
  }
  const buy = open("buy");
  assert.equal(
    buy.accept(
      emit({
        type: "PLAYER_COLLECT_ITEM",
        payload: { itemId: "apple", actionId: "take", count: 2 },
      }),
    ),
    false,
  );
  assert.equal(
    buy.accept(
      emit({
        type: "PLAYER_BUY_ITEM",
        payload: {
          itemId: "apple",
          actionId: "wrong-count",
          count: 3,
          vendorId: "sun",
        },
      }),
    ),
    false,
  );
  assert.ok(
    buy.accept(
      emit({
        type: "PLAYER_BUY_ITEM",
        payload: {
          itemId: "apple",
          actionId: "buy",
          count: 2,
          vendorId: "sun",
        },
      }),
    ),
  );
  const directions = open("directions");
  assert.equal(
    directions.accept(
      emit(
        { type: "PLAYER_ENTER_ZONE", payload: { previousWorld: "dongcheng" } },
        "hutong",
      ),
    ),
    false,
  );
  assert.ok(
    directions.accept(
      emit(
        { type: "PLAYER_ENTER_ZONE", payload: { previousWorld: "market" } },
        "hutong",
      ),
    ),
  );
  const challenge = open("challenge");
  const answer = { exerciseId: "fixture-market-question", skillId: "shopping" };
  assert.equal(
    challenge.accept(
      emit({
        type: "PLAYER_CORRECT_ANSWER",
        payload: { ...answer, assisted: true },
      }),
    ),
    false,
  );
  assert.ok(
    challenge.accept(
      emit({
        type: "PLAYER_CORRECT_ANSWER",
        payload: { ...answer, assisted: false },
      }),
    ),
  );
  assert.ok(
    [buy, directions, challenge].every(
      (quest) => quest.view().status === "completed",
    ),
  );
});

test("cancelled and corrupt snapshots cannot issue rewards or advance", () => {
  const quest = by("buy"),
    r = playProceduralQuest(quest, "play"),
    emit = emitFor("play");
  assert.ok(r.cancel());
  assert.equal(r.view().rewardId, undefined);
  assert.equal(r.accept(emit(start)), false);
  assert.equal(restoreProceduralQuest(quest, "other", r.snapshot()), undefined);
  assert.equal(
    restoreProceduralQuest(quest, "play", {
      ...r.snapshot(),
      objectiveKey: "wrong",
    }),
    undefined,
  );
  assert.equal(
    restoreProceduralQuest(quest, "play", r.snapshot())?.view().status,
    "cancelled",
  );
});
