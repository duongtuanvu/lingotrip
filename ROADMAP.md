# Lộ trình nghiệm thu P0–P8 (lịch sử)

> **SUPERSEDED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](docs/NEXT_ACTION.md) cho trạng thái hiện tại.

> Ưu tiên hiện tại: [Immersive World Design UX00–UX09](docs/ux/MASTER_PLAN.md). RPG tạm dừng tại RPG06-B02 (#68); xem [điểm nối](docs/rpg/NEXT_ACTION.md).


Lộ trình phát triển hiện tại: [RPG00–RPG16](docs/rpg/ROADMAP.md), [checkpoint](docs/rpg/NEXT_ACTION.md). Bảng dưới lưu lại các mốc trước RPG.

Mỗi nhánh mới tách từ `main` mới nhất và mở PR nhắm `main`. Nếu các phần phụ thuộc nhau và chưa thể merge riêng, gom chúng thành một PR vào `main`; không mở PR nhánh feature vào nhánh feature. Không force push, không xóa nhánh hay tự deploy.

|Phase|Nhánh|Đầu ra|
|---|---|---|
|P0|feature/p0-foundation|Engine và hai cảnh hướng dẫn; guest và save local; Worker/D1|
|P1|feature/p1-china-world|10 khu Bắc Kinh; hộ chiếu, hành lý, ví, NPC và world map|
|P0-L0|feature/l0-language-curriculum|Language Pack, schema, version, lifecycle và migration|
|P0-L1|feature/l1-language-data-sources|Nguồn đáng tin, bản quyền và nhập draft|
|P0-L2|feature/l2-language-quality-engine|Validator, kết quả và cổng xuất bản|
|P0-L3|feature/l3-content-standardization|Chuẩn hóa nội dung, không xuất bản nội dung chưa duyệt|
|P2|feature/p2-vocabulary|Từ gắn vật thể, phiên âm, dịch, nghe, ghi sổ|
|P3|feature/p3-conversation|Hội thoại phân nhánh cơ bản không cần AI|
|P4|feature/p4-travel-quests|Nhiệm vụ và tuyến di chuyển|
|P5|feature/p5-learning-engine|Ôn ngắt quãng và hồ sơ học|
|P6|feature/p6-living-world|Đồ họa, lịch NPC và benchmark|
|P7|feature/p7-tourism-culture|Du lịch, văn hóa có nguồn và panorama hợp quyền|
|P8|feature/p8-multi-language|Gói quốc gia/ngôn ngữ độc lập|
|P9|feature/p9-ai-voice|Voice tùy chọn và BYOK mặc định OFF|
|P10|feature/p10-gamification-social|Thành tích và xã hội an toàn|
|P11|feature/p11-production|Rà soát, backup, rollout khi được phép|

Ưu tiên L0–L3 trên bản P2 có đồ họa đã duyệt; tạm dừng tăng số lượng học liệu P2 cho đến khi qua L3. Xem [Language Quality](docs/language/ROADMAP.md).
