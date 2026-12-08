import type { Link, Revision } from "./model.ts";

const ref = (id: string): Link => ({ id, version: 1 });

const areas = [
  {
    world: "london-tube",
    topic: "transport",
    objective: "ask-route",
    context:
      "Bạn đang ở một ga tàu điện mô phỏng tại London và muốn hỏi nơi mua vé hoặc cách tìm sân ga.",
    npc: "ellie",
    role: "Nhân viên nhà ga",
    points: [
      [
        "ticket-kiosk",
        "single-ticket",
        "return-ticket",
        "ticket-machine",
        "contactless-card",
      ],
      ["way-out", "platform", "way-out", "line"],
    ],
    words: [
      [
        "single-ticket",
        "single ticket",
        "vé một chiều",
        "Danh từ",
        "I need a single ticket for this journey.",
        "Tôi cần một vé một chiều cho chuyến đi này.",
      ],
      [
        "return-ticket",
        "return ticket",
        "vé khứ hồi",
        "Danh từ",
        "We need two return tickets for our trip.",
        "Chúng tôi cần hai vé khứ hồi cho chuyến đi của mình.",
      ],
      [
        "ticket-machine",
        "ticket machine",
        "máy bán vé",
        "Danh từ",
        "I can buy a ticket at this ticket machine.",
        "Tôi có thể mua một vé ở máy bán vé này.",
      ],
      [
        "contactless-card",
        "contactless card",
        "thẻ thanh toán không tiếp xúc",
        "Danh từ",
        "I have a contactless card in my wallet.",
        "Tôi có một thẻ thanh toán không tiếp xúc trong ví.",
      ],
      [
        "platform",
        "platform",
        "sân ga",
        "Danh từ",
        "Our train leaves from the platform shown on the display.",
        "Tàu của chúng ta khởi hành từ sân ga ghi trên bảng điện tử.",
      ],
      [
        "way-out",
        "way out",
        "lối ra",
        "Danh từ",
        "I am looking for the way out of the station.",
        "Tôi đang tìm lối ra khỏi nhà ga.",
      ],
      [
        "line",
        "line",
        "tuyến tàu",
        "Danh từ",
        "I need to check which line goes to my station.",
        "Tôi cần kiểm tra tuyến tàu nào đi đến ga của mình.",
      ],
    ],
    turns: [
      [
        "Ellie",
        "Hello. How can I help you?",
        "Xin chào. Tôi có thể giúp gì cho quý khách ạ?",
      ],
      [
        "Khách",
        "Could you show me where to buy a single ticket, please?",
        "Anh/chị có thể chỉ giúp tôi nơi mua một vé một chiều được không ạ?",
      ],
      [
        "Ellie",
        "You can use the ticket machine next to the information desk.",
        "Quý khách có thể dùng máy bán vé cạnh quầy thông tin.",
      ],
    ],
    exercise: {
      prompt:
        "Bạn cần mua một vé một chiều. Hãy viết một câu hỏi lịch sự để nhờ nhân viên chỉ nơi mua vé.",
      answers: [
        [
          "Could you show me where to buy a single ticket, please?",
          "correct",
          "Bạn đã yêu cầu chỉ nơi mua đúng loại vé: một vé một chiều.",
        ],
        [
          "Where can I buy a single ticket, please?",
          "alternative",
          "Câu hỏi nêu rõ loại vé và dùng please để giữ giọng lịch sự.",
        ],
      ],
      explanationVi:
        "Cụm single ticket nghĩa là vé một chiều. Bạn có thể hỏi trực tiếp bằng Where can I buy… hoặc nhờ chỉ chỗ bằng Could you show me where to buy…",
    },
  },
  {
    world: "london-cafe",
    topic: "food",
    objective: "order-food",
    context:
      "Bạn ghé một quán cà phê mô phỏng tại London và muốn gọi một cốc cà phê với sữa yến mạch.",
    npc: "sam",
    role: "Nhân viên quán cà phê",
    points: [
      ["chalk-menu", "menu", "oat-milk", "decaf", "eat-in"],
      ["takeaway-cups", "cup", "takeaway", "receipt"],
    ],
    words: [
      [
        "menu",
        "menu",
        "thực đơn",
        "Danh từ",
        "Could I see the menu before I order a drink?",
        "Tôi có thể xem thực đơn trước khi gọi đồ uống không ạ?",
      ],
      [
        "oat-milk",
        "oat milk",
        "sữa yến mạch",
        "Danh từ",
        "Could I have a coffee with oat milk, please?",
        "Cho tôi một cốc cà phê với sữa yến mạch được không ạ?",
      ],
      [
        "decaf",
        "decaf",
        "cà phê đã khử caffeine",
        "Danh từ",
        "I would like a cup of decaf, please.",
        "Tôi muốn gọi một cốc cà phê đã khử caffeine ạ.",
      ],
      [
        "eat-in",
        "eat in",
        "dùng tại quán",
        "Cụm động từ",
        "We would like to eat in today, please.",
        "Hôm nay chúng tôi muốn dùng tại quán ạ.",
      ],
      [
        "cup",
        "cup",
        "cái cốc; một cốc",
        "Danh từ",
        "I would like one cup of tea, please.",
        "Tôi muốn gọi một cốc trà ạ.",
      ],
      [
        "takeaway",
        "takeaway",
        "đồ ăn hoặc đồ uống mang đi",
        "Danh từ",
        "I ordered a takeaway for lunch.",
        "Tôi đã đặt một phần đồ ăn mang đi cho bữa trưa.",
      ],
      [
        "receipt",
        "receipt",
        "hóa đơn mua hàng",
        "Danh từ",
        "Could I have a receipt for my order, please?",
        "Tôi có thể xin hóa đơn cho đơn hàng của mình không ạ?",
      ],
    ],
    turns: [
      [
        "Sam",
        "Hello. What would you like to drink?",
        "Xin chào. Quý khách muốn uống gì ạ?",
      ],
      [
        "Khách",
        "Could I have a cup of coffee with oat milk, please?",
        "Cho tôi một cốc cà phê với sữa yến mạch được không ạ?",
      ],
      [
        "Sam",
        "Of course. Would you like your coffee to take away?",
        "Được ạ. Quý khách có muốn mang cốc cà phê đi không?",
      ],
      [
        "Khách",
        "Yes, I would like it to take away, please.",
        "Vâng, tôi muốn mang cốc cà phê đi ạ.",
      ],
    ],
    exercise: {
      prompt:
        "Bạn muốn gọi một cốc cà phê với sữa yến mạch. Hãy viết một lời gọi đồ uống lịch sự bằng tiếng Anh.",
      answers: [
        [
          "Could I have a cup of coffee with oat milk, please?",
          "correct",
          "Bạn đã nói rõ đồ uống muốn gọi là một cốc cà phê với sữa yến mạch.",
        ],
        [
          "I would like a cup of coffee with oat milk, please.",
          "alternative",
          "Bạn có thể dùng I would like… để gọi món lịch sự.",
        ],
      ],
      explanationVi:
        "Cụm a cup of coffee nêu rõ một cốc cà phê. Cụm with oat milk bổ sung loại sữa bạn muốn dùng.",
    },
  },
] as const;

