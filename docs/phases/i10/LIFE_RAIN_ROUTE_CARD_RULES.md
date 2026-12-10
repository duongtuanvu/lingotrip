# I10-B01 · Quy tắc sự kiện thẻ chỉ đường

Tình huống tùy chọn: sau khi Lý Văn đã đi đến nhà chờ thật trong lúc mưa, game có thể đặt một tấm thẻ chỉ đường gần nhà chờ Đông Thành. Người chơi xem câu tiếng Trung, chọn đúng người nhận rồi trả thẻ cho chính Lý Văn. Có thể bỏ qua hoặc từ chối; trả lời sai không phạt và không chuyển sang bước bàn giao.

Tái sử dụng engine sự kiện RPG: bước kiểm tra, lịch, hành động tạo/thu thẻ, chờ đúng tương tác và đáp án, hoàn tất và dọn. Điều kiện và khoảng nghỉ 360 phút dùng đồng hồ Life, không dùng giờ thiết bị. Đầu vào từ cảnh phải xác nhận đúng NPC và vị trí khi có mưa; việc đọc thẻ hoặc trả thẻ cần đứng gần đúng mục tiêu. Lịch sử phiên có thể được engine khôi phục, nhưng không tự mở lại khi hết mưa, phiên khác hoặc dữ liệu lỗi. Không phát sinh tiền thưởng, vé, vật phẩm ví, thay đổi điểm nghề hay Travel.

B01 chỉ hoàn thành nội dung, luật và kiểm thử vòng đời ở core. B02 mới nối vật thể, panel học, lưu phiên và hành động thật trên canvas; chưa báo sự kiện có thể chơi trong browser.

Kiểm thử cục bộ: 14 Node, gồm bốn ca kiểm tra luật thẻ và hồi quy thời tiết/đường đi. Typecheck, ESLint, Prettier và validate nội dung đều đạt; chưa có cảnh mới để chạy Playwright.
