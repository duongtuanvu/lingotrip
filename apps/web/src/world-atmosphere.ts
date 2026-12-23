import { objectHint } from "../../../packages/core/object-hints.ts";

const themes = {
  airport: ["street", "Hành lang nhà ga"],
  metro: ["street", "Sảnh tàu điện"],
  "metro-car": ["interior", "Khoang lên xuống tàu"],
  street: ["street", "Đường phố Đông Thành"],
  "life-rain": ["rain", "Mưa nhẹ ở phố Đông Thành"],
  hutong: ["courtyard", "Ngõ nhỏ Hutong"],
  hotel: ["interior", "Sảnh đón khách"],
  "hotel-room": ["interior", "Phòng nghỉ khách sạn"],
  food: ["dining", "Không gian bàn ăn"],
  market: ["dining", "Gian hàng khu chợ"],
  shop: ["interior", "Lối đi giữa các kệ"],
  park: ["courtyard", "Lối dạo ven hồ"],
  palace: ["courtyard", "Sân lát đá"],
} as const;

export function atmosphereFor(theme?: string) {
  if (!theme || !Object.hasOwn(themes, theme)) return;
  const [sound, caption] = themes[theme as keyof typeof themes];
  return { sound, caption, source: "/audio/ambience/" + sound + ".mp3" };
}

const clues: Readonly<Record<string, string>> = {
  "restaurant/pickup-tray":
    "Quầy này có khay để đặt món đã chuẩn bị. Nếu bạn muốn gọi một bát mì bò, hãy gặp nhân viên Cao Giai.",
  "restaurant/tea-cups":
    "Cốc trên bàn dùng để đựng đồ uống. Khi gọi một cốc trà nóng trong hội thoại, bạn có thể dùng cụm 一杯热茶.",
  "hotel/lobby-seats":
    "Khách có thể ngồi chờ tại sảnh trong game. Hãy gặp lễ tân Vương Lệ để luyện cách nói rằng bạn đã đặt một phòng.",
  "hotel/key-card-stand":
    "Đây là nơi đặt thẻ ra vào phòng trong game. Trong tiếng Trung, 房卡 có nghĩa là thẻ phòng.",
  "convenience/bottle-rack":
    "Kệ này trưng bày các chai nước. Khi bạn muốn nói một chai nước, hãy dùng cụm 一瓶水.",
  "convenience/receipt-holder":
    "Đây là khay để hóa đơn mua hàng. Bạn có thể gặp Kiều Tân để luyện cách hỏi đổi hoặc trả một chai nước.",
};

const greetings: Readonly<Record<string, string>> = {
  "restaurant/gao":
    "Cao Giai có thể giúp bạn luyện gọi món ăn và đồ uống tại bàn.",
  "hotel/wang":
    "Vương Lệ đang trực ở sảnh. Bạn có thể luyện cách làm thủ tục nhận phòng.",
  "convenience/qiao":
    "Kiều Tân phụ trách quầy cửa hàng. Bạn có thể luyện cách hỏi đổi một món hàng đã mua.",
  "dongcheng/li":
    "Lý Văn đang đi dạo ở Đông Thành. Bạn có thể hỏi người dân này đường đến cửa hàng tiện lợi.",
};

export function worldNote(world: string, entity: string, kind: string) {
  const authored = kind === "object" ? objectHint(world, entity) : undefined;
  if (authored) return authored;
  return (kind === "npc" ? greetings : kind === "object" ? clues : {})[
    world + "/" + entity
  ];
}
