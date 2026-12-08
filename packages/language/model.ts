export const statuses = [
  "DRAFT",
  "VALIDATING",
  "VALIDATION_FAILED",
  "AUTO_VALIDATED",
  "HUMAN_REVIEW_REQUIRED",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "DEPRECATED",
  "REVOKED",
] as const;
export type ContentStatus = (typeof statuses)[number];
export const kinds = [
  "vocabulary",
  "grammar",
  "pattern",
  "example",
  "dialogue",
  "response",
  "pronunciation",
  "audio",
  "culture",
  "lesson",
  "exercise",
] as const;
export type Kind = (typeof kinds)[number];
export type Register = "neutral" | "casual" | "polite" | "formal";
export type SourceRef = {
  sourceId: string;
  sourceVersion: string;
  field: string;
  locator: string;
};
export type Variant = {
  id: string;
  locale: string;
  territories: string[];
  dialect: string;
  scripts: string[];
  transcription: string[];
};
export type Curriculum = {
  id: string;
  version: string;
  framework: string;
  reference: string;
  levels: string[];
  examination?: { system: string; reference: string };
};
export type Pack = {
  schemaVersion: 1;
  id: string;
  version: string;
  nameVi: string;
  variants: Variant[];
  curricula: Curriculum[];
  topics: { id: string; labelVi: string }[];
  objectives: { id: string; topicId: string; labelVi: string }[];
  guidance: { pronunciation: string[]; register: string[]; culture: string[] };
  acceptedVariantIds: string[];
};
export type Link = { id: string; version: number };
export type VocabularyDetails =
  | {
      language: "en";
      ipa?: string;
      stress?: string;
      countability?: "countable" | "uncountable" | "both";
      irregularForms?: string[];
      phrasalVerbs?: string[];
    }
  | {
      language: "zh";
      simplified: string;
      traditional?: string;
      pinyin: string;
      tones?: number[];
      sandhi?: string;
      polyphonic?: boolean;
      readingContext?: string;
      classifiers?: string[];
    }
  | {
      language: "ko";
      hangul: string;
      romanization?: string;
      patchim?: string;
      soundChanges?: string[];
      liaison?: string;
      honorific?: string;
      particles?: string[];
      numeralSystem?: "native" | "sino";
    }
  | {
      language: "ja";
      kanji?: string;
      kana?: string;
      furigana?: string;
      on?: string[];
      kun?: string[];
      conjugation?: string;
      honorific?: string;
      particles?: string[];
    };
export type Answer = {
  text: string;
  locale: string;
  classification:
    | "correct"
    | "variant"
    | "alternative"
    | "unnatural"
    | "out-of-context"
    | "incorrect";
  rationaleVi: string;
};
type Payloads = {
  vocabulary: {
    lemma: string;
    variants: string[];
    partOfSpeech: string;
    senses: { id: string; meaningVi: string; contextVi: string }[];
    pronunciations: Link[];
    synonyms: string[];
    antonyms: string[];
    collocations: string[];
    examples: Link[];
    details?: VocabularyDetails;
  };
  grammar: {
    form: string;
    explanationVi: string;
    constraints: string[];
    examples: Link[];
  };
  pattern: { text: string; meaningVi: string; grammar: Link[] };
  example: { text: string; translationVi: string; vocabulary: Link[] };
  dialogue: {
    npcRole: string;
    locationId: string;
    relationship: string;
    goal: string;
    turns: {
      speaker: string;
      text: string;
      translationVi: string;
      responses: Link[];
    }[];
    contextVi: string;
    vocabulary: Link[];
    grammar: Link[];
    culture: Link[];
  };
  response: { text: string; meaningVi: string; alternatives: Answer[] };
  pronunciation: {
    text: string;
    notation: string;
    transcription: string;
    readingContext?: string;
    audio: Link[];
  };
  audio: {
    transcript: string;
    assetPath: string;
    digest: string;
    rate: "normal" | "slow";
    content: Link;
    speakerLocale: string;
  };
  culture: { claim: string; contextVi: string; caveatVi: string };
  lesson: {
    locationId: string;
    units: Link[];
    interactions: {
      kind: "npc" | "object";
      sceneId: string;
      entityId: string;
      units: Link[];
    }[];
  };
  exercise: {
    prompt: string;
    answers: Answer[];
    explanationVi: string;
    prerequisites: Link[];
  };
};
export type LearnerSentence = {
  field: string;
  sentence: number;
  subject: string;
  predicate: string;
  quantities?: {
    token: string;
    kind: "count" | "measurement" | "identifier";
    noun: string;
    unit: string;
  }[];
};
export type Revision<K extends Kind = Kind> = K extends Kind
  ? {
      id: string;
      version: number;
      kind: K;
      language: string;
      locale: string;
      curriculumId: string;
      curriculumVersion: string;
      levelId: string | null;
      topicIds: string[];
      objectiveIds: string[];
      register: Register;
      contextVi: string;
      status: ContentStatus;
      provenance: "legacy" | "editorial" | "import" | "ai-draft";
      sourceRefs: SourceRef[];
      payload: Payloads[K];
      learnerSentences?: LearnerSentence[];
    }
  : never;
export type Review = {
  id: string;
  content: Link;
  reviewerId: string;
  role: "linguist" | "license" | "audio";
  decision: "APPROVE" | "REJECT";
  at: string;
  digest: string;
  notes: string;
};
export type ValidationResult = {
  validatorId: string;
  validatorVersion: string;
  content: Link;
  status: "PASS" | "FAIL" | "WARNING" | "UNKNOWN";
  severity: "CRITICAL" | "MAJOR" | "MINOR";
  code: string;
  field: string;
  description: string;
  evidence?: string;
  suggestedCorrection?: string;
  sourceRefs: SourceRef[];
  at: string;
  needsHuman: boolean;
  digest: string;
};
