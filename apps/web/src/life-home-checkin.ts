import { readApartmentLease } from "../../../packages/core/life-apartment-lease.ts";
import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { lifeHome, lifeWorldById } from "../../../packages/core/life-worlds.ts";
import { canStand, type Point } from "../../../packages/core/world.ts";
import { lifeApartmentLayout } from "./life-apartment.ts";
import { loadLifeCharacter } from "./life-character-save.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import {
  lifeHomeCheckinCopy,
  type LifeHomeCheckinReplyId,
  type LifeHomeCheckinTopic,
} from "./life-home-checkin-copy.ts";

export const lifeHomeCheckinKey = "lingotrip:life:event:v1:china:home-checkin";
export const lifeHomeCheckinContacts = {
  relative: { vi: "Người thân", topic: "settling" },
  friend: { vi: "Bạn bè", topic: "practice" },
} as const satisfies Record<
  string,
  { vi: string; topic: LifeHomeCheckinTopic }
>;
export type LifeHomeCheckinContact = keyof typeof lifeHomeCheckinContacts;

export type LifeHomeCheckinScope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  preview: unknown;
  phonePreview: unknown;
  clockPreview: unknown;
}>;
export type LifeHomeCheckinPresence = LifeHomeCheckinScope &
  Readonly<{
    active: boolean;
    layered: boolean;
    navigating: boolean;
    sceneEpoch: number;
    player: Point;
  }>;

type Version = Readonly<{
  leaseId: string;
  revision: number;
  profileRevision: number;
}>;
type Contact = Readonly<{
  contact: LifeHomeCheckinContact;
  topic: LifeHomeCheckinTopic;
}>;
export type LifeHomeCheckinAvailable = Version &
  (
    | Readonly<{ state: "offered" | "declined" }>
    | (Contact & Readonly<{ state: "chosen" }>)
    | (Contact &
        Readonly<{ state: "completed"; replyId: LifeHomeCheckinReplyId }>)
  );
export type LifeHomeCheckinView =
  | LifeHomeCheckinAvailable
  | Readonly<{ state: "unavailable" }>;
export type LifeHomeCheckinAction = Readonly<{
  expected: Version & Pick<LifeHomeCheckinAvailable, "state">;
  sceneEpoch: number;
}> &
  (
    | { type: "choose"; contact: LifeHomeCheckinContact }
    | { type: "decline" | "revisit" }
    | { type: "reply"; replyId: LifeHomeCheckinReplyId }
  );
type Write = LifeHomeCheckinView | Readonly<{ state: "invalid" | "changed" }>;

type RowBase = Readonly<{
  version: 1;
  leaseId: string;
  revision: number;
  day: number;
}>;
type Row = RowBase &
  (
    | Readonly<{ state: "offered" | "declined" }>
    | Readonly<{ state: "chosen"; contact: LifeHomeCheckinContact }>
    | Readonly<{
        state: "completed";
        contact: LifeHomeCheckinContact;
        replyId: LifeHomeCheckinReplyId;
      }>
  );

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
const home = { destination: "china", world: lifeHome.world } as const;
const profileKey = "lingotrip:life:character:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const baseWorld = lifeWorldById(home.destination, home.world);
const apartment = baseWorld && lifeApartmentLayout(baseWorld);
const unavailable = { state: "unavailable" } as const;
const leasePattern = /^life-expense-apartment-lease-d([1-9][0-9]{0,12})$/u;

