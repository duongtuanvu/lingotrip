import {
  experiences,
  experienceList,
  experienceId,
  type Experience,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import { loadExperience, saveExperience } from "./experience-save.ts";
import { ListeningDisclosure } from "./ListeningDisclosure.tsx";
import { LocalListening } from "./LocalListening.tsx";
import { PracticePanel } from "./PracticePanel.tsx";
import { QuestPanel } from "./QuestPanel.tsx";
import { loadQuests, saveQuests } from "./quest-save.ts";
import {
  finishQuestGoal,
  selectQuest,
  nextGoal,
  type QuestProgress,
} from "../../../packages/language/quests.ts";
import { ConversationCard } from "./ConversationCard.tsx";
import { findConversation } from "../../../packages/language/conversation-registry.ts";
import { NearbyPanel } from "./NearbyPanel.tsx";
import { ExerciseCard } from "./ExerciseCard.tsx";
import { VocabularyCard } from "./VocabularyCard.tsx";
import { loadStudy, persistStudy, updateStudy, type Study } from "./study.ts";
import { normalizeWordSearch } from "../../../packages/language/search.ts";
import { useReleasedLanguage } from "./released-language.ts";
import { TripMap } from "./TripMap.tsx";
import { stickVector } from "./mobile-controls.ts";
import { WorldAmbience } from "./WorldAmbience.tsx";
import { atmosphereFor, worldNote } from "./world-atmosphere.ts";
import { getChibi } from "./chibi-art.ts";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointer,
} from "react";
import { createRoot } from "react-dom/client";
import { isBeijingWorld, worldById } from "../../../packages/core/content.ts";
import {
  avatars,
  featureFlags,
  fresh,
  starterKit,
  readProfile,
  type Profile,
} from "../../../packages/core/profile.ts";
import { type Entity, type Point } from "../../../packages/core/world.ts";
import { restore, persist } from "./save.ts";
import type { createGame } from "./scene.ts";
import "./styles.css";
const names = ["Gạch nung", "Rêu non", "Chạng vạng", "Nam", "Nữ"];
type Panel =
  | "profile"
  | "journal"
  | "settings"
  | "nearby"
  | "practice"
  | "vocabulary"
  | "quests"
  | "map"
  | "bag";
function ClayPortrait({
  look,
  className = "",
}: {
  look: string;
  className?: string;
}) {
  const asset = getChibi(look);
  if (asset)
    return (
      <img className={"chibi-portrait " + className} src={asset.front} alt="" />
    );
  const index = ["player", "player-moss", "player-dusk", "npc"].indexOf(look);
  return index < 0 ? (
    <img className={className} src={"/art/" + look + ".svg"} alt="" />
  ) : (
    <span
      aria-hidden="true"
      className={"clay-portrait " + className}
      style={{
        backgroundPosition:
          (index % 2 ? "100%" : "0") + " " + (index > 1 ? "100%" : "0"),
      }}
    />
  );
}
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, string> = {
    compass: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2 6-6 2 2-6 6-2Z",
    profile:
      "M20 21H4v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2ZM12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z",
    journal: "M4 19V5a2 2 0 0 1 2-2h13v17H7a3 3 0 0 0-3 1m3-5h12M8 7h7m-7 4h5",
    quest: "M7 3h10v18l-5-3-5 3V3Zm3 6h4m-4 4h4",
    settings: "M5 6h14M5 12h14M5 18h14M9 4v4m6 2v4M9 16v4",
    full: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
    close: "m6 6 12 12M18 6 6 18",
    pin: "M19 9c0 5-7 10-7 10S5 14 5 9a7 7 0 0 1 14 0Zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
    arrow: "M4 12h15m-5-5 5 5-5 5",
    check: "m4 12 5 5L20 6",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.compass} />
    </svg>
  );
}
function MiniMap({ profile }: { profile: Profile }) {
  const w = worldById.get(profile.world)!;
  const dot = (p: Point) => ({
    x: (p.x / w.width) * 100,
    y: (p.y / w.height) * 62,
  });
  const here = dot(profile.position);
  return (
    <svg className="mini" viewBox="-4 -4 108 70" aria-hidden="true">
      <rect
        x="0"
        y="0"
        width="100"
        height="62"
        rx="8"
        fill="#355a83"
        stroke="#80a9d2"
        strokeWidth="1.5"
      />
      {w.entities
        .filter((e) => e.label)
        .map((e) => {
          const p = dot(e);
          return <circle key={e.id} cx={p.x} cy={p.y} r="2.5" fill="#8ccafa" />;
        })}
      <circle cx={here.x} cy={here.y} r="6" fill="#9be8fa" opacity=".22" />
      <circle
        cx={here.x}
        cy={here.y}
        r="3.5"
        fill="#c5efff"
        stroke="#284d7c"
        strokeWidth="1"
      />
    </svg>
  );
}

