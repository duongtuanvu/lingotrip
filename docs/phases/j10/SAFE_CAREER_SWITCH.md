# J10-B04 · Đổi nghề tại phố Đông Thành

Người chơi bản thử Bắc Kinh có thể xem và xác nhận đổi giữa logistics và văn phòng trong **Kế hoạch cuộc sống**, khi đang ở phố Đông Thành. Hủy không ghi gì. Xác nhận chỉ đổi nghề và phiên bản hồ sơ. Cảnh áp lại vai trò mới ngay tại vị trí đã lưu; ví, đồng hồ, tiến độ của cả hai nghề, Travel và London không đổi. Có thể đổi lại và thấy cột mốc đã có của nghề cũ.

Nếu còn ca logistics hiện tại chưa bàn giao hoặc tiền công chưa lĩnh, bảng giải thích lý do và không cho xác nhận. Ca cũ đã hết không bị coi là đang cầm kiện hàng. Kiểm tra lại hồ sơ và điều kiện ở trong khóa ghi; thao tác H04, H14, H20 hoặc ôn tập từ tab có nghề cũ không ghi tiến độ sai vai trò. Không chuyển vai trò tự động hay cấp thêm tiền công. Các nghề khác, London và gameplay mặc định không mở tính năng này.

## Kiểm thử

**82 Node** theo phạm vi; TypeScript, build/gói offline, ESLint và Prettier. **8 Chromium desktop/375 px**, **4 WPE WebKit Linux 375 px**, và **10 Chromium hồi quy** thuộc hai tuyến cốt truyện/ôn tập. Trình duyệt tạo hồ sơ bằng Studio, dùng kết quả H04/H14 chuẩn bị qua bộ ghi hiện hành để kiểm thử đổi nghề, thử hủy, đổi hai chiều, kiểm tra nguyên tọa độ và đối chiếu nguyên dữ liệu sau tải lại. Ca đang cầm kiện hoặc chưa lĩnh công chỉ hiện lý do; không thể xác nhận.

Gợi ý sau khi đổi nghề dùng câu chỉ hướng thay vì nói sai rằng hành trình đã bắt đầu ở nơi làm việc mới. Sau chỉnh lời gợi ý đã chạy lại 8 Node liên quan, build và ca đổi hai chiều trên Chromium 375 px. [Ảnh sau khi đổi nghề](career-switch-mobile.webp). Chưa xác minh điện thoại thật, không deploy, không công bố CI PASS.
