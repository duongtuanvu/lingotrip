# H12: Ca lễ tân — yêu cầu trả phòng muộn

Đây là ca xử lý yêu cầu của **khách** tại khách sạn Bắc Kinh trong khu Life, không phải đặt phòng, thu phí hay trả phòng của người chơi. Chỉ hồ sơ nghề dịch vụ đã hoàn thành H06 trên bản lưu có buổi thực hành G08 hợp lệ mới mở được yêu cầu mới.

1. Tại **Vương Lệ**, nhận yêu cầu của khách: **请问，我可以下午三点退房吗？** (Xin hỏi, tôi có thể trả phòng lúc 3 giờ chiều không?).
2. Đi đến **Bảng dịch vụ khách sạn** và xác nhận đã đọc: giờ chuẩn **12:00**, muộn nhất **14:00** trong tình huống mô phỏng.
3. Quay lại Vương Lệ, chọn câu trả lời cho khách. Đồng ý **15:00** sẽ được giải thích và cho chọn lại. Câu phù hợp nêu giới hạn **14:00** và hướng dẫn gửi hành lý tại quầy sau khi trả phòng.

Tiến độ lưu cục bộ theo ngày thực hành đã xác minh, dưới một khóa nghề riêng; gồm ba bước nhận yêu cầu, đọc chính sách và hoàn thành. Các lần ghi được tuần tự hóa; trạng thái cũ, lựa chọn sai hoặc bản lưu bất thường không ghi đè tiến độ mới. Không sửa ví Life, đồng hồ, dữ liệu Travel, việc đặt phòng hoặc lời nhắn hỗ trợ trong phòng.

## Kiểm thử

- Baseline riêng sau H11: `623b4fc` (#306). Build, TypeScript, lược đồ nội dung, gói offline và lint/format theo phạm vi đạt; 28/28 Node nhóm lễ tân, bán lẻ và ví.
- 8/8 Playwright Chromium trên desktop và 375 px/DPR3: gồm H12 thực tế đi qua sảnh, đọc đúng bảng, chọn sai rồi sửa, tải lại và xác nhận một lần, cùng hồi quy H06/H07. H12 bắt đầu bằng biên nhận G08 và tiến độ H06 dựng sẵn đã được ứng dụng xác minh. Bản lưu ví Life, đồng hồ, H06 và Travel không đổi.
- Chưa kiểm thử WebKit/máy thật cho H12. Không triển khai production.