function App({
  experience,
  onChangeExperience,
}: {
  experience: Experience;
  onChangeExperience: (id: ExperienceId) => void;
}) {
  const beijing = experience.id === "beijing";
  const [profile, setProfile] = useState<Profile>(() =>
      fresh(experience.start),
    ),
    [loaded, setLoaded] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [panel, setPanel] = useState<Panel | null>(null),
    [dialog, setDialog] = useState<Entity | null>(null),
    [notice, setNotice] = useState(""),
    [storageOk, setStorageOk] = useState(true),
    [stick, setStick] = useState<Point>({ x: 0, y: 0 });
  const [quests, setQuests] = useState(loadQuests);
  const [questStorage, setQuestStorage] = useState(true);
  const questRef = useRef(quests);
  function keepQuests(progress: QuestProgress) {
    questRef.current = progress;
    setQuests(progress);
    setQuestStorage(saveQuests(progress));
  }
  const [study, setStudy] = useState<Study>(() => loadStudy(experience.id));
  const [studyFilter, setStudyFilter] = useState<
    "all" | "saved" | "review" | "mastered"
  >("all");
  const [studyQuery, setStudyQuery] = useState("");
  const [sceneWord, setSceneWord] = useState<string | null>(null);
  const [reviewWord, setReviewWord] = useState<string | null>(null);
  const studyRef = useRef(study);
  const [attempt, setAttempt] = useState(0);
  const viewingCatalog = panel === "vocabulary" || panel === "practice";
  const learning = useReleasedLanguage(
    experience.locale,
    profile.world,
    dialog
      ? dialog.id + ":" + attempt
      : viewingCatalog
        ? "notebook:" + attempt
        : "",
    dialog?.id,
    viewingCatalog,
  );
  const wordsById = learning.words;

  function studyChange(
    id: string,
    action: "seen" | "save" | "known" | "review",
  ) {
    const next = updateStudy(
      studyRef.current,
      id,
      action,
      Date.now(),
      new Set(wordsById.keys()),
    );
    studyRef.current = next;
    setStudy(next);
    if (!persistStudy(next, experience.id))
      setNotice("Không lưu được sổ từ trên thiết bị.");
  }
  const current = useRef(profile),
    host = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLElement>(null),
    game = useRef<ReturnType<typeof createGame> | null>(null),
    paused = useRef(false),
    timer = useRef<number | undefined>(undefined);
  const section = useRef<HTMLDialogElement>(null),
    previous = useRef<HTMLElement | null>(null);
  paused.current = !!(dialog || panel);
  useEffect(() => {
    let valid = true;
    void restore(experience.id).then((p) => {
      if (valid) {
        current.current = p;
        setProfile(p);
        setLoaded(true);
      }
    });
    return () => {
      valid = false;
    };
  }, [experience.id]);
  function update(p: Profile, immediate = false) {
    current.current = p;
    setProfile(p);
    clearTimeout(timer.current);
    if (immediate) void persist(p, experience.id).then(setStorageOk);
    else
      timer.current = window.setTimeout(
        () => void persist(p, experience.id).then(setStorageOk),
        250,
      );
  }
  useEffect(() => {
    if (!loaded || !host.current) return;
    let disposed = false;
    void import("./scene.ts")
      .then(({ createGame }) => {
        if (disposed || !host.current) return;
        game.current = createGame(host.current, {
          get: () => current.current,
          paused: () => paused.current,
          ready: () => setReady(true),
          move: (position) => update({ ...current.current, position }),
          visit: (world, position) => {
            const p = current.current;
            update(
              {
                ...p,
                world,
                position,
                visited: [...new Set([...p.visited, world])],
                ...(isBeijingWorld(world)
                  ? { journey: p.journey ?? starterKit() }
                  : {}),
              },
              true,
            );
            setNotice("");
          },
          open: (entity) => {
            const p = current.current;
            update(
              {
                ...p,
                interactions: [
                  ...new Set([...p.interactions, p.world + "-" + entity.id]),
                ],
              },
              true,
            );
            setSceneWord(null);
            setAttempt((n) => n + 1);
            setDialog(entity);
          },
          blocked: () =>
            setNotice("Chưa tới được điểm này. Thử chọn lối khác."),
        });
      })
      .catch(() => {
        if (!disposed)
          setError("Không mở được game. Tải lại trang để thử lại.");
      });
    const flush = () => {
      clearTimeout(timer.current);
      void persist(current.current, experience.id);
    };
    const hidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      disposed = true;
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
      clearTimeout(timer.current);
      game.current?.destroy();
      game.current = null;
    };
  }, [loaded]);
  useEffect(() => {
    const el = section.current;
    if ((panel || dialog) && el && !el.open) {
      previous.current = document.activeElement as HTMLElement;
      el.showModal();
    }
    if (panel && el?.open) el.scrollTop = 0;
    if (!panel && !dialog && el?.open) {
      el.close();
      previous.current?.focus();
    }
  }, [panel, dialog]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  const w = worldById.get(profile.world)!;
  const atmosphere = atmosphereFor(w.theme);
  const note = dialog ? worldNote(w.id, dialog.id, dialog.kind) : undefined;
  const sceneWords = dialog ? (learning.byPoint.get(dialog.id) ?? []) : [];
  const selectedSceneWord =
    sceneWord && sceneWords.includes(sceneWord) ? sceneWord : sceneWords[0];
  const releasedDialogue = dialog
    ? learning.messages.get(dialog.id)
    : undefined;
  const conversation = findConversation(w.id, dialog, releasedDialogue?.id);
  const goal = nextGoal(quests);
  function creditQuest() {
    if (!dialog || !conversation) return;
    const done = finishQuestGoal(questRef.current, {
      world: w.id,
      npc: dialog.id,
      scenarioId: conversation.id,
      outcome: "complete",
    });
    if (!done) return;
    keepQuests(done.progress);
    return done.reward
      ? "Bạn đã hoàn thành tuyến và nhận huy hiệu “" + done.reward + "”."
      : "Bạn đã hoàn thành " +
          done.count +
          "/" +
          done.total +
          " mục tiêu của tuyến.";
  }
  const seenInteraction = useRef("");
  useEffect(() => {
    const key = attempt + ":" + selectedSceneWord;
    if (
      key !== seenInteraction.current &&
      selectedSceneWord &&
      wordsById.has(selectedSceneWord)
    ) {
      seenInteraction.current = key;
      studyChange(selectedSceneWord, "seen");
    }
    // Record only the card rendered for this interaction.
  }, [selectedSceneWord, wordsById, attempt]);
  const word = dialog
    ? selectedSceneWord
      ? wordsById.get(selectedSceneWord)
      : undefined
    : reviewWord
      ? wordsById.get(reviewWord)
      : undefined;
  const query = normalizeWordSearch(studyQuery);
  const notebookEntries =
    panel === "vocabulary" && !word
      ? Object.values(study)
          .filter((e) => {
            if (studyFilter === "saved" && !e.saved) return false;
            if (studyFilter === "review" && e.mastered) return false;
            if (studyFilter === "mastered" && !e.mastered) return false;
            const card = wordsById.get(e.id);
            return (
              card &&
              [card.zh, card.pinyin, card.vi, card.topic].some((value) =>
                normalizeWordSearch(value).includes(query),
              )
            );
          })
          .sort((a, b) => b.lastSeen - a.lastSeen)
      : [];
  const close = () => {
    if (panel === "nearby") game.current?.cancelNavigation();
    setSceneWord(null);
    setReviewWord(null);
    setDialog(null);
    setPanel(null);
  };
  function interact(e: Entity) {
    // When a menu closes, Phaser may tick before the new interaction's frame.
    // Clear the old tap target while the scene is still paused.
    game.current?.cancelNavigation();
    close();
    requestAnimationFrame(() => game.current?.interact(e.id));
  }
  const resetStick = () => {
    setStick({ x: 0, y: 0 });
    game.current?.joystick({ x: 0, y: 0 });
  };
  function moveStick(e: ReactPointer<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const p = stickVector(
      e.clientX - box.left - box.width / 2,
      e.clientY - box.top - box.height / 2,
      Math.min(box.width, box.height) / 2.55,
    );
    setStick(p);
    game.current?.joystick(p);
  }
  const full = () => {
    const el = stage.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      void el
        .requestFullscreen()
        .catch(() => setNotice("Trình duyệt không hỗ trợ toàn màn hình."));
    } else setNotice("Trình duyệt không hỗ trợ toàn màn hình.");
  };
  return (
    <main className={profile.settings.largeText ? "app large" : "app"}>
      <header className="top">
        <div className="brand">
          <img src="/icon.svg" alt="" width="45" height="45" />
          <div>
            <strong>
              Lingo<span>Trip</span>
            </strong>
            <small>NHẬT KÝ VIỄN DU</small>
          </div>
        </div>
        <div className="triptag">
          <i /> CHẶNG 01 <b>·</b>{" "}
          {beijing && !profile.journey
            ? "TRẠM KHỞI HÀNH"
            : experience.region.toUpperCase()}
        </div>
        <button
          className="player"
          aria-label="Hồ sơ lữ khách"
          type="button"
          disabled={!loaded}
          onClick={() => setPanel("profile")}
        >
          <span className="avatar">
            <ClayPortrait look={profile.avatar} />
          </span>
          <span>
            <b>{profile.name}</b>
            <small>Chế độ khách</small>
          </span>
          <Icon name="profile" size={16} />
        </button>
      </header>
      <div className="intro">
        <div>
          <div className="eyebrow">
            <span>01</span> / NHẬT KÝ HÀNH TRÌNH
          </div>
          <h1>
            Chào,{" "}
            <em>{profile.name === "Lữ khách" ? "lữ khách" : profile.name}.</em>
          </h1>
          <p>
            {beijing && !profile.journey
              ? "Một chuyến đi mới bắt đầu ở sân ga nhỏ."
              : experience.intro}
          </p>
        </div>
        <button
          className="progress"
          aria-label={profile.journey ? "Túi đồ và hộ chiếu" : "Số điểm đã ghé"}
          type="button"
          onClick={() => setPanel(profile.journey ? "bag" : "journal")}
        >
          <Icon name="pin" />
          <div>
            <strong>
              {profile.journey
                ? profile.journey.wallet + " CNY"
                : profile.visited.length + " / 2"}
            </strong>
            <small>{profile.journey ? "VÍ TRONG GAME" : "ĐIỂM ĐÃ GHÉ"}</small>
          </div>
        </button>
      </div>
      <section
        className="stage"
        ref={stage}
        aria-label="Thế giới trò chơi"
        data-world={w.id}
        data-atmosphere={atmosphere?.sound}
        data-still={profile.settings.reducedMotion ? "true" : undefined}
        data-position={`${profile.position.x.toFixed(2)},${profile.position.y.toFixed(2)}`}
      >
        <div className="world" ref={host} />
        {atmosphere && <div className="scene-light" aria-hidden="true" />}
        {!ready && (
          <div className="loading" role="status">
            {error || "Đang mở sân ga…"}
          </div>
        )}
        <div className="location">
          <Icon name="pin" size={19} />
          <div>
            <strong>{w.title}</strong>
            <small>{atmosphere?.caption || w.subtitle}</small>
          </div>
        </div>
        <button
          className="map-box map-button"
          type="button"
          aria-label="Bản đồ hành trình"
          onClick={() => setPanel("map")}
        >
          <MiniMap profile={profile} />
          <small>BẢN ĐỒ KHU VỰC</small>
        </button>
        <div className="game-controls">
          <WorldAmbience
            theme={w.theme}
            paused={!ready || !!dialog || !!panel}
          />
          <button
            type="button"
            title="Toàn màn hình"
            aria-label="Toàn màn hình"
            onClick={full}
          >
            <Icon name="full" />
          </button>
          <button
            type="button"
            title="Tương tác gần đây"
            aria-label="Tương tác quanh đây"
            disabled={!ready}
            onClick={() => {
              game.current?.cancelNavigation();
              setPanel("nearby");
            }}
          >
            <Icon name="compass" />
            <span>Khám phá</span>
          </button>
        </div>
        {profile.settings.joystick && (
          <button
            className="joystick"
            type="button"
            aria-label="Cần điều khiển cảm ứng"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              moveStick(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) moveStick(e);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            onLostPointerCapture={resetStick}
          >
            <span
              style={{
                transform: `translate(${stick.x * 19}px,${stick.y * 19}px)`,
              }}
            />
          </button>
        )}
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
      </section>
      <footer className="hud">
        <div className="hints">
          <span className="touch-tip">
            Chạm sàn để đi. Chạm người hoặc đồ vật để mở.
          </span>
          <span className="mouse-tip">
            Bấm sàn để đi. Bấm người hoặc đồ vật để mở.
          </span>
        </div>
        <div className="tools">
          {beijing && (
            <button
              type="button"
              disabled={!loaded}
              className="quests-tool"
              onClick={() => setPanel("quests")}
            >
              <Icon name="quest" /> <span>Nhiệm vụ</span>
            </button>
          )}
          <button type="button" onClick={() => setPanel("journal")}>
            <Icon name="journal" /> <span>Nhật ký</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAttempt((n) => n + 1);
              setPanel("vocabulary");
            }}
          >
            <Icon name="journal" /> <span>Sổ từ</span>
          </button>
          <button type="button" onClick={() => setPanel("settings")}>
            <Icon name="settings" /> <span>Cài đặt</span>
          </button>
        </div>
      </footer>
      {goal && (
        <button
          type="button"
          className="quest-tracker"
          onClick={() => setPanel("quests")}
        >
          <Icon name="quest" size={17} />
          <span>
            <strong>
              {goal.route.title} ({goal.index}/{goal.route.goals.length})
            </strong>{" "}
            {goal.goal.text}
          </span>
          <Icon name="arrow" size={16} />
        </button>
      )}
      <div className="footnote">
        <span>
          <Icon name={storageOk ? "check" : "sun"} size={15} />{" "}
          {storageOk
            ? "Tiến độ lưu trên thiết bị"
            : "Không thể lưu trên thiết bị này"}
        </span>
        <span>LingoTrip · Bản phát triển</span>
      </div>
      <dialog
        ref={section}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        aria-labelledby="panel-title"
      >
        <button
          className="close"
          type="button"
          aria-label="Đóng"
          onClick={close}
        >
          <Icon name="close" />
        </button>
        {dialog && (
          <>
            <ClayPortrait
              className="dialog-avatar"
              look={dialog.kind === "npc" ? dialog.look || "npc" : "object"}
            />
            <div className="eyebrow">
              {dialog.role || (dialog.kind === "npc" ? "GẶP GỠ" : "KHÁM PHÁ")}
            </div>
            <h2 id="panel-title">{dialog.label}</h2>
            {note && <p className="world-clue">{note}</p>}
            {conversation && (
              <ConversationCard
                key={conversation.id + ":" + attempt}
                scenario={conversation}
                npcLabel={dialog.role || "Nhân viên"}
                onComplete={creditQuest}
                onQuest={() => {
                  close();
                  setPanel("quests");
                }}
              />
            )}
            {releasedDialogue ? (
              <>
                <ol>
                  {releasedDialogue.payload.turns.map((turn, i) => (
                    <li key={i}>
                      <b>{turn.speaker}</b>{" "}
                      <span lang={releasedDialogue.locale}>{turn.text}</span>
                      <br />
                      <small>{turn.translationVi}</small>
                    </li>
                  ))}
                </ol>
                <ListeningDisclosure title="Nghe đoạn hội thoại mẫu">
                  <LocalListening
                    key={releasedDialogue.id + "@" + releasedDialogue.version}
                    text={releasedDialogue.payload.turns
                      .map((turn) => turn.text)
                      .join(" ")}
                    locale={releasedDialogue.locale}
                    label="hội thoại mẫu"
                  />
                </ListeningDisclosure>
              </>
            ) : (
              !word &&
              !conversation &&
              !note && (
                <p>
                  {learning.state === "loading"
                    ? "Đang kiểm tra học liệu…"
                    : "Điểm này hiện chỉ để khám phá."}
                </p>
              )
            )}
            {sceneWords.length > 1 && (
              <label className="filter-word point-words">
                Từ tại điểm này ({sceneWords.length})
                <select
                  value={selectedSceneWord}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!sceneWords.includes(id)) return;
                    setSceneWord(id);
                  }}
                >
                  {sceneWords.map((id) => {
                    const item = wordsById.get(id);
                    return (
                      item && (
                        <option key={id} value={id}>
                          {item.zh} · {item.vi}
                        </option>
                      )
                    );
                  })}
                </select>
              </label>
            )}
            {word && (
              <VocabularyCard
                key={word.id}
                word={word}
                entry={study[word.id]}
                onSave={() => studyChange(word.id, "save")}
                onReview={(known) =>
                  studyChange(word.id, known ? "known" : "review")
                }
              />
            )}
            {learning.exercises.get(dialog.id)?.map((ex) => (
              <ExerciseCard key={ex.id + "@" + ex.version} exercise={ex} />
            ))}
            <button className="primary" type="button" onClick={close}>
              Tiếp tục chuyến đi <Icon name="arrow" />
            </button>
          </>
        )}
        {panel === "profile" && (
          <>
            <div className="eyebrow">HỒ SƠ KHÁCH</div>
            <h2 id="panel-title">Lữ khách của bạn</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("name") || "",
                );
                const p = readProfile({ ...current.current, name });
                if (!p) {
                  setNotice("Dùng tên 2–28 ký tự, chữ hoặc số.");
                  return;
                }
                update(p, true);
                close();
              }}
            >
              <label>
                Tên hiển thị
                <input
                  name="name"
                  defaultValue={profile.name}
                  minLength={2}
                  maxLength={28}
                  required
                />
              </label>
              <p className="label">Nhân vật và trang phục</p>
              <div className="avatar-options">
                {avatars.map((a, i) => (
                  <button
                    type="button"
                    key={a}
                    aria-pressed={profile.avatar === a}
                    onClick={() =>
                      update({ ...current.current, avatar: a }, true)
                    }
                  >
                    <ClayPortrait look={a} />
                    <span>{names[i]}</span>
                  </button>
                ))}
              </div>
              <button className="primary" type="submit">
                Lưu hồ sơ <Icon name="check" />
              </button>
              {notice && <small role="alert">{notice}</small>}
            </form>
          </>
        )}
        {panel === "settings" && (
          <>
            <div className="eyebrow">TRẢI NGHIỆM</div>
            <h2 id="panel-title">Cài đặt chuyến đi</h2>
            <label className="filter-word experience-choice">
              Ngôn ngữ và hành trình
              <select
                value={experience.id}
                disabled={!loaded}
                onChange={(event) => {
                  const next = experienceId(event.target.value);
                  if (next === experience.id) return;
                  void persist(current.current, experience.id);
                  onChangeExperience(next);
                }}
              >
                {experienceList.map((destination) => (
                  <option key={destination.id} value={destination.id}>
                    {destination.title}
                  </option>
                ))}
              </select>
            </label>
            <p className="small">
              Mỗi hành trình có sổ từ và tiến độ riêng trên thiết bị.
            </p>

            {(
              [
                ["largeText", "Hiển thị chữ lớn"],
                ["reducedMotion", "Giảm chuyển động"],
                ["joystick", "Hiện cần điều khiển trên thiết bị cảm ứng"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="toggle">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={profile.settings[key]}
                  onChange={(e) =>
                    update(
                      {
                        ...current.current,
                        settings: {
                          ...current.current.settings,
                          [key]: e.target.checked,
                        },
                      },
                      true,
                    )
                  }
                />
              </label>
            ))}
            <p className="small">
              AI: {featureFlags.ai ? "Bật" : "Tắt"}. Không yêu cầu microphone
              hoặc tài khoản.
            </p>
            <a
              className="source-link"
              href="/audio/credits.html"
              target="_blank"
              rel="noreferrer"
            >
              Tác giả bản thu
            </a>
          </>
        )}
        {panel === "journal" && (
          <>
            <div className="eyebrow">CẨM NANG</div>
            <h2 id="panel-title">Nhật ký hành trình</h2>
            <p>Những nơi bạn đã ghé sẽ xuất hiện ở đây.</p>
            <ul className="visited">
              {profile.visited.map((id) => (
                <li key={id}>
                  <Icon name="pin" />
                  {worldById.get(id)?.title}
                </li>
              ))}
            </ul>
            <p className="small">
              {profile.interactions.length} cuộc gặp hoặc vật thể đã khám phá.
            </p>
          </>
        )}
        {panel === "bag" && profile.journey && (
          <>
            <div className="eyebrow">ĐỒ DÙNG KHỞI HÀNH</div>
            <h2 id="panel-title">Hành lý của bạn</h2>
            <ul className="visited">
              <li>
                <Icon name="journal" /> Hộ chiếu trong game
              </li>
              <li>
                <Icon name="profile" /> Một kiện hành lý
              </li>
              <li>
                <Icon name="check" /> {profile.journey.wallet} CNY trong game
              </li>
            </ul>
            <p className="small">
              Không dùng giấy tờ thật. Số dư là vật phẩm trong trò chơi, không
              phải giá hoặc tiền thật.
            </p>
          </>
        )}
        {panel === "quests" && (
          <QuestPanel
            progress={quests}
            world={w.id}
            ready={ready}
            storageOk={questStorage}
            onGuide={interact}
            onSelect={(id) => keepQuests(selectQuest(questRef.current, id))}
          />
        )}
        {panel === "map" && (
          <>
            <div className="eyebrow">
              {beijing ? "TỪ SÂN BAY ĐẾN PHỐ CỔ" : "TỪ NHÀ GA ĐẾN QUÁN CÀ PHÊ"}
            </div>
            <h2 id="panel-title">Bản đồ hành trình</h2>
            <TripMap profile={profile} experience={experience} />
            <p className="small">
              Bạn đang ở <b>{w.title}</b>. Chọn một cổng ở khu vực hiện tại để
              đi tiếp.
            </p>
            <ul className="nearby">
              {w.entities
                .filter((e) => e.kind === "portal")
                .map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => interact(e)}>
                      {e.label}
                      <Icon name="arrow" />
                    </button>
                  </li>
                ))}
            </ul>
            <details>
              <summary>
                Các khu ở {experience.region} (
                {
                  profile.visited.filter((id) =>
                    experience.worlds.some((q) => q.id === id),
                  ).length
                }
                /{experience.worlds.length})
              </summary>
              <ul className="world-list">
                {experience.worlds.map((q) => (
                  <li key={q.id}>
                    <span>{q.title}</span>
                    <small>
                      {w.id === q.id
                        ? "Đang ở đây"
                        : profile.visited.includes(q.id)
                          ? "Đã ghé"
                          : "Chưa ghé"}
                    </small>
                  </li>
                ))}
              </ul>
            </details>
            {w.source && (
              <a
                className="source-link"
                href={w.source}
                target="_blank"
                rel="noreferrer"
              >
                Nguồn tham khảo địa danh
              </a>
            )}
          </>
        )}
        {panel === "practice" && (
          <PracticePanel
            experience={experience}
            study={study}
            words={wordsById}
            state={learning.state}
            onBack={() => setPanel("vocabulary")}
          />
        )}
        {panel === "vocabulary" && (
          <>
            <div className="eyebrow">TỪ GẶP TRÊN HÀNH TRÌNH</div>
            <h2 id="panel-title">Sổ từ vựng</h2>
            {word ? (
              <>
                <button
                  className="back-word"
                  type="button"
                  onClick={() => setReviewWord(null)}
                >
                  Về danh sách
                </button>
                <VocabularyCard
                  key={word.id}
                  word={word}
                  entry={study[word.id]}
                  onSave={() => studyChange(word.id, "save")}
                  onReview={(known) =>
                    studyChange(word.id, known ? "known" : "review")
                  }
                />
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  onClick={() => setPanel("practice")}
                >
                  Mở buổi ôn
                </button>
                <label className="filter-word">
                  Lọc từ đã gặp
                  <select
                    value={studyFilter}
                    onChange={(e) =>
                      setStudyFilter(e.target.value as typeof studyFilter)
                    }
                  >
                    <option value="all">Tất cả</option>
                    <option value="saved">Đã lưu</option>
                    <option value="review">Cần ôn</option>
                    <option value="mastered">Tự đánh dấu đã nhớ</option>
                  </select>
                </label>
                <label className="filter-word study-search">
                  Tìm từ đã gặp
                  <input
                    type="search"
                    value={studyQuery}
                    placeholder={
                      beijing
                        ? "Chữ Hán, Pinyin, nghĩa hoặc chủ đề"
                        : "Từ tiếng Anh, nghĩa hoặc chủ đề"
                    }
                    onChange={(e) => setStudyQuery(e.target.value)}
                  />
                </label>
                {!Object.keys(study).length && (
                  <p>Từ bạn gặp trong chuyến đi sẽ xuất hiện ở đây.</p>
                )}
                {!!Object.keys(study).length && !notebookEntries.length && (
                  <p role="status">
                    {learning.state === "loading"
                      ? "Đang kiểm tra học liệu…"
                      : !wordsById.size
                        ? "Chưa mở được từ đã gặp. Tiến độ cũ vẫn được lưu."
                        : "Không có từ khớp với tìm kiếm hoặc bộ lọc."}
                  </p>
                )}
                <ul className="nearby">
                  {notebookEntries.map((e) => {
                    const entry = wordsById.get(e.id);
                    return (
                      entry && (
                        <li key={e.id}>
                          <button
                            type="button"
                            onClick={() => setReviewWord(e.id)}
                          >
                            <span>
                              <b lang={experience.locale}>{entry.zh}</b> ·{" "}
                              {entry.vi}
                            </span>
                            <Icon name="arrow" />
                          </button>
                        </li>
                      )
                    );
                  })}
                </ul>
              </>
            )}
          </>
        )}
        {panel === "nearby" && (
          <>
            <div className="eyebrow">{w.title}</div>
            <h2 id="panel-title">Tương tác quanh đây</h2>
            <NearbyPanel
              key={w.id}
              entities={w.entities}
              position={profile.position}
              onChoose={interact}
              arrow={<Icon name="arrow" />}
            />
          </>
        )}
      </dialog>
    </main>
  );
}
function DestinationApp() {
  const [id, setId] = useState(loadExperience);
  return (
    <App
      key={id}
      experience={experiences[id]}
      onChangeExperience={(next) => {
        saveExperience(next);
        setId(next);
      }}
    />
  );
}
createRoot(document.getElementById("root")!).render(<DestinationApp />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
