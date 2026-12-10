import {
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import { hotelNoteTarget, readHotelNote } from "./life-hotel-note.ts";

export const lifePhoneStudyNoteKey = "lingotrip:life:phone-study-note:v1:china";
export const lifePhoneStudyNoteMaxLength = 280;
const maxDay = Math.floor(Number.MAX_SAFE_INTEGER / LIFE_MINUTES_PER_DAY) + 1;
const sourceScope = {
  destination: "china",
  world: hotelNoteTarget.world,
} as const;
const phraseId = "service-hot-water";

type Scope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  preview: unknown;
}>;
type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Note = Readonly<{ text: string; reminderDay?: number }>;
export type LifePhoneStudyNote =
  | { state: "unavailable" }
  | { state: "empty"; revision: number }
  | { state: "saved"; revision: number; note: Note; due: boolean };
export type LifePhoneStudyNoteAction =
  | Readonly<{
      type: "save";
      expectedRevision: number;
      text: string;
      remindTomorrow: boolean;
      keepReminder?: boolean;
    }>
  | Readonly<{ type: "remove"; expectedRevision: number }>;
export type LifePhoneStudyNoteWrite =
  | LifePhoneStudyNote
  | { state: "invalid" | "changed" };
type Row = Readonly<{
  version: 1;
  phraseId: typeof phraseId;
  revision: number;
  note: Note | null;
}>;

function phoneScope(scope?: Scope) {
  return scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.preview === true &&
    typeof scope.world === "string"
    ? { destination: "china" as const, world: scope.world }
    : undefined;
}
function normalizeText(raw: unknown): string | undefined {
  if (typeof raw !== "string") return;
  const text = raw.trim();
  if (
    !text ||
    [...text].length > lifePhoneStudyNoteMaxLength ||
    /[\p{Cc}\p{Cs}]/u.test(text.replace(/[\n\t]/gu, "")) ||
    !/[^\p{Cf}\s]/u.test(text)
  )
    return;
  return text;
}
const safe = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n);
function record(data: unknown): data is Record<string, unknown> {
  return !!data && typeof data === "object" && !Array.isArray(data);
}
function keys(
  data: Record<string, unknown>,
  required: string[],
  optional: string[] = [],
) {
  return (
    required.every((k) => Object.hasOwn(data, k)) &&
    Object.keys(data).every((k) => required.includes(k) || optional.includes(k))
  );
}
function decodeStored(raw: string | null): Row | undefined {
  if (raw === null) return { version: 1, phraseId, revision: 0, note: null };
  const row: unknown = JSON.parse(raw);
  if (
    !record(row) ||
    !keys(row, ["version", "phraseId", "revision", "note"]) ||
    row.version !== 1 ||
    row.phraseId !== phraseId ||
    !safe(row.revision) ||
    row.revision <= 0
  )
    return;
  if (row.note === null)
    return { version: 1, phraseId, revision: row.revision, note: null };
  if (!record(row.note) || !keys(row.note, ["text"], ["reminderDay"])) return;
  const text = normalizeText(row.note.text);
  if (text === undefined || row.note.text !== text) return;
  const day = row.note.reminderDay;
  if (day !== undefined && (!safe(day) || day < 2 || day > maxDay)) return;
  return {
    version: 1,
    phraseId,
    revision: row.revision,
    note: day === undefined ? { text } : { text, reminderDay: day },
  };
}

function load(scope: Scope | undefined, storage: StorageIO) {
  const at = phoneScope(scope);
  if (!at) return;
  const clock = loadLifeClock(at, storage);
  if (clock.state !== "saved") return;
  const proof = readHotelNote(sourceScope, storage);
  if (proof.state !== "read" || proof.phrase.id !== phraseId) return;
  try {
    const row = decodeStored(storage.getItem(lifePhoneStudyNoteKey));
    if (!row) return;
    const { day } = readLifeCalendar(clock.clock);
    return { row, day };
  } catch {
    return;
  }
}
function view(row: Row, day: number): LifePhoneStudyNote {
  return row.note
    ? {
        state: "saved",
        revision: row.revision,
        note: row.note,
        due: row.note.reminderDay !== undefined && day >= row.note.reminderDay,
      }
    : { state: "empty", revision: row.revision };
}
export function readLifePhoneStudyNote(
  scope: Scope | undefined,
  storage: StorageIO,
): LifePhoneStudyNote {
  const current = load(scope, storage);
  return current ? view(current.row, current.day) : { state: "unavailable" };
}

export async function writeLifePhoneStudyNote(
  scope: Scope | undefined,
  action: LifePhoneStudyNoteAction,
  storage: StorageIO,
  locks?: Locks,
  canCommit?: () => boolean,
): Promise<LifePhoneStudyNoteWrite> {
  const at = phoneScope(scope);
  const clockKey = at && lifeClockStorageKey(at);
  if (!clockKey || !locks) return { state: "unavailable" };
  if (!action || !safe(action.expectedRevision) || action.expectedRevision < 0)
    return { state: "invalid" };
  const expectedRevision = action.expectedRevision;
  const type = action.type;
  if (type !== "save" && type !== "remove") return { state: "invalid" };
  const text = type === "save" ? normalizeText(action.text) : undefined;
  const remind = type === "save" ? action.remindTomorrow : false;
  const keep = type === "save" ? action.keepReminder : undefined;
  if (
    type === "save" &&
    (text === undefined ||
      typeof remind !== "boolean" ||
      (keep !== undefined && typeof keep !== "boolean") ||
      (keep === true && remind === true))
  )
    return { state: "invalid" };
  try {
    if (canCommit && canCommit() !== true) return { state: "unavailable" };
    // Keep the canonical day stable until the note is committed. A tombstone
    // increments the revision so old edit forms cannot recreate removed data.
    return await locks.request(clockKey, () =>
      locks.request(lifePhoneStudyNoteKey, (): LifePhoneStudyNoteWrite => {
        if (canCommit && canCommit() !== true) return { state: "unavailable" };
        const current = load(scope, storage);
        if (!current) return { state: "unavailable" };
        const { row, day } = current;
        if (row.revision !== expectedRevision) return { state: "changed" };
        if (type === "remove" && !row.note) return { state: "invalid" };
        if (
          row.revision === Number.MAX_SAFE_INTEGER ||
          (remind && day >= maxDay)
        )
          return { state: "invalid" };
        const reminderDay = remind
          ? day + 1
          : keep
            ? row.note?.reminderDay
            : undefined;
        const note =
          type === "remove" || text === undefined
            ? null
            : reminderDay === undefined
              ? { text }
              : { text, reminderDay };
        const next = {
          version: 1,
          phraseId,
          revision: row.revision + 1,
          note,
        } as const;
        storage.setItem(lifePhoneStudyNoteKey, JSON.stringify(next));
        return view(next, day);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}
