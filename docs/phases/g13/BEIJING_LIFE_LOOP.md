# G13 · Vòng chơi Life ở khách sạn Bắc Kinh

Bài Playwright `g13-life-pilot.spec.ts` bắt đầu ở sảnh với nhân vật mẫu, vị trí gần quầy và không cấy giao dịch, số dư, đồng hồ, ca làm, phòng hoặc lời nhắn. Các biến đổi sau đây đều do thao tác trên giao diện và bản đồ:

1. Mở ví ở 0 CNY và chờ tới 14:00 ngày 3 trong game.
2. Đến Vương Lệ, hoàn thành cuộc hội thoại nhận phòng và nhận 8 CNY mô phỏng.
3. Qua quầy đặt một đêm 5 CNY, đi qua cửa phòng thật và nghỉ ở giường đến 08:00 ngày 4.
4. Tải lại khi còn trong phòng, ra sảnh qua cửa, chạm Bảng hỗ trợ và đọc lời nhắn tiếng Trung.
5. Xác nhận và tải lại. Lời nhắn không xuất hiện lần nữa. Sổ ví vẫn có đúng hai khoản +8 và −5 CNY; bản ghi Travel không đổi.

## Phạm vi

Đã nối được một vòng nhập vai, thời gian, chi tiêu, chỗ nghỉ, ký ức NPC và tình huống học qua hai ngày. Đây chưa phải thuê nhà dài hạn, mô phỏng quan hệ hai chiều hoặc hệ thống nghề nghiệp. Phase G còn dấu mốc nhà ở trước khi mở H; không dùng thử nghiệm ở khách sạn để tuyên bố chúng đã xong.

Chromium desktop và 375 px giả lập: 2/2 đạt; WebKit Linux 375 px: 1/1 đạt. Chỉ thêm test và tài liệu; bản build dùng chính ứng viên G12 đã merge, không có thay đổi runtime trong batch này. Không kiểm thiết bị thật hoặc production.
