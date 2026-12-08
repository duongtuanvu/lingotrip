import { useEffect, useRef, useState } from "react";
import { LocalListening } from "./LocalListening.tsx";
import { claimPlayback, releasePlayback } from "./playback-focus.ts";

export function RecordedListening({
  audio,
  text,
  locale,
  label,
  onStarted,
}: {
  audio: readonly { path: string; rate: "normal" | "slow" }[];
  text: string;
  locale: string;
  label: string;
  onStarted?: () => void;
}) {
  const normal = audio.find((a) => a.rate === "normal");
  const track = normal ?? audio[0];
  const media = useRef<HTMLAudioElement>(null);
  const token = useRef(Symbol("recorded audio"));
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState("");
  const [rate, setRate] = useState<"normal" | "slow">(track?.rate ?? "normal");

  useEffect(() => {
    const el = media.current;
    const id = token.current;
    const stop = () => {
      el?.pause();
      releasePlayback(id);
    };
    const hidden = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", hidden);
      stop();
    };
  }, [failed, track?.path]);

  if (!track || failed)
    return (
      <>
        {failed && (
          <p className="small" role="status">
            Bản thu chưa mở được. Bạn có thể thử giọng đọc trên thiết bị.
          </p>
        )}
        <LocalListening text={text} locale={locale} onStarted={onStarted} />
      </>
    );

  function play(speed: "normal" | "slow") {
    const el = media.current;
    if (!el) return;
    setProblem("");
    // Replay the same verified recording. Slowing playback is not a second recording.
    el.playbackRate = speed === "slow" && normal ? 0.75 : 1;
    setRate(speed);
    if (el.ended) el.currentTime = 0;
    claimPlayback(token.current, () => el.pause());
    void el.play().catch((error: unknown) => {
      if (el.paused) releasePlayback(token.current);
      if (error instanceof DOMException && error.name === "AbortError") return;
      setProblem("Chưa phát được bản thu. Bạn hãy nhấn nút phát hoặc thử lại.");
    });
  }
  return (
    <div className="recorded-listening">
      <audio
        ref={media}
        className="practice-audio"
        aria-label={label}
        src={track.path}
        controls
        preload="none"
        onPlay={(e) => {
          const el = e.currentTarget;
          if (!el.paused) claimPlayback(token.current, () => el.pause());
        }}
        onPlaying={(event) => {
          if (!event.currentTarget.paused) onStarted?.();
        }}
        onPause={(event) => {
          if (event.currentTarget.paused) releasePlayback(token.current);
        }}
        onEnded={() => releasePlayback(token.current)}
        onError={() => {
          releasePlayback(token.current);
          setFailed(true);
        }}
      />
      {normal && (
        <div className="word-actions audio-rates">
          <button
            type="button"
            aria-pressed={rate === "normal"}
            onClick={() => play("normal")}
          >
            Nghe tốc độ chuẩn
          </button>
          <button
            type="button"
            aria-pressed={rate === "slow"}
            onClick={() => play("slow")}
          >
            Nghe bản thu chậm
          </button>
        </div>
      )}
      {problem && (
        <p className="small" role="status">
          {problem}
        </p>
      )}
    </div>
  );
}
