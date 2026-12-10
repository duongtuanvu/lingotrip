import attendantPortrait from "./authoring/attendant/coordination-attendant-portrait.webp?url";
import thanksAudio from "./context-audio/thanks.mp3?url";
import teaAudio from "./context-audio/tea.mp3?url";
import "./interaction-dock.css";
import { cafeDeep } from "./deep-lesson.ts";

const cards = {
  "flat-sofa": {
    prompt: "Trong tiếng Trung, bạn gọi chiếc ghế sofa trước mặt là gì?",
    term: "沙发",
    pinyin: "shāfā",
    meaning: "ghế sofa",
    distractor: "书桌",
    explanation:
      "沙发 (shāfā) nghĩa là ghế sofa. 书桌 (shūzhuō) nghĩa là bàn học.",
  },
  "cafe-order-counter": {
    prompt:
      "Khi gọi một cốc trà ở quán cà phê, bạn dùng từ nào để nói «trà» trong tiếng Trung?",
    term: "茶",
    pinyin: "chá",
    meaning: "trà",
    distractor: "水",
    explanation: "茶 (chá) nghĩa là trà. 水 (shuǐ) nghĩa là nước.",
    audio: teaAudio,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Zh-ch%C3%A1.ogg",
  },
  "workplace-attendant": {
    prompt:
      "Nhân viên mời bạn vào văn phòng. Bạn sẽ cảm ơn nhân viên bằng câu nào?",
    term: "谢谢",
    pinyin: "xièxie",
    meaning: "cảm ơn",
    distractor: "不客气",
    explanation:
      "谢谢 (xièxie) nghĩa là cảm ơn. 不客气 (bù kèqi) nghĩa là không có gì, dùng để đáp lại lời cảm ơn.",
    audio: thanksAudio,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Zh-xi%C3%A8xie.ogg",
    dialogue: {
      speaker: "Nhân viên điều phối",
      zh: "请进！",
      pinyin: "Qǐng jìn!",
      vi: "Mời bạn vào!",
      portrait: attendantPortrait,
    },
  },
} as const;

