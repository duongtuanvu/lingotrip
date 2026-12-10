# E3 · Sân Cố Cung

Bản so sánh opt-in: thêm `?visual-style=cartoon` hoặc
`?palaceArt=cartoon`. `?palaceArt=original` quay về bản đồ họa layered
cũ dù bật cờ Cartoon chung. `?palace=legacy` tiếp tục dùng renderer cũ.

- Giữ hình dáng kiến trúc di sản: cổng gỗ son, hai dãy điện mái ngói vàng,
  bệ đá và trục sân. Đổi tông vật liệu sáng hơn, thêm nét mạch ngói trên mái,
  điểm men ngọc ở cổng và chi tiết đèn, làm tương phản tủ kính với bệ trưng bày.
- Vạch và mạch lát nằm trên đúng mặt phẳng chiếu của sân; bệ cổng, bóng và
  vật dụng bám các điểm gốc của bản đồ hiện tại. Không có nền ảnh phẳng mới.
- Bộ tạo hình Phaser không yêu cầu ảnh mới, mạng hoặc thay config hạ tầng.
  Không đổi vùng va chạm, điểm chuyển map, tọa độ lưu, NPC hoặc bài học.

## Kiểm tra

Build/typecheck/language schema, 2 Node, ESLint và Prettier đạt.
Playwright Chromium: 20/20 ca, 10 desktop và 10 touch giả lập 375 px, kiểm hai kiểu đồ họa, lối đi hai trục, chạm Hứa Lan
và tủ kính, chuyển Cố Cung–Bắc Hải theo cổng vật lý, mở lại ngoại tuyến và
hai cách quay về bản cũ. Chưa kiểm tra Worker/D1 hoặc thiết bị thật.
