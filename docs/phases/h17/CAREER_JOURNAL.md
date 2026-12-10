# H17 · Nhật ký nghề Life

Chỉ đọc một hoạt động phù hợp với vai trò Life đang chơi tại Bắc Kinh. Nhật ký tổng hợp tiến độ đã xảy ra, không tạo số thành tích mới hay biến xem màn hình thành hoàn thành công việc. Mở nhật ký để biết đã làm tới đâu và bước tiếp theo khi có dữ liệu. Tiến độ hoàn thành vẫn hiện ngoài ca. London và vai trò chưa được hỗ trợ không có mục rỗng.

Nguồn hiện tại: H08 logistics, H10 nhà hàng, H11 bán lẻ, H12 khách sạn và H13 sinh viên. Các bản lưu thiếu căn cứ hoặc không đọc được không bị ghi đè. Đây là bảng đọc theo hoạt động, không phải lịch sử vô hạn của mọi nghề.

## Kiểm thử

- Baseline `5b0189a` (#308); build, TypeScript, lược đồ nội dung, gói offline, lint/format; 18/18 Node nhóm nghề và nhật ký.
- 2/2 Playwright Chromium (desktop và 375 px giả lập): mở nhật ký trong Life, xác minh đúng ca đã lưu ngoài giờ, mô phỏng bản lưu hỏng và xác nhận không ghi đè dữ liệu. Không đổi Travel, không thử điện thoại thật, không deploy.
