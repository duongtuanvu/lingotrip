import { useEffect, useRef, useState } from "react";
import { claimPlayback, releasePlayback } from "./playback-focus.ts";
import { findLocalVoice } from "./local-voice.ts";

type Reading = "normal" | "slow";

export function LocalListening({
  text,
  locale,
  label = "từ",
  onStarted,
}: {
  text: string;
  locale: string;
  label?: string;
  onStarted?: () => void;
}) {
  const [playing, setPlaying] = useState<Reading | null>(null);
  const [problem, setProblem] = useState("");
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const token = useRef(Symbol("local speech"));

  useEffect(() => {
    const engine = window.speechSynthesis;
    const id = token.current;
    const stop = () => {
      if (!current.current) return;
      current.current = null;
      releasePlayback(id);
      engine?.cancel();
    };
    const onPageHide = () => {
      stop();
      setPlaying(null);
    };
    const onVisibility = () => {
      if (document.hidden && current.current) {
        stop();
        setPlaying(null);
      }
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [text, locale]);

  function play(rate: Reading) {
    const engine = window.speechSynthesis;
    setProblem("");
    if (!engine || typeof window.SpeechSynthesisUtterance !== "function") {
      setProblem("Trình duyệt này không hỗ trợ giọng đọc trên thiết bị.");
      return;
    }
    if (current.current) {
      current.current = null;
      releasePlayback(token.current);
      engine.cancel();
      setPlaying(null);
      if (playing === rate) return;
    }
    // Query at the user gesture. Safari/Chromium may populate voices after load.
    const voice = findLocalVoice(engine.getVoices(), locale);
    if (!voice) {
      setProblem(
        "Trình duyệt chưa tìm thấy giọng đọc phù hợp trên thiết bị. Bạn vẫn có thể tiếp tục mà không cần âm thanh.",
      );
      return;
    }
    claimPlayback(token.current, () => {
      if (!current.current) return;
      current.current = null;
      engine.cancel();
      setPlaying(null);
    });
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate === "slow" ? 0.72 : 1;
    const done = (failed: boolean) => {
      if (current.current !== utterance) return;
      current.current = null;
      releasePlayback(token.current);
      setPlaying(null);
      if (failed)
        setProblem(
          "Không phát được giọng đọc trên thiết bị. Bạn có thể thử lại.",
        );
    };
    utterance.onstart = () => {
      if (current.current === utterance) onStarted?.();
    };
    utterance.onend = () => done(false);
    utterance.onerror = () => done(true);
    current.current = utterance;
    setPlaying(rate);
    try {
      engine.speak(utterance);
    } catch {
      done(true);
    }
  }

  return (
    <div className="local-listening">
      <div className="word-actions">
        <button
          type="button"
          aria-pressed={playing === "normal"}
          onClick={() => play("normal")}
        >
          {playing === "normal" ? "Dừng đọc" : "Nghe " + label}
        </button>
        <button
          type="button"
          aria-pressed={playing === "slow"}
          onClick={() => play("slow")}
        >
          {playing === "slow"
            ? "Dừng đọc chậm"
            : label === "từ"
              ? "Nghe chậm"
              : "Nghe chậm " + label}
        </button>
      </div>
      {problem && (
        <p className="small" role="status">
          {problem}
        </p>
      )}
    </div>
  );
}
