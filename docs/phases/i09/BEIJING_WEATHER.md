# I09-B01 · Thời tiết Bắc Kinh theo đồng hồ Life

Mô hình chạy riêng cho bản thử Life Bắc Kinh ở Đông Thành, hutong, chợ, Bắc Hải và Cố Cung. Nắng/trời quang, mây và mưa dùng trọng số theo bốn mùa mô phỏng, mỗi mùa dài 84 ngày game. Mỗi khoảng 6 giờ dùng cùng một trạng thái giữa các bản đồ ngoài trời và khi tải lại. Đây là tình huống trong game, không phải dữ liệu hoặc dự báo thật.

Dùng `LifeClock` và PRNG chung. Không truy cập mạng, không tạo hồ sơ lưu mới, không đổi đồng hồ, không tác động nội thất hoặc Travel. Từ chối dữ liệu đồng hồ lỗi hoặc phiên bản chưa hỗ trợ.

Ngày 9 trong game: 11:45 trời quang, 12:00 bắt đầu mưa, 18:00 trời nhiều mây. Dùng mốc này để kiểm tra bằng nút chờ thật trong B02. B01 chỉ đưa quy tắc vào core và kiểm thử; chưa có HUD, ánh sáng/mưa, âm thanh hoặc phản ứng NPC.

Kiểm thử cục bộ: 4 test thời tiết và 12 test chính sách/tiến trình đồng hồ đều đạt; typecheck, ESLint và Prettier đạt. B01 không có thay đổi UI để kiểm thử trình duyệt.
