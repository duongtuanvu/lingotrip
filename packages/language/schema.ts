import { kinds, statuses, type Pack, type Revision } from "./model.ts";
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;
const arr = (v: unknown): v is unknown[] => Array.isArray(v);
const strings = (v: unknown) => arr(v) && v.every(str);
const version = (v: unknown) => Number.isSafeInteger(v) && Number(v) > 0;
const slug = (v: unknown) => str(v) && /^[a-z0-9][a-z0-9-]{0,99}$/u.test(v);
const link = (v: unknown) => record(v) && slug(v.id) && version(v.version);
const fields = {
  vocabulary: ["lemma", "partOfSpeech"],
  grammar: ["form", "explanationVi"],
  pattern: ["text", "meaningVi"],
  example: ["text", "translationVi"],
  dialogue: ["npcRole", "locationId", "relationship", "goal", "contextVi"],
  response: ["text", "meaningVi"],
  pronunciation: ["text", "notation", "transcription"],
  audio: ["transcript", "assetPath", "digest", "rate", "speakerLocale"],
  culture: ["claim", "contextVi", "caveatVi"],
  lesson: ["locationId"],
  exercise: ["prompt", "explanationVi"],
} as const;
const source = (v: unknown) =>
  record(v) &&
  slug(v.sourceId) &&
  str(v.sourceVersion) &&
  str(v.field) &&
  str(v.locator);
const answer = (v: unknown) =>
  record(v) &&
  str(v.text) &&
  str(v.locale) &&
  str(v.rationaleVi) &&
  [
    "correct",
    "variant",
    "alternative",
    "unnatural",
    "out-of-context",
    "incorrect",
  ].includes(String(v.classification));
const links = (v: unknown) => arr(v) && v.every(link);
export function validatePack(pack: Pack): string[] {
  const errors: string[] = [];
  const unique = (ids: string[]) => new Set(ids).size === ids.length;
  if (
    pack.schemaVersion !== 1 ||
    !slug(pack.id) ||
    !str(pack.version) ||
    !str(pack.nameVi)
  )
    errors.push("pack");
  if (
    !pack.variants.length ||
    !unique(pack.variants.map((v) => v.id)) ||
    pack.variants.some(
      (v) =>
        !str(v.locale) ||
        !str(v.dialect) ||
        !v.scripts.length ||
        !v.territories.length,
    )
  )
    errors.push("variants");
  if (
    !pack.curricula.length ||
    !unique(pack.curricula.map((c) => c.id + "@" + c.version)) ||
    pack.curricula.some(
      (c) =>
        !slug(c.id) ||
        !str(c.version) ||
        !c.levels.length ||
        !unique(c.levels) ||
        !c.reference.startsWith("https://"),
    )
  )
    errors.push("curricula");
  if (
    !unique(pack.topics.map((t) => t.id)) ||
    !unique(pack.objectives.map((o) => o.id)) ||
    pack.objectives.some((o) => !pack.topics.some((t) => t.id === o.topicId))
  )
    errors.push("objectives");
  if (
    pack.acceptedVariantIds.some(
      (id) => !pack.variants.some((v) => v.id === id),
    )
  )
    errors.push("acceptedVariantIds");
  return errors;
}
export function validateRevision(
  value: unknown,
  packs: ReadonlyMap<string, Pack>,
): string[] {
  const errors: string[] = [];
  if (!record(value)) return ["record"];
  const x = value;
  if (!slug(x.id) || !version(x.version)) errors.push("identity");
  if (!kinds.includes(x.kind as Revision["kind"])) return [...errors, "kind"];
  if (!statuses.includes(x.status as Revision["status"])) errors.push("status");
  if (
    !["legacy", "editorial", "import", "ai-draft"].includes(
      String(x.provenance),
    )
  )
    errors.push("provenance");
  if (
    !["neutral", "casual", "polite", "formal"].includes(String(x.register)) ||
    !str(x.contextVi)
  )
    errors.push("context");
  const pack = str(x.language) ? packs.get(x.language) : undefined;
  const c = pack?.curricula.find(
    (c) => c.id === x.curriculumId && c.version === x.curriculumVersion,
  );
  if (!pack?.variants.some((v) => v.locale === x.locale)) errors.push("locale");
  if (
    !c ||
    (x.levelId !== null && (!str(x.levelId) || !c.levels.includes(x.levelId)))
  )
    errors.push("curriculum");
  if (
    !arr(x.topicIds) ||
    !x.topicIds.every((id) => pack?.topics.some((t) => t.id === id))
  )
    errors.push("topicIds");
  if (
    !arr(x.objectiveIds) ||
    !x.objectiveIds.every((id) => pack?.objectives.some((o) => o.id === id))
  )
    errors.push("objectiveIds");
  if (!arr(x.sourceRefs) || !x.sourceRefs.every(source))
    errors.push("sourceRefs");
  const k = x.kind as Revision["kind"],
    p = x.payload;
  if (!record(p)) return [...errors, "payload"];
  for (const f of fields[k]) if (!str(p[f])) errors.push("payload." + f);
  const req = (names: string[], predicate: (v: unknown) => boolean) => {
    for (const f of names) if (!predicate(p[f])) errors.push("payload." + f);
  };
  if (k === "vocabulary") {
    req(["variants", "synonyms", "antonyms", "collocations"], strings);
    req(["pronunciations", "examples"], links);
    if (
      !arr(p.senses) ||
      !p.senses.length ||
      !p.senses.every(
        (s) => record(s) && slug(s.id) && str(s.meaningVi) && str(s.contextVi),
      )
    )
      errors.push("payload.senses");
    if (
      p.details !== undefined &&
      (!record(p.details) ||
        p.details.language !== x.language ||
        (x.language === "zh" &&
          (!str(p.details.simplified) || !str(p.details.pinyin))) ||
        (x.language === "ko" && !str(p.details.hangul)))
    )
      errors.push("payload.details");
  } else if (k === "dialogue") {
    req(["vocabulary", "grammar", "culture"], links);
    if (
      !arr(p.turns) ||
      !p.turns.length ||
      !p.turns.every(
        (t) =>
          record(t) &&
          str(t.speaker) &&
          str(t.text) &&
          str(t.translationVi) &&
          links(t.responses),
      )
    )
      errors.push("payload.turns");
  } else if (k === "lesson") {
    req(["units"], links);
    if (
      !arr(p.interactions) ||
      !p.interactions.every(
        (i) =>
          record(i) &&
          ["npc", "object"].includes(String(i.kind)) &&
          slug(i.sceneId) &&
          slug(i.entityId) &&
          links(i.units),
      )
    )
      errors.push("payload.interactions");
  } else if (k === "exercise" || k === "response") {
    const name = k === "exercise" ? "answers" : "alternatives";
    const a = p[name];
    if (!arr(a) || !a.every(answer) || (k === "exercise" && !a.length))
      errors.push("payload." + name);
    if (k === "exercise") req(["prerequisites"], links);
  } else if (k === "grammar") {
    req(["constraints"], strings);
    req(["examples"], links);
  } else if (k === "pattern") req(["grammar"], links);
  else if (k === "example") req(["vocabulary"], links);
  else if (k === "pronunciation") req(["audio"], links);
  else if (
    k === "audio" &&
    (!link(p.content) ||
      !["normal", "slow"].includes(String(p.rate)) ||
      !/^[a-f0-9]{64}$/u.test(String(p.digest)) ||
      p.speakerLocale !== x.locale)
  )
    errors.push("payload.audio");
  return errors;
}
