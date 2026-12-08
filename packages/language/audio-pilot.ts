import clips from "../../content/language/sources/shtooka-audio-pilot.json" with { type: "json" };
import type { Revision } from "./model.ts";

export function attachRecordedPilot(input: Revision[]): Revision[] {
  const result = new Map(input.map((r) => [r.id, r]));
  for (const track of clips) {
    const term = result.get(track.id);
    if (
      term?.kind !== "vocabulary" ||
      term.locale !== "zh-Hans-CN" ||
      term.payload.lemma !== track.hanzi ||
      term.payload.details?.language !== "zh" ||
      term.payload.details.pinyin !== track.pinyin
    )
      throw new Error("AUDIO_WORD_MISMATCH:" + track.id);
    const audioId = term.id + "-shtooka-audio";
    const readingId = term.id + "-shtooka-reading";
    if (result.has(audioId) || result.has(readingId))
      throw new Error("AUDIO_REVISION_COLLISION:" + track.id);
    const base = {
      ...term,
      version: 1,
      contextVi: "Giọng Phổ thông Bắc Kinh.",
      provenance: "import" as const,
    };
    const recording: Revision<"audio"> = {
      ...base,
      id: audioId,
      kind: "audio",
      sourceRefs: [
        {
          sourceId: "shtooka-cmn-balm",
          sourceVersion: "2006-10-29",
          field: "payload.assetPath",
          locator: track.source,
        },
      ],
      payload: {
        transcript: track.hanzi,
        assetPath: track.assetPath,
        digest: track.digest,
        rate: "normal",
        content: { id: term.id, version: term.version },
        speakerLocale: term.locale,
      },
    };
    const reading: Revision<"pronunciation"> = {
      ...base,
      id: readingId,
      kind: "pronunciation",
      provenance: "editorial",
      sourceRefs: [],
      payload: {
        text: track.hanzi,
        notation: "Pinyin",
        transcription: track.pinyin,
        audio: [{ id: audioId, version: 1 }],
      },
    };
    result.set(audioId, recording);
    result.set(readingId, reading);
    result.set(term.id, {
      ...term,
      payload: {
        ...term.payload,
        pronunciations: [
          ...term.payload.pronunciations,
          { id: readingId, version: 1 },
        ],
      },
    });
  }
  return [...result.values()];
}
