/** Keep explicit Life/Travel/debug URLs on their original entry. */
export function studyRoute(
  path: string,
  search: string,
): "home" | "flashcard" | "game" {
  if (path !== "/" && path !== "/index.html") return "game";
  const query = new URLSearchParams(search);
  if (query.get("mode") === "flashcard") return "flashcard";
  const home = [...query.keys()].every(
    (k) =>
      k === "lang" ||
      (k === "auth" && query.get(k) === "google-error") ||
      /^(?:utm_[a-z0-9_]+|fbclid|gclid|msclkid|ttclid|gbraid|wbraid)$/i.test(k),
  );
  return home ? "home" : "game";
}
export type StudyLocale = "en" | "zh" | "ko";
export const studyLanguages = [
  {
    id: "en",
    locale: "en-GB",
    label: "Tiếng Anh",
    symbol: "Aa",
    word: "apple",
    reading: "/ˈæp.əl/",
    greeting: "Hello!",
  },
  {
    id: "zh",
    locale: "zh-Hans-CN",
    label: "Tiếng Trung",
    symbol: "文",
    word: "苹果",
    reading: "píngguǒ",
    greeting: "你好！",
  },
  {
    id: "ko",
    locale: "ko-KR",
    label: "Tiếng Hàn",
    symbol: "한",
    word: "사과",
    reading: "sagwa",
    greeting: "안녕하세요!",
  },
] as const;
export function studyLocale(value: unknown): StudyLocale | undefined {
  return value === "en" || value === "zh" || value === "ko" ? value : undefined;
}
export function studyRoutes(l: StudyLocale) {
  return {
    flashcard: "/?mode=flashcard&lang=" + l,
    world:
      l === "ko"
        ? undefined
        : "/?mode=life&destination=" + (l === "en" ? "uk" : "china"),
  };
}
