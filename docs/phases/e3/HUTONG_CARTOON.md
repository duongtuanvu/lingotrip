# E3 · Hẻm Hutong Bắc Kinh

Cartoon là bản so sánh opt-in: thêm `?visual-style=cartoon` hoặc
`?hutongArt=cartoon`. Bỏ cờ để trở về giao diện hiện tại;
`?hutongArt=original` giữ giao diện cũ ngay cả khi dùng cờ Cartoon chung.
`?hutong=legacy` vẫn ưu tiên renderer legacy.

- Nền đá vôi sáng, ngõ và dải cửa tiệm vẫn tách rõ. Mép và gạch dẫn hướng
  cạnh cửa nhà hàng được chiếu cùng mặt sàn, không có khung cảnh phẳng mới.
- Nhà sân trong còn mái ngói và lanh tô đất nung; nhà ở và cửa tiệm phân
  biệt bằng màu gỗ, khung cửa, mặt kính và cao độ chi tiết. Chuông cửa,
  lối vào nhà hàng và chậu cây dùng đúng điểm tiếp xúc sàn hiện có.
- Không đổi kích thước va chạm, tọa độ, NPC, tài nguyên học, cổng, nhiệm vụ,
  dữ liệu lưu, Worker hoặc D1. Hình dùng hình học bị chiếu trong Phaser,
  không phát sinh ảnh hoặc yêu cầu mạng mới.

## Kiểm tra

- Build/typecheck/language schema, 2 Node test, ESLint và Prettier: đạt.
- Playwright Chromium: 12/12 ca, 6 desktop và 6 mobile giả lập 375 px,
  gồm cả bản mặc định lẫn Cartoon. Đã thử chuông cửa vật lý, NPC, di chuyển
  hai trục, vào/rời nhà hàng, tải lại/offline và hai cách quay về bản cũ.
- Đổi riêng phong cách ở chế độ layered không đổi tọa độ; renderer
  legacy giữ hành vi cũ khi tọa độ không có đường đi tương ứng.
- Dùng nội dung dự phòng khi Worker cục bộ chưa bật. Chưa test Worker/D1,
  thiết bị thật hoặc deploy production.
