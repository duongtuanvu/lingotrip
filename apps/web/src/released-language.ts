import { useEffect, useState } from "react";
import type { Revision, Link } from "../../../packages/language/model.ts";
import { packsById } from "../../../packages/language/packs.ts";
import { validateRevision } from "../../../packages/language/schema.ts";
import type { Word } from "../../../packages/core/vocabulary.ts";

export type LessonWord = Omit<Word, "level"> & {
  level: string;
  locale: string;
  audio: { path: string; rate: "normal" | "slow" }[];
};
const empty = {
  words: new Map<string, LessonWord>(),
  byPoint: new Map<string, string[]>(),
  messages: new Map<string, Revision<"dialogue">>(),
  exercises: new Map<string, Revision<"exercise">[]>(),
  state: "empty" as "empty" | "loading" | "loaded" | "unavailable",
};
const refKey = (r: Link) => r.id + "@" + r.version;
function project(raw: unknown, locale: string, scene: string): typeof empty {
  if (!raw || typeof raw !== "object") return empty;
  const data = (raw as { data?: { records?: unknown } }).data;
  if (!Array.isArray(data?.records) || data.records.length > 48) return empty;
  const records = data.records as Revision[];
  if (
    records.some(
      (r) =>
        !r ||
        r.status !== "PUBLISHED" ||
        r.locale !== locale ||
        typeof r.id !== "string" ||
        !Number.isSafeInteger(r.version) ||
        validateRevision(r, packsById).length !== 0,
    )
  )
    return empty;
  const all = new Map(records.map((r) => [refKey(r), r]));
  if (
    all.size !== records.length ||
    new Set(records.map((r) => r.id)).size !== records.length
  )
    return empty;
  const words = new Map<string, LessonWord>(),
    byPoint = new Map<string, string[]>(),
    messages = new Map<string, Revision<"dialogue">>(),
    exercises = new Map<string, Revision<"exercise">[]>();
  for (const lesson of records) {
    if (lesson.kind !== "lesson") continue;
    for (const point of lesson.payload.interactions) {
      if (point.sceneId !== scene) continue;
      const ids = byPoint.get(point.entityId) ?? [];
      const pointIds = new Set(point.units.map(refKey));
      const cards = exercises.get(point.entityId) ?? [];
      for (const link of lesson.payload.units) {
        const unit = all.get(refKey(link));
        if (
          unit?.kind === "exercise" &&
          unit.payload.prerequisites.length &&
          unit.payload.prerequisites.every((p) => all.has(refKey(p))) &&
          unit.payload.prerequisites.some((p) => pointIds.has(refKey(p))) &&
          !cards.some((x) => refKey(x) === refKey(unit))
        )
          cards.push(unit);
      }
      exercises.set(point.entityId, cards);

      for (const ref of point.units) {
        const r = all.get(refKey(ref));
        if (r?.kind === "dialogue" && !messages.has(point.entityId))
          messages.set(point.entityId, r);
        if (r?.kind !== "vocabulary") continue;
        const p = r.payload,
          d = p.details;
        const ex = p.examples
          .map((l) => all.get(refKey(l)))
          .find((q) => q?.kind === "example");
        const audio = p.pronunciations.flatMap((l) => {
          const q = all.get(refKey(l));
          if (q?.kind !== "pronunciation") return [];
          return q.payload.audio.flatMap((a) => {
            const v = all.get(refKey(a));
            return v?.kind === "audio" &&
              v.payload.speakerLocale === locale &&
              /^\/audio\/[a-z0-9/_-]+\.(mp3|ogg|wav)$/u.test(
                v.payload.assetPath,
              ) &&
              !v.payload.assetPath.includes("//")
              ? [{ path: v.payload.assetPath, rate: v.payload.rate }]
              : [];
          });
        });
        words.set(r.id, {
          id: r.id,
          zh: p.lemma,
          pinyin:
            d?.language === "zh"
              ? d.pinyin
              : d?.language === "ko"
                ? (d.romanization ?? "")
                : d?.language === "en"
                  ? (d.ipa ?? "")
                  : "",
          vi: p.senses[0]?.meaningVi ?? "",
          type: p.partOfSpeech,
          topic:
            packsById
              .get(r.language)
              ?.topics.find((t) => t.id === r.topicIds[0])?.labelVi ?? "",
          level: r.levelId ?? "Từ vựng",
          example: ex?.kind === "example" ? ex.payload.text : "",
          translation: ex?.kind === "example" ? ex.payload.translationVi : "",
          locale,
          audio,
        });
        if (!ids.includes(r.id)) ids.push(r.id);
      }
      byPoint.set(point.entityId, ids);
    }
  }
  return { words, byPoint, messages, exercises, state: "loaded" };
}
export function useReleasedLanguage(
  locale: string,
  scene: string,
  active: string,
) {
  const key = locale + "/" + scene + "/" + active;
  const [data, setData] = useState<{ key: string; value: typeof empty }>();
  useEffect(() => {
    if (!active) return;
    let abort: AbortController | undefined;
    const clear = () => {
      abort?.abort();
      setData({ key, value: { ...empty, state: "unavailable" } });
    };
    const fetchCurrent = () => {
      abort?.abort();
      if (!navigator.onLine) {
        clear();
        return;
      }
      const current = new AbortController();
      abort = current;
      setData({ key, value: { ...empty, state: "loading" } });
      void fetch(
        "/api/v1/language/" +
          encodeURIComponent(locale) +
          "/" +
          encodeURIComponent(scene),
        { signal: current.signal, cache: "no-store" },
      )
        .then(async (r) => {
          if (!r.ok) throw new Error("Language load failed");
          const value = project(await r.json(), locale, scene);
          if (!current.signal.aborted) setData({ key, value });
        })
        .catch(() => {
          if (!current.signal.aborted) clear();
        });
    };
    const visibility = () => {
      if (document.visibilityState === "visible") fetchCurrent();
      else clear();
    };
    fetchCurrent();
    window.addEventListener("offline", clear);
    window.addEventListener("online", fetchCurrent);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      abort?.abort();
      window.removeEventListener("offline", clear);
      window.removeEventListener("online", fetchCurrent);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [locale, scene, active, key]);
  return !active
    ? empty
    : data?.key === key
      ? data.value
      : { ...empty, state: "loading" as const };
}
