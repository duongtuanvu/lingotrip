# F01 · Hồ sơ nhân vật Life trên thiết bị

Trong game chọn **Hồ sơ lữ khách → Tạo nhân vật cho hành trình mới**. Chọn một
nhân vật Chibi sẵn có, tên hiển thị, Bắc Kinh hoặc London, nghề nghiệp, hoàn cảnh
và mục tiêu. Có thể sửa và tải lại hồ sơ trên thiết bị. Quay lại hồ sơ chuyến
đi cũ không thay avatar, túi đồ, vị trí, tiến độ hoặc bài đã học.

F01 chưa tự chuyển người chơi sang thế giới Life, chưa có ca làm/thu nhập,
chưa thay tóc/trang phục theo từng bộ. Bản ghi Life phiên bản 1 kiểm tra ID
lựa chọn, giữ dữ liệu riêng cho từng điểm đến; phát hiện hồ sơ cũ trên màn hình
khi bản ghi đã đổi, không tự đè bản ghi hỏng hoặc phiên bản chưa hỗ trợ.
Không dùng D1, đồng bộ, AI hay mạng để lưu.

## Kiểm thử

- Bản ghép sau E3 qua 14 ca Chromium desktop và touch giả lập 375 px, gồm lưu offline, hai điểm đến, hai tab cùng ghi, chống ghi đè phiên bản chưa hỗ trợ và hành vi khi thiếu Web Locks. Trình duyệt không hỗ trợ Web Locks không ghi hồ sơ thay vì ghi thiếu an toàn.
- Build/TypeScript, scoped ESLint, 4 Node (chuẩn hóa, ID, không ghi đè dữ liệu
  chuyến đi, kiểm tra bản ghi cũ/hỏng/không ghi được).
- Hai luồng Chromium desktop và touch giả lập 375 px: mở creator, chọn hồ sơ,
  lưu/tải lại, đổi nơi sinh sống và xác nhận hồ sơ chuyến đi còn nguyên.
- Chưa kiểm tra điện thoại thật; không tuyên bố đã triển khai production.

F02: thiết kế lựa chọn tóc/trang phục được gắn vào asset trong game, rồi nối
điểm xuất phát của hồ sơ Life vào lượt chơi mới. Chưa mở Phase G chỉ vì F01 có
trang tạo hồ sơ.
