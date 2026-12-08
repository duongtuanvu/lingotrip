import { flushSync } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { atmosphereFor } from "./world-atmosphere.ts";

export function WorldAmbience({
  theme,
  paused,
}: {
  theme?: string;
  paused: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const media = useRef<HTMLAudioElement>(null);
  const scene = atmosphereFor(theme);
  const source = scene?.source;
  useEffect(() => {
    const audio = media.current;
    if (!audio) return;
    audio.volume = 0.3;
    function sync() {
      if (!audio) return;
      if (!enabled || paused || document.hidden || !source) audio.pause();
      else
        void audio.play().catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError"))
            setFailed(true);
        });
    }
    const hide = () => audio.pause();
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", hide);
    return () => {
      audio.pause();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", hide);
    };
  }, [enabled, paused, source]);

  if (!scene) return null;
  return (
    <div className="world-sound">
      {enabled && (
        <audio
          ref={media}
          src={source}
          preload="none"
          loop
          data-ambient-audio={scene.sound}
          onError={() => setFailed(true)}
        />
      )}
      <button
        type="button"
        aria-pressed={enabled && !failed}
        aria-label="Âm nền"
        title={
          failed
            ? "Chưa phát được âm nền. Nhấn để thử lại."
            : "Bật hoặc tắt âm nền"
        }
        onClick={() => {
          const next = !enabled || failed;
          if (!next) {
            media.current?.pause();
            setEnabled(false);
            return;
          }
          // Mount the audio before the gesture ends, without adding it to the
          // page or requesting it while the toggle is off.
          flushSync(() => {
            setFailed(false);
            setEnabled(true);
          });
          const audio = media.current;
          if (!audio) return;
          // Safari needs the initial play request inside an explicit user gesture.
          if (audio.getAttribute("src") !== source && source)
            audio.src = source;
          audio.volume = 0.3;
          void audio.play().catch((error: unknown) => {
            if (!(error instanceof DOMException && error.name === "AbortError"))
              setFailed(true);
          });
        }}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M4 9v6h4l5 4V5L8 9H4z" />
          {enabled && !failed ? (
            <path d="M16 8q4 4 0 8m3-10q6 6 0 12" />
          ) : (
            <path d="m16 10 5 5m0-5-5 5" />
          )}
        </svg>
        <span>{failed ? "Thử âm nền" : "Âm nền"}</span>
      </button>
    </div>
  );
}
