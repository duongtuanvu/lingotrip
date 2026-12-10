# E3 · Công viên Bắc Hải

Bản so sánh opt-in: `?visual-style=cartoon` hoặc `?beihaiArt=cartoon`.
Bỏ cờ để giữ mặc định; `?beihaiArt=original` ép đồ họa layered cũ;
`?beihai=legacy` vẫn ưu tiên renderer legacy.

- Giữ đặc trưng Bắc Hải với tháp trắng, ngói xanh và cột sơn đỏ.
- Nước hồ, vệt sáng, nền đá sáng và dải cây dùng cùng hệ chiếu với bờ hồ.
  Thuyền có vệt tiếp xúc nước, không vẽ bóng sàn lên hồ.
- Ghế ván, bến thuyền, mái che và hàng cây có hình học, vật liệu và bóng
  tiếp đất riêng. Các chi tiết vẽ bằng Phaser; không thêm gói hoặc request ảnh.
- Không thay đổi vùng đi bộ, hồ không thể băng qua, cầu, bến, hai cổng,
  tọa độ lưu, nội dung học, NPC, Worker hoặc D1.

## Kiểm tra

Build/typecheck/language schema, 2 Node, ESLint và Prettier đạt.
Playwright kiểm renderer Cartoon và mặc định trên desktop và touch 375 px:
đi qua cầu, chặn lối tắt xuyên hồ, bấm bến để mở bài học, đi và về qua cổng
Cố Cung, rời công viên về Đông Thành, resume offline và hai đường về bản cũ.
16/16 ca đạt theo hai lượt: lượt đầu 13/16, ba ca vượt thời gian
đợi canvas 5 giây; chạy lại riêng các ca cầu với thời gian khởi tạo tối đa
12 giây và không thay đổi điều kiện kiểm tra nghiệp vụ. Chưa chạy Worker/D1
và chưa thử thiết bị thật.
