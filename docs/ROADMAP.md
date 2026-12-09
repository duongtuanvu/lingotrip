# Roadmap chính thức · ACTIVE

| Phase | Phụ thuộc | Đầu ra / tiêu chí |
|---|---|---|
| 00 | — | Nguồn tài liệu chính duy nhất, chuyển tài liệu cũ thành tham chiếu; không xóa lịch sử. |
| A | 00 | Đối chiếu source/PR/nhánh, bản đồ đang dùng, save và trạng thái kiểm thử với main đã xác minh. |
| B | A | RC 2.5D: build/type/lint/format/content, Node, Chromium, Worker, WebKit, tài nguyên offline và D1 local. Production được đánh giá riêng. |
| C | — | **SKIPPED** theo quyết định người dùng: bỏ MiniMax, không xin key/không gọi dịch vụ. |
| D | A; B đang kiểm thử song song | Art Bible và ba hướng đồng đề tài: Soft Cozy Modern / Premium Modern Chibi / Stylized Urban Life; nam/nữ/NPC, môi trường đương đại, animation có chân chạm sàn. D05 game-first UI và D06 immersive interaction UX theo [spec](art/GAME_FIRST_UX.md), chỉ trong Lab. |
| E1 | D | Visual Design Lab độc lập: Character Studio, Modern Street, Apartment, Workplace, Store & Café, Lighting & Camera. Link chơi được, ảnh/video thật và số đo ban đầu; có game-first HUD, hội thoại và tương tác học tại chỗ, duyệt cả art và UI/UX tại Gate 1. |
| E2 | Gate 1 | Pilot opt-in trên một khu có NPC, đồ vật, hội thoại, quest, học liệu, cửa, save/reload; so sánh art cũ/mới, giữ ID và dữ liệu; yêu cầu Gate 2. |
| E3 | Gate 2 **và** Gate 3 | Migrate từng khu, có fallback, cache/asset registry và test quest/save/navigation. Không đồng nghĩa deploy. |
| F | E3 được nghiệm thu | Tạo nhân vật, ngoại hình, trang phục, quốc gia, nghề và xuất phát điểm. |
| G | F | Giờ/ngày/tuần, lịch làm, thu–chi, nhà, quan hệ, sự kiện và save versioned. |
| H | G | Công việc, đồng nghiệp, hội thoại chuyên ngành, thăng tiến và câu chuyện đa nhánh. |
| I | G/H | NPC theo lịch, giờ cửa hàng, sự kiện theo ngữ cảnh, quan hệ và hoạt động cuối tuần. |
| J | H/I | Một vòng đời chơi được tại Trung Quốc từ đến sân bay đến sinh hoạt, làm việc và nhận lương. |
| K | J | Mở rộng quốc gia với nội dung, bối cảnh và văn hóa riêng, không chỉ thay texture. |
| L | Các phần liên quan | Tối ưu trình duyệt và thiết bị thật, production checklist và quyền phát hành riêng. |

### Phase D — các batch

D00–D04 giữ nguyên phạm vi art/character/environment/animation. D05 — Game-first UI Redesign; D06 — Immersive Interaction UX. Xem [tiêu chí chi tiết](art/GAME_FIRST_UX.md). Cả hai phải có demo tương tác trong E1 trước Gate 1; không thay đổi game mặc định.

F–L là định hướng dài hạn. Chỉ thiết kế, không xây runtime trước các phase và gate đồ họa. Phase D tiếp tục trong lúc RC kỹ thuật B đang chạy. Thiết bị thật vẫn là điều kiện phát hành, không chặn thiết kế hoặc preview độc lập.