export function mountInteractionDock(
  worldHost: HTMLElement,
  onDialogueLayout: (top?: number) => void,
  onDialogueState?: (id?: string) => void,
) {
  const panel = document.createElement("section");
  panel.className = "context-dock";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Học từ qua vật thể");
  worldHost.after(panel);
  for (const event of ["mousedown", "touchstart"])
    panel.addEventListener(event, (native) => native.stopPropagation(), {
      passive: true,
    });
  const reportDialogueLayout = () => {
    if (panel.hidden || panel.dataset.dialogue !== "true") return;
    onDialogueLayout(
      panel.getBoundingClientRect().top - worldHost.getBoundingClientRect().top,
    );
  };
  const resize = new ResizeObserver(reportDialogueLayout);
  resize.observe(panel);
  const saved = new Set<string>();
  let restore: HTMLElement | undefined;
  let returnFromDeep: (() => void) | undefined;

  function close(returnFocus = false) {
    if (panel.hidden) return;
    const wasFocused = panel.contains(document.activeElement);
    panel.querySelector("audio")?.pause();
    panel.hidden = true;
    if (panel.dataset.dialogue === "true") {
      onDialogueLayout();
      onDialogueState?.();
    }
    delete panel.dataset.dialogue;
    delete panel.dataset.deepLesson;
    returnFromDeep = undefined;
    panel.replaceChildren();
    if (returnFocus || wasFocused) {
      const target =
        restore?.isConnected && !restore.closest("[hidden]")
          ? restore
          : worldHost;
      target.focus({ preventScroll: true });
      if (returnFocus) target.scrollIntoView({ block: "nearest" });
    }
    restore = undefined;
  }

  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      if (returnFromDeep) returnFromDeep();
      else close(true);
    }
  });

  function open(id: string) {
    if (!Object.hasOwn(cards, id)) {
      close();
      return;
    }
    close();
    restore =
      document.activeElement instanceof HTMLButtonElement
        ? document.activeElement
        : worldHost;
    const card = cards[id as keyof typeof cards];
    const header = document.createElement("div");
    header.className = "context-dock__header";
    const title = document.createElement("h2");
    title.textContent =
      "dialogue" in card
        ? "Trò chuyện · Bản xem thử"
        : "Học từ qua vật thể · Bản xem thử";
    title.tabIndex = -1;
    const closeButton = button("Đóng", () => close(true));
    header.append(title, closeButton);
    const dialogue = document.createElement("div");
    if ("dialogue" in card) {
      panel.dataset.dialogue = "true";
      dialogue.className = "context-dock__dialogue";
      const portrait = document.createElement("img");
      portrait.src = card.dialogue.portrait;
      portrait.alt = "";
      const line = document.createElement("div");
      const speaker = document.createElement("strong");
      speaker.textContent = card.dialogue.speaker;
      const hanzi = document.createElement("p");
      hanzi.lang = "zh-Hans";
      hanzi.textContent = card.dialogue.zh;
      const translation = document.createElement("p");
      translation.textContent = `${card.dialogue.pinyin} · ${card.dialogue.vi}`;
      line.append(speaker, hanzi, translation);
      dialogue.append(portrait, line);
    }
    const prompt = document.createElement("p");
    prompt.textContent = card.prompt;
    const choices = document.createElement("div");
    choices.className = "context-dock__choices";
    const feedback = document.createElement("p");
    feedback.setAttribute("aria-live", "polite");
    const vocabulary = document.createElement("div");
    vocabulary.className = "context-dock__card";
    vocabulary.hidden = true;
    const term = document.createElement("strong");
    term.textContent = card.term;
    term.lang = "zh-Hans";
    const save = button("", () => {
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      updateSave();
    });
    function updateSave() {
      const active = saved.has(id);
      save.setAttribute("aria-pressed", String(active));
      save.textContent = active
        ? "Đã lưu trong phiên xem thử"
        : "Lưu từ vào phiên xem thử";
    }
    updateSave();
    vocabulary.append(term, ` (${card.pinyin}) · ${card.meaning} `, save);
    for (const answer of [card.distractor, card.term]) {
      const choice = button(answer, () => {
        feedback.textContent =
          answer === card.term
            ? `Đúng rồi! ${card.explanation}`
            : `Chưa đúng. ${card.explanation}`;
        vocabulary.hidden = false;
      });
      choice.lang = "zh-Hans";
      choices.append(choice);
    }
    if ("audio" in card) {
      const audio = document.createElement("audio");
      audio.src = card.audio;
      audio.preload = "none";
      const audioMessage = document.createElement("p");
      audioMessage.setAttribute("aria-live", "polite");
      const attribution = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "Nguồn âm thanh";
      const source = document.createElement("a");
      source.href = card.sourceUrl;
      source.textContent =
        "The Shtooka Project, Wei Gao và Vion Nicolas (2006)";
      const license = document.createElement("a");
      license.href = "https://creativecommons.org/licenses/by/2.0/fr/";
      license.textContent = "CC BY 2.0 Pháp";
      attribution.append(
        summary,
        source,
        " · ",
        license,
        " · Đã chuyển sang MP3.",
      );
      vocabulary.append(
        button("Nghe phát âm", () => {
          audio.currentTime = 0;
          void audio
            .play()
            .then(() => {
              audioMessage.textContent = `Đang phát từ ${card.term} (${card.pinyin}).`;
            })
            .catch(() => {
              audioMessage.textContent =
                "Không phát được âm thanh trên trình duyệt này.";
            });
        }),
        audioMessage,
        audio,
        attribution,
      );
    }
    const body = document.createElement("div");
    body.className = "context-dock__body";
    body.append(dialogue, prompt, choices, feedback, vocabulary);
    panel.append(header, body);
    if (id === "cafe-order-counter") {
      const entry = button("Học sâu", () => showDeep());
      entry.className = "context-dock__deep-entry";
      body.append(entry);
      const lesson = cafeDeep;

      function showDeep() {
        body.querySelector("audio")?.pause();
        const deep = document.createElement("div");
        deep.className = "context-dock__body context-dock__deep";
        const example = document.createElement("div");
        example.className = "context-dock__deep-example";
        const hanzi = line(lesson.example.example, "zh-Hans");
        hanzi.className = "context-dock__hanzi";
        example.append(
          hanzi,
          line(lesson.examplePinyin, "zh-Latn-pinyin"),
          line(lesson.example.translation),
        );

        const check = document.createElement("fieldset");
        check.className = "context-dock__deep-check";
        const prompt = document.createElement("legend");
        prompt.textContent = lesson.prompt;
        const reply = document.createElement("div");
        reply.setAttribute("role", "status");
        reply.className = "context-dock__deep-reply";
        check.append(prompt);
        for (const item of [lesson.example, lesson.response]) {
          const choice = button(item.example, () => {
            reply.replaceChildren(
              line(
                item.id === lesson.response.id
                  ? "Đúng rồi!"
                  : "Chưa đúng. Bạn có thể chọn lại.",
              ),
              line(lesson.response.example, "zh-Hans"),
              line(lesson.responsePinyin, "zh-Latn-pinyin"),
              line(lesson.explanation),
            );
            reply.scrollIntoView({ block: "nearest", behavior: "instant" });
          });
          choice.lang = "zh-Hans";
          check.append(choice);
        }

        const source = document.createElement("details");
        const name = document.createElement("summary");
        name.textContent = "Nguồn ví dụ";
        const authored = document.createElement("a");
        authored.href = lesson.source;
        authored.textContent = "Bộ câu Hoa ngữ của LingoTrip";
        const dictionary = document.createElement("a");
        dictionary.href = lesson.reading;
        dictionary.textContent = "Đối chiếu pinyin của từ trà xanh";
        source.append(name, authored, " · ", dictionary);
        deep.append(example, check, reply, source);
        const returnButton = button("Về quầy trà", () => returnFromDeep?.());
        returnFromDeep = () => {
          returnFromDeep = undefined;
          delete panel.dataset.deepLesson;
          title.textContent = "Học từ qua vật thể · Bản xem thử";
          returnButton.replaceWith(closeButton);
          deep.replaceWith(body);
          entry.focus({ preventScroll: true });
        };
        panel.dataset.deepLesson = "tea";
        title.textContent = "Học sâu · Gọi trà";
        closeButton.replaceWith(returnButton);
        body.replaceWith(deep);
        title.focus({ preventScroll: true });
      }
    }
    panel.hidden = false;
    reportDialogueLayout();
    title.focus({ preventScroll: true });
    if ("dialogue" in card) onDialogueState?.(id);
  }

  return { open, close };
}

function line(text: string, lang?: string) {
  const p = document.createElement("p");
  p.textContent = text;
  if (lang) p.lang = lang;
  return p;
}

function button(label: string, onClick: () => void) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = label;
  node.addEventListener("click", onClick);
  return node;
}
