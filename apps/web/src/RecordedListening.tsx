import { useEffect, useRef, useState } from "react";
import { LocalListening } from "./LocalListening.tsx";
import { claimPlayback, releasePlayback } from "./playback-focus.ts";

function formatSec(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0:00";
  const sec = Math.round(value);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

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
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = media.current;
    const id = token.current;
    const stop = () => {
      el?.pause();
      releasePlayback(id);
      setPlaying(false);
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

  function togglePlay() {
    const el = media.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    play(rate);
  }

  return (
    <div className="recorded-listening">
      <audio
        ref={media}
        className="practice-audio sr-audio"
        aria-label={label}
        src={track.path}
        preload="none"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration > 0)
            setProgress((el.currentTime / el.duration) * 100);
        }}
        onPlay={(e) => {
          const el = e.currentTarget;
          if (!el.paused) {
            setPlaying(true);
            claimPlayback(token.current, () => el.pause());
          }
        }}
        onPlaying={(event) => {
          if (!event.currentTarget.paused) {
            setPlaying(true);
            onStarted?.();
          }
        }}
        onPause={(event) => {
          if (event.currentTarget.paused) {
            setPlaying(false);
            releasePlayback(token.current);
          }
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(100);
          releasePlayback(token.current);
        }}
        onError={() => {
          setPlaying(false);
          releasePlayback(token.current);
          setFailed(true);
        }}
      />
      <div className="custom-audio">
        <button
          type="button"
          className="audio-play-btn"
          aria-label={playing ? `Tạm dừng ${label}` : `Phát ${label}`}
          onClick={togglePlay}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            {playing ? (
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            ) : (
              <path d="M7 5v14l12-7z" />
            )}
          </svg>
        </button>
        <div className="audio-track">
          <div className="audio-track-meta">
            <span>{label}</span>
            <span>
              {rate === "slow" ? "0.75×" : "1×"}
              {duration > 0 ? ` · ${formatSec(duration)}` : ""}
            </span>
          </div>
          <div className="audio-track-bar" aria-hidden="true">
            <div
              className="audio-track-fill"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      </div>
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
