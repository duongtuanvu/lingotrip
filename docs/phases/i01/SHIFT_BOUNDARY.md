# I01-B04 · Cảnh báo trước khi qua mốc ca

Trong bản thử Life Bắc Kinh, tự chạy sẽ dừng **trước** phút đóng ca. Người chơi có thể xử lý tiếp công việc rồi chọn **Chạy qua mốc ca**; chỉ được đi qua mốc đã xác nhận. Khi thao tác **Chờ** sẽ kết thúc ca đang diễn ra hoặc bỏ qua cả ca, UI cho chọn **Không chờ** hoặc **Xác nhận chờ**. Không ghi phút nếu chưa chấp nhận. Nếu phút hiện tại hoặc bản đồ đã đổi, yêu cầu xác nhận lại theo tình huống hiện tại.

Dùng lịch đúng theo vai trò và đồng hồ v1, không tạo lịch thứ hai. Gần giờ mở nhưng không bỏ mất ca vẫn chờ như thường. Không ép ca kéo dài, không thêm hoặc trả lương, không đổi lựa chọn chờ mặc định ngoài bản thử. Mốc sự kiện động sẽ do Phase I10 xác định, không giả lập bằng mốc ca.

Ứng viên từ `55e3ca9`: 22 Node, 8 ca Chromium desktop và 375 px giả lập (B04 và hồi quy ánh sáng). Kiểm chờ qua 12:00 có thể hủy hoặc chấp nhận, tự chạy dừng ở 11:59 đến khi được chọn, và cách chờ cũ giữ nguyên. Build/type/lint/format. Không triển khai production.
