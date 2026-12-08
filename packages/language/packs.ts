import type { Pack } from "./model.ts";
const topics = [
  { id: "airport", labelVi: "Sân bay" },
  { id: "transport", labelVi: "Đi lại" },
  { id: "hotel", labelVi: "Lưu trú" },
  { id: "food", labelVi: "Ăn uống" },
  { id: "shopping", labelVi: "Mua sắm" },
];
const objectives = [
  { id: "find-baggage", topicId: "airport", labelVi: "Hỏi vị trí lấy hành lý" },
  {
    id: "ask-route",
    topicId: "transport",
    labelVi: "Hỏi lối đi và phương tiện",
  },
  { id: "check-in", topicId: "hotel", labelVi: "Trao đổi khi nhận phòng" },
  {
    id: "order-food",
    topicId: "food",
    labelVi: "Gọi món và nêu nhu cầu ăn uống",
  },
  {
    id: "ask-price",
    topicId: "shopping",
    labelVi: "Hỏi giá và phương thức thanh toán",
  },
];
const scale = ["A1", "A2", "B1", "B2", "C1", "C2"];
const nums = (length: number) =>
  Array.from({ length }, (_, i) => String(i + 1));
export const packs = [
  {
    schemaVersion: 1,
    id: "en",
    version: "1.0.0",
    nameVi: "Tiếng Anh",
    variants: [
      {
        id: "en-GB",
        locale: "en-GB",
        territories: ["GB"],
        dialect: "British English",
        scripts: ["Latn"],
        transcription: ["IPA"],
      },
      {
        id: "en-US",
        locale: "en-US",
        territories: ["US"],
        dialect: "American English",
        scripts: ["Latn"],
        transcription: ["IPA"],
      },
    ],
    curricula: [
      {
        id: "cefr",
        version: "2020",
        framework: "CEFR Companion Volume",
        reference:
          "https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions",
        levels: ["Pre-A1", ...scale],
      },
    ],
    topics,
    objectives,
    guidance: {
      pronunciation: ["IPA và trọng âm theo từng biến thể."],
      register: ["Phân biệt thân mật với giao tiếp dịch vụ."],
      culture: [
        "Đánh giá ngữ cảnh theo vùng, không mặc định Anh–Mỹ giống nhau.",
      ],
    },
    acceptedVariantIds: ["en-GB", "en-US"],
  },
  {
    schemaVersion: 1,
    id: "zh",
    version: "1.0.0",
    nameVi: "Tiếng Trung",
    variants: [
      {
        id: "zh-Hans-CN",
        locale: "zh-Hans-CN",
        territories: ["CN"],
        dialect: "Quan thoại phổ thông",
        scripts: ["Hans"],
        transcription: ["Hanyu Pinyin"],
      },
      {
        id: "zh-Hant-TW",
        locale: "zh-Hant-TW",
        territories: ["TW"],
        dialect: "Quan thoại Đài Loan",
        scripts: ["Hant"],
        transcription: ["Hanyu Pinyin", "Bopomofo"],
      },
    ],
    curricula: [
      {
        id: "gf0025",
        version: "2021",
        framework: "GF 0025–2021",
        reference:
          "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
        levels: nums(9),
        examination: {
          system: "HSK (phiên bản kỳ thi được lưu riêng)",
          reference: "https://www.chinesetest.cn/syllabus",
        },
      },
    ],
    topics: [
      ...topics,
      { id: "documents", labelVi: "Giấy tờ" },
      { id: "time", labelVi: "Thời gian" },
      { id: "directions", labelVi: "Chỉ đường" },
      { id: "fares", labelVi: "Vé và giá" },
      { id: "streets", labelVi: "Đường phố" },
      { id: "communication", labelVi: "Giao tiếp" },
      { id: "old-town", labelVi: "Phố cổ" },
      { id: "etiquette", labelVi: "Ứng xử" },
      { id: "amenities", labelVi: "Tiện ích" },
      { id: "taste", labelVi: "Khẩu vị" },
      { id: "payment", labelVi: "Thanh toán" },
      { id: "market", labelVi: "Chợ" },
      { id: "landscape", labelVi: "Cảnh quan" },
      { id: "weather", labelVi: "Thời tiết" },
      { id: "culture", labelVi: "Văn hóa" },
    ],
    objectives,
    guidance: {
      pronunciation: [
        "Giữ riêng thanh từ điển, thanh nhẹ và biến điệu theo ngữ cảnh.",
      ],
      register: ["Không thay một cách xưng hô cho mọi vai giao tiếp."],
      culture: ["Không đánh đồng chữ giản thể/phồn thể hoặc từ vùng miền."],
    },
    acceptedVariantIds: ["zh-Hans-CN", "zh-Hant-TW"],
  },
  {
    schemaVersion: 1,
    id: "ko",
    version: "1.0.0",
    nameVi: "Tiếng Hàn",
    variants: [
      {
        id: "ko-KR",
        locale: "ko-KR",
        territories: ["KR"],
        dialect: "Tiếng Hàn chuẩn Hàn Quốc",
        scripts: ["Hang"],
        transcription: ["Revised Romanization"],
      },
    ],
    curricula: [
      {
        id: "kr-standard",
        version: "2020-54",
        framework: "Standard Curriculum for Korean Language",
        reference:
          "https://www.korean.go.kr/front/etcData/etcDataView.do?etc_seq=657&mn_id=216&pageIndex=1",
        levels: nums(6),
        examination: { system: "TOPIK", reference: "https://www.topik.go.kr/" },
      },
    ],
    topics,
    objectives,
    guidance: {
      pronunciation: [
        "Giữ dữ liệu Hangul, patchim, nối âm và cách đọc thực tế tách romanization.",
      ],
      register: [
        "Kính ngữ chủ thể và mức lịch sự của đuôi câu là hai chiều riêng.",
      ],
      culture: [
        "Mô tả quan hệ giữa người nói/nghe trước khi chọn cách xưng hô.",
      ],
    },
    acceptedVariantIds: ["ko-KR"],
  },
] satisfies Pack[];
export const packsById: ReadonlyMap<string, Pack> = new Map(
  packs.map((p) => [p.id, p]),
);
