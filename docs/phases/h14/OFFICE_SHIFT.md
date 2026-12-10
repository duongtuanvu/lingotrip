# H14-B02 · Dời lịch họp ở văn phòng Đông Thành

Nhân viên văn phòng ở Bắc Kinh có thể nhận nhiệm vụ từ Lý Mai. Người chơi xem bảng lịch trong phòng, kiểm tra chỗ trống, chọn phòng 302 lúc 16:00 rồi báo lại bằng tiếng Trung. Phòng 201 đã kín lúc 16:00, còn phòng 302 không trống lúc 15:00. Lựa chọn sai hoặc làm sai thứ tự không tăng tiến độ.

Điểm tương tác đến từ hai vật thể của map H14-B01, không phải nút nhiệm vụ mở từ xa. Tiến độ lưu theo phiên Life bằng Web Locks; bảng lịch là dữ liệu mô phỏng, không ghi lịch thật, không gửi tin, không chạm tài khoản hoặc ví. London và Travel không có vai trò này.

## Kiểm thử

- Baseline #313, kiểm tra TypeScript, build Vite, lược đồ nội dung, gói offline.
- 7 kiểm thử logic và lưu; 2/2 Playwright Chromium desktop và 375 px/DPR3: chọn vai trò trong Studio, tiếp xúc hai điểm trên map, thử chọn sai, trở lại sau tải lại và xác nhận với Lý Mai. Không kiểm thử điện thoại vật lý hoặc deploy production.
