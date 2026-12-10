# G12 · Lời nhắn của Vương Lệ

Tại sảnh khách sạn Bắc Kinh trong Life, bấm hoặc chạm **Bảng hỗ trợ trong phòng** để đọc một tình huống giao tiếp mới. Lời nhắn chỉ mở từ ngày trong game sau buổi thực hành đầu tiên đã nhận công. Không tự bật hộp thoại. Bấm **Đã đọc lời nhắn** để không xem lại sự kiện khi chạm bảng hoặc tải lại.

Tái sử dụng nội dung đã phát hành `service-hot-water`: “我房间的浴室没有热水。” / “Phòng tắm trong phòng tôi không có nước nóng.” Đọc đồng hồ và sổ ví Life hiện có; chỉ ghi một cờ phiên bản riêng của Bắc Kinh khi người chơi xác nhận. Web Locks chống ghi đè giữa hai tab; không ghi bản mới nếu dữ liệu lỗi. Không cộng tiền, điểm, giao dịch hay dữ liệu Travel. London không dùng sự kiện này.

## Xác minh

- Build, TypeScript, kiểm tra manifest nội dung và ESLint phạm vi thay đổi: đạt.
- 12 Node trong các nhóm lời nhắn, ghi nhớ, thực hành và đặt phòng: đạt.
- 4 Chromium trên desktop và giả lập 375 px: chạm đúng vật thể, không hiện sớm hoặc khi chưa nhận công; đọc và tải lại giữ nguyên ví, đồng hồ và Travel.
- 2 WebKit Linux giả lập 375 px: đạt hai tình huống trình duyệt tương ứng.
- Không kiểm thử thiết bị vật lý hoặc production.
