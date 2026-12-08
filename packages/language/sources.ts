export type Usage = "verified" | "restricted" | "unknown";
export type Source = {
  id: string;
  name: string;
  publisher: string;
  url: string;
  languages: string[];
  version: string;
  license: string;
  attribution: string;
  shareAlike: boolean;
  commercial: Usage;
  redistribute: Usage;
  modify: Usage;
  allowedFields: string[];
  limitations: string;
  access: "manual" | "file" | "api";
  cost: string;
  audio: Usage;
};
export const sources: readonly Source[] = [
  {
    id: "shtooka-cmn-balm",
    name: "Base Audio Libre de Mots Chinois",
    publisher: "The Shtooka Project / Wikimedia Commons",
    url: "https://commons.wikimedia.org/wiki/File:Zh-p%C3%ADnggu%C7%92.ogg",
    languages: ["zh"],
    version: "2006-10-29",
    license: "CC-BY-2.0-FR",
    attribution: "Wei Gao and Vion Nicolas, The Shtooka Project",
    shareAlike: false,
    commercial: "verified",
    redistribute: "verified",
    modify: "verified",
    allowedFields: ["payload.assetPath"],
    limitations:
      "Only verified files listed in the audio credits; the Ogg originals are converted to MP3.",
    access: "file",
    cost: "0",
    audio: "verified",
  },
  {
    id: "lt-test",
    name: "LingoTrip fixture",
    publisher: "LingoTrip",
    url: "https://github.com/duongtuanvu/lingotrip",
    languages: ["en", "zh", "ko"],
    version: "1",
    license: "INTERNAL-TEST-ONLY",
    attribution: "LingoTrip synthetic fixtures",
    shareAlike: false,
    commercial: "restricted",
    redistribute: "restricted",
    modify: "verified",
    allowedFields: [],
    limitations: "Test only; not independent evidence.",
    access: "file",
    cost: "0",
    audio: "restricted",
  },
  {
    id: "cc-cedict",
    name: "CC-CEDICT",
    publisher: "CC-CEDICT contributors / MDBG",
    url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
    languages: ["zh"],
    version: "2026-12-07T06:04:36Z",
    license: "CC-BY-SA-4.0",
    attribution:
      "CC-CEDICT, published by MDBG; based on CEDICT by Paul Andrew Denisowski",
    shareAlike: true,
    commercial: "verified",
    redistribute: "verified",
    modify: "verified",
    allowedFields: [
      "payload.details.pinyin",
      "payload.details.simplified",
      "payload.details.traditional",
    ],
    limitations:
      "Reference against this release; not evidence for Vietnamese, pragmatics or audio. Preserve attribution and ShareAlike on redistributable derivative dataset.",
    access: "file",
    cost: "0",
    audio: "restricted",
  },
  {
    id: "wordnet",
    name: "WordNet",
    publisher: "Princeton University",
    url: "https://wordnet.princeton.edu/license-and-commercial-use",
    languages: ["en"],
    version: "3.0",
    license: "Princeton WordNet License",
    attribution:
      "Princeton University WordNet; retain published license and notices",
    shareAlike: false,
    commercial: "verified",
    redistribute: "verified",
    modify: "verified",
    allowedFields: [
      "payload.lemma",
      "payload.partOfSpeech",
      "payload.synonyms",
      "payload.antonyms",
    ],
    limitations:
      "Synset metadata only; no Vietnamese translations, spoken register or pronunciation evidence.",
    access: "file",
    cost: "0",
    audio: "restricted",
  },
  {
    id: "krdict",
    name: "Korean Basic Dictionary",
    publisher: "National Institute of Korean Language",
    url: "https://krdict.korean.go.kr/",
    languages: ["ko"],
    version: "unverified",
    license: "UNVERIFIED",
    attribution: "National Institute of Korean Language",
    shareAlike: false,
    commercial: "unknown",
    redistribute: "unknown",
    modify: "unknown",
    allowedFields: [],
    limitations:
      "Reference only pending exact release and item-level terms. Do not import translation, audio or API data by default.",
    access: "manual",
    cost: "Unverified; not enabled",
    audio: "unknown",
  },
  {
    id: "cambridge",
    name: "Cambridge Dictionary",
    publisher: "Cambridge University Press & Assessment",
    url: "https://dictionary.cambridge.org/",
    languages: ["en"],
    version: "unversioned-reference",
    license: "Rights not granted for this pipeline",
    attribution: "Cambridge Dictionary",
    shareAlike: false,
    commercial: "unknown",
    redistribute: "unknown",
    modify: "unknown",
    allowedFields: [],
    limitations:
      "Manual reference only; no automated copying, downloads or bundled text/audio without separate permission.",
    access: "manual",
    cost: "Not enabled",
    audio: "unknown",
  },
];
export const sourcesById: ReadonlyMap<string, Source> = new Map(
  sources.map((s) => [s.id, s]),
);
export function sourceAllows(
  source: Source | undefined,
  language: string,
  version: string,
  field: string,
) {
  return (
    !!source &&
    source.languages.includes(language) &&
    source.version === version &&
    source.commercial === "verified" &&
    source.redistribute === "verified" &&
    source.modify === "verified" &&
    source.allowedFields.includes(field) &&
    (!field.startsWith("payload.asset") || source.audio === "verified")
  );
}