export function londonContent(): Revision[] {
  const records: Revision[] = [];
  for (const area of areas) {
    const base: Omit<Revision<"vocabulary">, "id" | "kind" | "payload"> = {
      version: 1,
      language: "en",
      locale: "en-GB",
      curriculumId: "cefr",
      curriculumVersion: "2020",
      levelId: null,
      topicIds: [area.topic],
      objectiveIds: [area.objective],
      register: "polite",
      contextVi: area.context,
      status: "PUBLISHED",
      provenance: "editorial",
      sourceRefs: [],
    };
    const wordRef = (id: string) => ref(area.world + "-" + id);
    for (const [
      id,
      lemma,
      meaningVi,
      partOfSpeech,
      text,
      translationVi,
    ] of area.words) {
      const word = wordRef(id);
      const example = ref(word.id + "-example");
      records.push(
        {
          ...base,
          id: word.id,
          kind: "vocabulary",
          payload: {
            lemma,
            partOfSpeech,
            senses: [{ id: "primary", meaningVi, contextVi: area.context }],
            variants: [],
            pronunciations: [],
            synonyms: [],
            antonyms: [],
            collocations: [],
            examples: [example],
            details: { language: "en" },
          },
        },
        {
          ...base,
          id: example.id,
          kind: "example",
          payload: { text, translationVi, vocabulary: [word] },
        },
      );
    }
    const dialogue = ref(area.world + "-conversation");
    const exercise = ref(area.world + "-exercise");
    const interactions: Revision<"lesson">["payload"]["interactions"] =
      area.points.map(([entityId, ...words]) => ({
        kind: "object",
        sceneId: area.world,
        entityId,
        units: words.map(wordRef),
      }));
    // Keep the dialogue and its words together in the point release.
    const linkedWords = area.words.slice(0, 2).map(([id]) => wordRef(id));
    interactions.push({
      kind: "npc",
      sceneId: area.world,
      entityId: area.npc,
      units: [dialogue, ...linkedWords],
    });
    records.push(
      {
        ...base,
        id: dialogue.id,
        kind: "dialogue",
        payload: {
          npcRole: area.role,
          locationId: area.world,
          relationship: "Khách hỏi người phục vụ",
          goal: area.context,
          contextVi: area.context,
          turns: area.turns.map(([speaker, text, translationVi]) => ({
            speaker,
            text,
            translationVi,
            responses: [],
          })),
          vocabulary: linkedWords,
          grammar: [],
          culture: [],
        },
      },
      {
        ...base,
        id: exercise.id,
        kind: "exercise",
        payload: {
          prompt: area.exercise.prompt,
          explanationVi: area.exercise.explanationVi,
          answers: area.exercise.answers.map(
            ([text, classification, rationaleVi]) => ({
              text,
              classification,
              rationaleVi,
              locale: "en-GB",
            }),
          ),
          prerequisites: [dialogue],
        },
      },
      {
        ...base,
        id: area.world + "-lesson",
        kind: "lesson",
        payload: {
          locationId: area.world,
          interactions,
          units: [
            ...new Map(
              interactions.flatMap((i) => i.units).map((r) => [r.id, r]),
            ).values(),
            exercise,
          ],
        },
      },
    );
  }
  return records;
}
