# Lối vào mặc định của LingoTrip Life

- Link gốc mở **Studio nhân vật** cho người mới, hoặc tiếp tục hồ sơ Life đã có trên trình duyệt. Nếu đã chơi ở cả hai nơi, lần mở tiếp theo ưu tiên nơi chơi Life gần nhất; người chơi vẫn có thể chọn nơi đến khác.
- Bản tiêu chuẩn bật đồng hồ Life ở Bắc Kinh và các chặng cốt truyện đã hỗ trợ ở nghề logistics/văn phòng. Không bật riêng các thử nghiệm khác, không mở rộng phạm vi nội dung London.
- Người chơi vẫn vào [chế độ Du lịch](https://lingotrip.linhsumi.io.vn/?mode=travel) bằng nút **Chơi chế độ Du lịch**. Các link preview cũ tiếp tục hoạt động; đổi chế độ không xóa hoặc chuyển đổi dữ liệu học tập và hồ sơ.
- Thay đổi không đụng Worker, D1 hay cấu hình triển khai.

## Xác minh cục bộ

- 4 kiểm thử Node cho lối vào, hồ sơ Life cũ và khả năng mở lại chế độ Du lịch.
- Chromium desktop và 375 px: link gốc → tạo hồ sơ → chơi → mở lại link gốc để tiếp tục → chuyển sang Du lịch → xác nhận hồ sơ giữ nguyên. Tải lại ngoại tuyến qua Service Worker vẫn mở được cảnh Life đã cache.
- WebKit Linux 375 px: cùng luồng trực tuyến; đây là giả lập, không phải xác minh trên iPhone thật.

![Cảnh Life đang chạy trên Chromium giả lập 375 px](default-life-375.webp)
