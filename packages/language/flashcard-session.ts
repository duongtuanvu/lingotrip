import { dueWords, memoryStage, type ReviewBook } from "./practice.ts";

export const flashcardSessionSize = 10;

type Card = Readonly<{
  id: string;
  locale: string;
  topic: string;
  zh: string;
  vi: string;
}>;
type Selection = Readonly<{
  locale: string;
  topic?: string;
  onlyDue?: boolean;
}>;

/**
 * Prepare a finite session from the validated, published catalog for an experience.
 * A word need not have been discovered in Travel; opening this deck does not
 * mutate the Travel notebook. The caller grades with reviewWord + its usual
 * per-experience review store. Scheduled cards always come before new cards.
 */
export function flashcardDeck(
  published: Iterable<Card>,
  selection: Selection,
  book: ReviewBook,
  now: number,
) {
  const topics = new Map<string, number>();
  const available = new Set<string>();
  const unique = new Set<string>();
  for (const card of published) {
    if (
      card.locale !== selection.locale ||
      unique.has(card.id) ||
      !card.zh.trim() ||
      !card.vi.trim()
    )
      continue;
    unique.add(card.id);
    const topic = card.topic.trim() || "Chưa phân chủ đề";
    topics.set(topic, (topics.get(topic) ?? 0) + 1);
    if (!selection.topic || selection.topic === topic) available.add(card.id);
  }
  const queued = dueWords([...available], available, book, now);
  const due = queued.filter((id) => Object.hasOwn(book, id));
  const fresh = queued.filter((id) => !Object.hasOwn(book, id));
  let nextDue: number | undefined;
  let remembered = 0;
  for (const id of available) {
    const entry = book[id];
    if (!entry) continue;
    if (entry.stage >= memoryStage) remembered++;
    if (entry.due > now && (nextDue === undefined || entry.due < nextDue))
      nextDue = entry.due;
  }
  const ids = (selection.onlyDue ? due : [...due, ...fresh]).slice(
    0,
    flashcardSessionSize,
  );
  return {
    ids,
    eligible: new Set(ids),
    topics: [...topics]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => a.label.localeCompare(b.label, "vi")),
    total: available.size,
    due: due.length,
    fresh: fresh.length,
    remembered,
    nextDue,
  };
}
