# E3 · Sân hướng dẫn

Bản so sánh opt-in: thêm `?visual-style=cartoon` hoặc
`?courtyardArt=cartoon`. `?courtyardArt=original` giữ đồ họa layered cũ
khi bật cờ chung, còn `?tutorial=legacy` ưu tiên renderer legacy.

- Nền vôi sáng, viền xanh bạc hà, sân và hồ giữ ranh giới cũ.
- Mặt tiền có kính sáng, khung gỗ, bệ cửa và chi tiết tay nắm.
  Dùng thành phần thân/mái riêng trong Phaser để không cắt mái; dùng
  cùng gốc, chiều cao hiển thị và thứ tự lớp cũ.
- Biển, ghế, kệ và bảng màu giữ chức năng cùng màu nhận diện của bài học.
  Không đổi kích thước va chạm, tọa độ, đường đi, bài học, NPC hoặc save.
  Không thêm hình nền phẳng, dependency hay request ảnh mới.

## Kiểm tra

Build/typecheck/language schema, 2 Node, ESLint và Prettier đạt.
Kiểm tra Playwright desktop và touch 375 px: bấm cửa thật, vào ga bằng hai
renderer, quay lại đúng chỗ, bài kệ màu, lần mở lại offline và hai cách
quay về bản cũ. Khách mới vẫn bắt đầu ở sân bay như trước. Không kiểm tra
thiết bị thật, Worker/D1 hoặc deploy production. 14/14 ca đạt qua hai lượt:
10 ca cửa/sân bay đạt ở lượt đầu; bốn ca mở bài màu + offline đạt khi chạy lại
với vị trí kiểm tra trên lối trống thay vì vùng chạm của cột đèn.