function scoped(scope: LifeHomeCheckinScope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === home.destination &&
    scope.world === home.world &&
    scope.preview === true &&
    scope.phonePreview === true &&
    scope.clockPreview === true
  );
}
function atHome(epoch: number, live?: LifeHomeCheckinPresence) {
  return (
    !!live &&
    scoped(live) &&
    live.active === true &&
    live.layered === true &&
    live.navigating === false &&
    live.sceneEpoch === epoch &&
    !!apartment &&
    !!live.player &&
    Number.isFinite(live.player.x) &&
    Number.isFinite(live.player.y) &&
    canStand(apartment, live.player)
  );
}
function positive(number: unknown): number is number {
  return (
    typeof number === "number" && Number.isSafeInteger(number) && number > 0
  );
}
function leaseDay(id: unknown) {
  if (typeof id !== "string") return;
  const date = Number(leasePattern.exec(id)?.[1]);
  if (positive(date)) return date;
}
function isContact(contact: unknown): contact is LifeHomeCheckinContact {
  return (
    typeof contact === "string" &&
    Object.hasOwn(lifeHomeCheckinContacts, contact)
  );
}
function isReply(
  contact: LifeHomeCheckinContact,
  reply: unknown,
): reply is LifeHomeCheckinReplyId {
  return lifeHomeCheckinCopy[
    lifeHomeCheckinContacts[contact].topic
  ].replies.some(({ id }) => id === reply);
}
function parse(raw: unknown): Row | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const data = raw as Record<string, unknown>;
  const start = leaseDay(data.leaseId);
  if (
    data.version !== 1 ||
    typeof data.leaseId !== "string" ||
    !start ||
    !positive(data.revision) ||
    !positive(data.day) ||
    data.day < start
  )
    return;
  const n = Object.keys(data).length;
  const base = {
    version: 1,
    leaseId: data.leaseId,
    revision: data.revision,
    day: data.day,
  } as const;
  if ((data.state === "offered" || data.state === "declined") && n === 5)
    return { ...base, state: data.state };
  if (!isContact(data.contact)) return;
  if (data.state === "chosen" && n === 6)
    return { ...base, state: data.state, contact: data.contact };
  if (
    data.state === "completed" &&
    n === 7 &&
    isReply(data.contact, data.replyId)
  )
    return {
      ...base,
      state: data.state,
      contact: data.contact,
      replyId: data.replyId,
    };
}
function load(scope: LifeHomeCheckinScope | undefined, storage: IO) {
  if (!scoped(scope)) return;
  const profile = loadLifeCharacter(home.destination, storage);
  const wallet = loadLifeWallet(home, storage);
  const clock = loadLifeClock(home, storage);
  if (
    profile.state !== "saved" ||
    wallet.state !== "saved" ||
    clock.state !== "saved"
  )
    return;
  const lease = readApartmentLease(home, wallet.inventory, clock.clock);
  if (!lease) return;
  const day = readLifeCalendar(clock.clock).day;
  const raw = storage.getItem(lifeHomeCheckinKey);
  const existing = raw === null ? undefined : parse(JSON.parse(raw));
  if (raw !== null && !existing) return;
  const previousLeaseDay = existing && leaseDay(existing.leaseId);
  if (
    existing &&
    (!previousLeaseDay ||
      existing.day > day ||
      (existing.leaseId !== lease.id && previousLeaseDay >= lease.startDay))
  )
    return;
  const row = existing?.leaseId === lease.id ? existing : undefined;
  return {
    day,
    row,
    version: {
      leaseId: lease.id,
      revision: row?.revision ?? 0,
      profileRevision: profile.value.revision,
    },
  };
}
function view(version: Version, row?: Row): LifeHomeCheckinAvailable {
  if (!row) return { ...version, state: "offered" };
  if ("contact" in row) {
    const contact = row.contact;
    const topic = lifeHomeCheckinContacts[contact].topic;
    if (row.state === "completed")
      return {
        ...version,
        contact,
        topic,
        state: row.state,
        replyId: row.replyId,
      };
    return { ...version, contact, topic, state: row.state };
  }
  return { ...version, state: row.state };
}
export function readLifeHomeCheckin(
  scope: LifeHomeCheckinScope | undefined,
  storage: IO,
): LifeHomeCheckinView {
  try {
    const live = load(scope, storage);
    return live ? view(live.version, live.row) : unavailable;
  } catch {
    return unavailable;
  }
}

export async function writeLifeHomeCheckin(
  scope: LifeHomeCheckinScope | undefined,
  action: LifeHomeCheckinAction,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => LifeHomeCheckinPresence | undefined,
): Promise<Write> {
  const clockKey = lifeClockStorageKey(home);
  if (!clockKey || !locks || !scoped(scope)) return unavailable;
  if (
    !action ||
    !action.expected ||
    !Number.isSafeInteger(action.sceneEpoch) ||
    action.sceneEpoch < 0 ||
    !leaseDay(action.expected.leaseId) ||
    !positive(action.expected.profileRevision) ||
    !Number.isSafeInteger(action.expected.revision) ||
    action.expected.revision < 0
  )
    return { state: "invalid" };
  const chosen = { ...action, expected: { ...action.expected } };
  try {
    // Match the existing clock → wallet → character order used by outfit writes.
    return await locks.request(clockKey, () =>
      locks.request(walletKey, () =>
        locks.request(profileKey, () =>
          locks.request(lifeHomeCheckinKey, (): Write => {
            const live = load(scope, storage);
            if (!live || !atHome(chosen.sceneEpoch, getPresence()))
              return unavailable;
            const current = view(live.version, live.row);
            if (
              current.state !== chosen.expected.state ||
              current.leaseId !== chosen.expected.leaseId ||
              current.revision !== chosen.expected.revision ||
              current.profileRevision !== chosen.expected.profileRevision
            )
              return { state: "changed" };
            if (current.revision === Number.MAX_SAFE_INTEGER)
              return { state: "invalid" };
            const base = {
              version: 1,
              leaseId: current.leaseId,
              revision: current.revision + 1,
              day: live.day,
            } as const;
            let next: Row;
            if (
              chosen.type === "choose" &&
              current.state === "offered" &&
              isContact(chosen.contact)
            )
              next = { ...base, state: "chosen", contact: chosen.contact };
            else if (
              chosen.type === "decline" &&
              (current.state === "offered" || current.state === "chosen")
            )
              next = { ...base, state: "declined" };
            else if (chosen.type === "revisit" && current.state === "declined")
              next = { ...base, state: "offered" };
            else if (
              chosen.type === "reply" &&
              current.state === "chosen" &&
              isReply(current.contact, chosen.replyId)
            )
              next = {
                ...base,
                state: "completed",
                contact: current.contact,
                replyId: chosen.replyId,
              };
            else return { state: "invalid" };
            storage.setItem(lifeHomeCheckinKey, JSON.stringify(next));
            return view({ ...live.version, revision: next.revision }, next);
          }),
        ),
      ),
    );
  } catch {
    return unavailable;
  }
}
