# J11-B02 · Ca lễ tân, một đêm tại khách sạn và tiếp tục ngoại tuyến

Tạo hồ sơ lễ tân mới từ Studio, bắt đầu ở sảnh khách sạn vào thứ Hai. Chờ đến ca thứ Tư 14:00, gặp Vương Lệ, hoàn thành hội thoại thật và tự nhận công 8 CNY mô phỏng. Dùng 5 CNY đặt một đêm ở quầy và vào phòng nghỉ qua cửa thật. Nghỉ tới 08:00 thứ Năm, số dư còn 3 CNY. Không ghi sẵn hồ sơ, giờ, ví, việc đã làm hay đặt phòng từ bên ngoài trò chơi.

Ca kiểm thử Chromium dùng gói production build cục bộ và bộ nhớ ngoại tuyến của ứng dụng: tải lại không có mạng từ phòng đã lưu, kiểm tra đúng hồ sơ, vị trí, biên lai; thao tác tiếp và tải lại vẫn giữ thay đổi. WebKit Linux kiểm tra hành trình trực tuyến; không tương đương iPhone hoặc kiểm thử thiết bị thật. Không có thanh toán thật hoặc deploy.

## Kết quả

- Chromium 2/2 (desktop và 375 px) từ bản build chính xác của main `3530154`: Service Worker thực sự phục vụ tải lại ngoài mạng. Đọc lại lời nhắn đã đọc của Vương Lệ và thực hiện **Chờ 15 phút** ngoài mạng, lưu đúng 08:15 thứ Năm qua lần tải lại thứ hai.
- WPE WebKit Linux 375 px 1/1 trực tuyến: ca thật, một biên lai lương, một biên lai đặt phòng, vị trí phòng nghỉ và tin nhắn đúng. TypeScript, ESLint và Prettier đạt.
- [Ảnh chơi thật 375 px tại phòng sau tải lại ngoại tuyến](thu-hotel-room-mobile.webp). Đây là một tuyến ngắn của J11, chưa chứng minh toàn bộ vòng nhiều tuần.
