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
  // True only when the network failed, never when the server refused content.
  offline: false,
};
const refKey = (r: Link) => r.id + "@" + r.version;
function project(
  raw: unknown,
  locale: string,
  scene: string,
  catalog: boolean,
): typeof empty {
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
  function readWord(r: Revision<"vocabulary">) {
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
          /^\/audio\/[a-z0-9/_-]+\.(mp3|ogg|wav)$/u.test(v.payload.assetPath) &&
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
        packsById.get(r.language)?.topics.find((t) => t.id === r.topicIds[0])
          ?.labelVi ?? "",
      level: r.levelId ?? "Từ vựng",
      example: ex?.kind === "example" ? ex.payload.text : "",
      translation: ex?.kind === "example" ? ex.payload.translationVi : "",
      locale,
      audio,
    });
  }
  if (catalog) {
    for (const r of records) if (r.kind === "vocabulary") readWord(r);
  }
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
        readWord(r);
        if (!ids.includes(r.id)) ids.push(r.id);
      }
      byPoint.set(point.entityId, ids);
    }
  }
  return {
    words,
    byPoint,
    messages,
    exercises,
    state: "loaded",
    offline: false,
  };
}
export function useReleasedLanguage(
  locale: string,
  scene: string,
  active: string,
  point?: string,
  catalog = false,
) {
  const scope = catalog ? "catalog" : scene;
  const key = locale + "/" + scope + "/" + active + "/" + (point ?? "");
  const [data, setData] = useState<{ key: string; value: typeof empty }>();
  useEffect(() => {
    if (!active) return;
    let abort: AbortController | undefined;
    let loaded = false;
    const clear = (offline = !navigator.onLine) => {
      abort?.abort();
      loaded = false;
      setData({ key, value: { ...empty, state: "unavailable", offline } });
    };
    const disconnected = () => clear(true);
    const fetchCurrent = () => {
      abort?.abort();
      if (!navigator.onLine) {
        disconnected();
        return;
      }
      const current = new AbortController();
      abort = current;
      // Recheck an open notebook in place, so a round survives switching apps.
      if (!loaded) setData({ key, value: { ...empty, state: "loading" } });
      const url =
        "/api/v1/language/" +
        encodeURIComponent(locale) +
        "/" +
        encodeURIComponent(scope);
      void (async () => {
        let page = 0;
        let version: string | undefined;
        const words = new Map<string, LessonWord>();
        while (!current.signal.aborted) {
          const query = catalog
            ? "?page=" + page
            : point === undefined
              ? ""
              : "?point=" + encodeURIComponent(point);
          const response = await fetch(url + query, {
            signal: current.signal,
            cache: "no-store",
          }).catch(() => undefined);
          if (current.signal.aborted) return;
          if (!response) {
            disconnected();
            return;
          }
          if (!response.ok) throw new Error("Language load failed");
          const raw = (await response.json()) as {
            data?: { next?: unknown; version?: unknown };
          };
          if (current.signal.aborted) return;
          const value = project(raw, locale, scene, catalog);
          if (!catalog) {
            setData({ key, value });
            return;
          }
          const found = raw?.data?.version;
          if (
            value.state !== "loaded" ||
            typeof found !== "string" ||
            (version !== undefined && version !== found)
          )
            throw new Error("Incomplete catalog");
          version = found;
          for (const [id, word] of value.words) words.set(id, word);
          const next = raw?.data?.next;
          if (next === null || next === undefined) {
            loaded = true;
            setData({ key, value: { ...empty, words, state: "loaded" } });
            return;
          }
          if (next !== page + 1 || page >= 255)
            throw new Error("Invalid catalog cursor");
          page++;
        }
      })().catch(() => {
        if (!current.signal.aborted) clear();
      });
    };
    const visibility = () => {
      if (document.visibilityState === "visible") fetchCurrent();
      else if (!catalog) clear();
    };
    fetchCurrent();
    window.addEventListener("offline", disconnected);
    window.addEventListener("online", fetchCurrent);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      abort?.abort();
      window.removeEventListener("offline", disconnected);
      window.removeEventListener("online", fetchCurrent);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [locale, scene, active, point, key, scope, catalog]);
  return !active
    ? empty
    : data?.key === key
      ? data.value
      : { ...empty, state: "loading" as const };
}
