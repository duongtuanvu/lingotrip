# Phase F06 · Đi bộ tám hướng

Hai lựa chọn được duyệt: nữ tóc búi/công sở và nam tóc vuốt/thường ngày. Phaser dùng năm hàng ảnh gốc và lật các góc tương ứng để hiển thị tám hướng. Mỗi hàng có một ảnh đứng và sáu ảnh đi. Sáu lựa chọn còn lại, NPC và người chơi du lịch giữ atlas trước đó. Không sửa định dạng lưu; bộ nhớ đệm nhận đường dẫn ảnh HD mới.

Hai tệp được nén WebP để dùng trong game. Khi đóng gói giảm dung lượng, mặt nạ alpha và chân ảnh không đổi. Điểm gốc là giữa khung ở y=232/256; căn chung điểm này không có nghĩa đã đo hoặc loại trừ trượt chân. Nếu tải atlas lỗi, giữ luồng trở về avatar gốc; màn hình tạo nhân vật vẫn cho dùng chân dung.

Bản được duyệt đã quay ngay trong map khách sạn Bắc Kinh, dùng cùng camera cho so sánh cũ/mới. Không phải ảnh concept. Thiết bị thật và hiệu năng duy trì chưa xác minh. Không coi merge là duyệt phát hành production.

## Kiểm thử ứng viên tích hợp

- Build, TypeScript và kiểm tra nội dung: đạt; bundle kiểm tra `index-CPds4Rgf.js`.
- 25 bài kiểm thử Node Life đạt; cả ba bộ pin (chân dung, atlas thường, atlas HD) khớp đĩa và đúng một lần trong precache. Hai atlas HD thêm 619.294 byte vào gói ngoại tuyến.
- 18 ca Chromium theo phạm vi trên desktop/375 px: đều đạt sau khi chạy lại riêng bốn ca HD trên cùng bản build (lượt đầu hai ca desktop bị gián đoạn khi Chromium mất trang). Không nới điều kiện kiểm tra và không test lại toàn main.
