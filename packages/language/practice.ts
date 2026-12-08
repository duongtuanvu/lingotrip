import { normalizeWordSearch } from "./search.ts";

const minute = 60_000;
const day = 24 * 60 * minute;
export const reviewIntervals = [1, 3, 7, 14, 30].map((days) => days * day);
export const retryInterval = 10 * minute;
export type ReviewEntry = { stage: number; due: number };
export type ReviewBook = Record<string, ReviewEntry>;
const safeId = /^[a-z0-9][a-z0-9-]{0,99}$/u;
export const memoryStage = 3;

export function readReviewBook(value: unknown): ReviewBook {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as { version?: number; entries?: unknown };
  if (
    input.version !== 1 ||
    !input.entries ||
    typeof input.entries !== "object"
  )
    return {};
  return Object.fromEntries(
    Object.entries(input.entries)
      .slice(0, 2000)
      .filter(([id, entry]) => {
        if (!safeId.test(id) || !entry || typeof entry !== "object")
          return false;
        const e = entry as Partial<ReviewEntry>;
        return (
          typeof e.stage === "number" &&
          Number.isInteger(e.stage) &&
          e.stage >= 0 &&
          e.stage <= reviewIntervals.length &&
          typeof e.due === "number" &&
          Number.isSafeInteger(e.due) &&
          e.due > 0
        );
      }),
  );
}

export function dueWords(
  seen: readonly string[],
  available: ReadonlySet<string>,
  book: ReviewBook,
  now: number,
) {
  return [...new Set(seen)]
    .filter(
      (id) =>
        safeId.test(id) &&
        available.has(id) &&
        (!book[id] || book[id].due <= now),
    )
    .sort((a, b) => (book[a]?.due ?? now) - (book[b]?.due ?? now));
}

export function reviewWord(
  book: ReviewBook,
  id: string,
  remembered: boolean,
  now: number,
  eligible: ReadonlySet<string>,
) {
  if (
    !eligible.has(id) ||
    !safeId.test(id) ||
    !Number.isSafeInteger(now) ||
    now <= 0 ||
    now > Number.MAX_SAFE_INTEGER - 30 * day ||
    (book[id] && book[id].due > now)
  )
    return book;
  const stage = remembered
    ? Math.min((book[id]?.stage ?? 0) + 1, reviewIntervals.length)
    : 0;
  const due = now + (stage ? reviewIntervals[stage - 1] : retryInterval);
  return { ...book, [id]: { stage, due } };
}

type OptionWord = {
  id: string;
  zh: string;
  vi: string;
  pinyin: string;
  locale?: string;
};
function hash(s: string) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}

export function practiceOptions<T extends OptionWord>(
  word: T,
  pool: Iterable<T>,
  kind: "read" | "translate" | "listen",
) {
  const choices = [word];
  const zh = new Set([word.zh.trim()]);
  const vi = new Set([normalizeWordSearch(word.vi)]);
  const pinyin = new Set([normalizeWordSearch(word.pinyin)]);
  const weight = (w: T) => hash(word.id + ":" + w.id + ":" + kind);
  const meaning = normalizeWordSearch(word.vi);
  for (const x of [...pool].sort((a, b) => weight(a) - weight(b))) {
    const xvi = normalizeWordSearch(x.vi),
      py = normalizeWordSearch(x.pinyin);
    if (
      !xvi ||
      !x.zh.trim() ||
      zh.has(x.zh.trim()) ||
      vi.has(xvi) ||
      xvi.includes(meaning) ||
      meaning.includes(xvi) ||
      (kind === "listen" && (py ? pinyin.has(py) : word.locale !== "en-GB"))
    )
      continue;
    choices.push(x);
    zh.add(x.zh.trim());
    vi.add(xvi);
    pinyin.add(py);
    if (choices.length === 3) break;
  }
  return choices.sort(
    (a, b) => hash(kind + a.id + word.id) - hash(kind + b.id + word.id),
  );
}

export const sentencePieces: Readonly<Record<string, readonly string[]>> = {
  luggage: ["我的行李", "在", "这里"],
  suitcase: ["这个", "行李箱", "是我的"],
  carousel: ["我的行李", "在", "三号行李转盘"],
  apple: ["我想", "买", "两个苹果"],
  hotel: ["酒店", "就", "在前面"],
  park: ["我们", "在公园", "散步"],
  "room-card": ["这", "是", "您的房卡"],
  "scenic-map": ["您能", "给我", "一张博物馆的地图", "吗"],
  "service-bread": ["我", "买了", "两片面包", "当早餐"],
  "service-cow-milk": ["您能", "帮我", "拿一瓶牛奶", "吗"],
  "daily-coffee": ["我想", "买", "一杯不加糖的咖啡"],
  tea: ["我想", "买", "一瓶茶"],
};

export function assemblyFor(word: {
  id: string;
  example: string;
  translation: string;
}) {
  const pieces = sentencePieces[word.id];
  if (
    !pieces ||
    !word.translation.trim() ||
    word.example.trim().replace(/[。！？]$/u, "") !== pieces.join("")
  )
    return;
  return pieces;
}
