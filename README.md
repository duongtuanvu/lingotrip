# LingoTrip

Game nhập vai du lịch: ngoại ngữ là công cụ để khám phá. P1 mở chặng Bắc Kinh từ sân bay PEK tới 10 khu qua cổng, giữ hai cảnh hướng dẫn hư cấu của P0. Chưa bao gồm bài học tiếng Trung (P2), ghép lượt hội thoại (P3) hoặc thanh toán thật.

Node 24: `npm ci && npm run dev`. Dùng WASD/mũi tên, chạm bản đồ hoặc mở Khám phá. Biểu tượng minimap mở bản đồ hành trình; ví hiển thị hộ chiếu và hành lý trong game. Khách không cần mạng sau khi bản build được tải và cache lần đầu.

`npm run build && npm run test:e2e` kiểm thử game/PWA, `npm run test:integration` kiểm tra Worker/D1 local. Không deploy cấu hình local.

[Lộ trình](ROADMAP.md) · [Tiến độ](PROGRESS.md) · [Game design](docs/GAME_DESIGN_DOCUMENT.md) · [Kiến trúc](docs/SYSTEM_ARCHITECTURE.md)
