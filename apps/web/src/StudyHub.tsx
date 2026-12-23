import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthAccount } from "./AuthAccount.tsx";
import {
  studyLanguages,
  studyLocale,
  studyRoutes,
  type StudyLocale,
} from "./study-entry.ts";
import { resolveLifeEntry } from "./life-entry.ts";
import { StudyModeArt } from "./StudyModeArt.tsx";
import { StudyFlashcards } from "./StudyFlashcards.tsx";
import "./study-hub.css";
type Page = "home" | "flashcard";
const pref = "lingotrip:hub:language:v1";
function initialLang(): StudyLocale {
  const explicit = studyLocale(
    new URLSearchParams(location.search).get("lang"),
  );
  if (explicit) return explicit;
  try {
    const saved = studyLocale(localStorage.getItem(pref));
    if (saved) return saved;
    const legacy = resolveLifeEntry("/", "?mode=life", localStorage);
    if (legacy.view === "walk")
      return legacy.destination === "uk" ? "en" : "zh";
    if (localStorage.getItem("lingotrip:experience:v1") === "beijing")
      return "zh";
  } catch {
    /* A guest or a blocked storage still has direct links. */
  }
  return "en";
}
function Arrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}
function Hub({ page }: { page: Page }) {
  const [lang, setLang] = useState<StudyLocale>(initialLang);
  const item = studyLanguages.find((v) => v.id === lang)!;
  const routes = studyRoutes(lang);
  const home = page === "home";
  const select = (next: StudyLocale) => {
    setLang(next);
    try {
      localStorage.setItem(pref, next);
    } catch {
      /* optional */
    }
    const url = new URL(location.href);
    url.searchParams.set("lang", next);
    history.replaceState(null, "", url);
  };
  return (
    <div className="study-shell">
      <header className="study-header">
        <div className="study-wrap study-top">
          <a className="study-brand" href={"/?lang=" + lang}>
            <img src="/icon.svg" alt="" />
            <span>
              Lingo<strong>Trip</strong>
            </span>
            <span className="sr-only"> · Trang chủ</span>
          </a>
          <div className="header-actions">
            {!home && (
              <a className="return" href={"/?lang=" + lang}>
                ‹ Trang chủ
              </a>
            )}
            <AuthAccount />
          </div>
        </div>
      </header>
      <main className="study-wrap">
        {home ? (
          <section className="studio">
            <div className="studiohead">
              <div>
                <h1>Hôm nay bạn muốn học gì?</h1>
              </div>
              <div
                className="segment"
                role="group"
                aria-label="Ngôn ngữ muốn học"
              >
                {studyLanguages.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={lang === v.id}
                    onClick={() => select(v.id)}
                  >
                    <span aria-hidden="true" className="token" lang={v.id}>
                      {v.symbol}
                    </span>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="paths">
              {([false, true] as const).map((world) => {
                const title = world ? "Virtual World" : "Từ vựng";
                const href = world ? routes.world : routes.flashcard;
                const content = (
                  <>
                    <StudyModeArt world={world} item={item} />
                    <div className="pathinfo">
                      <div className="pathname">
                        <h2>{title}</h2>
                      </div>
                      <p>
                        {world
                          ? href
                            ? "Vào thành phố và luyện hội thoại với nhân vật."
                            : "Chưa có thế giới ảo cho tiếng Hàn."
                          : "Lật thẻ, nghe phát âm và ôn từ theo chủ đề."}
                      </p>
                      <span className="go">
                        <b>
                          {!href
                            ? "Chưa mở"
                            : world
                              ? "Vào thế giới ảo"
                              : "Học flashcard"}
                        </b>
                        {href && <Arrow />}
                      </span>
                    </div>
                  </>
                );
                const cls = "path " + (world ? "worldpath" : "wordpath");
                return href ? (
                  <a key={title} className={cls} href={href}>
                    {content}
                  </a>
                ) : (
                  <div key={title} className={cls} aria-disabled="true">
                    {content}
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <StudyFlashcards key={lang} language={item} />
        )}
      </main>
    </div>
  );
}
export function mountHub(page: Page) {
  document.title =
    (page === "flashcard" ? "Từ vựng" : "Không gian học") + " · LingoTrip";
  createRoot(document.getElementById("root")!).render(<Hub page={page} />);
}
