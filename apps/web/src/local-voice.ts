type Voice = Pick<SpeechSynthesisVoice, "lang" | "localService" | "default">;

const localeKey = (locale: string) => locale.toLowerCase().replace(/_/g, "-");
const equivalentLocales: Readonly<Record<string, readonly string[]>> = {
  "zh-hans-cn": ["zh-cn", "zh-hans"],
  "zh-cn": ["zh-hans-cn", "zh-hans"],
  "ko-kr": ["ko"],
};

export function findLocalVoice<T extends Voice>(
  voices: readonly T[],
  locale: string,
): T | undefined {
  const wanted = localeKey(locale);
  const accepted = [wanted, ...(equivalentLocales[wanted] ?? [])];
  let best: T | undefined;
  let bestRank = Infinity;
  for (const voice of voices) {
    const index = accepted.indexOf(localeKey(voice.lang));
    if (!voice.localService || index < 0) continue;
    const rank = index * 2 + (voice.default ? 0 : 1);
    if (rank < bestRank) {
      best = voice;
      bestRank = rank;
    }
  }
  return best;
}
