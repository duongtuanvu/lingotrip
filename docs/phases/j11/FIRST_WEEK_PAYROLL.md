# J11-B03 · Tuần công đầu tiên của nhân viên logistics

Tạo một hồ sơ mới qua Studio. Chơi đủ năm ca thứ Hai–thứ Sáu ở chợ Bắc Kinh, đổi giữa muối và đường trắng cân 500 g đúng theo phiếu. Ngày đầu lựa chọn nhận 6 CNY ngay; các ngày 2 đến 5 làm xong nhưng chưa lĩnh. Không đổi giờ bằng mã hoặc tạo trước phiếu nhận công.

Thứ Sáu chưa có tùy chọn gộp tuần đang mở. Sau khi xác nhận chờ qua giờ đóng ca, đồng hồ đưa tới đúng 08:00 thứ Hai tuần kế tiếp. Khi gặp Tôn Mỹ, xem báo giá 24 CNY của bốn ngày chưa lĩnh; hủy không ghi gì. Xác nhận thực hiện một lần, ví có đủ năm bút toán thực tế với tổng 30 CNY. Tải lại không thể nhận lại các ca này; không tự trả thêm cho thứ Bảy, Chủ nhật hay ngày đầu tuần mới.

Đây là kiểm chứng một kỳ công của bản thử, không phải phát hành hay nghiệm thu toàn bộ Phase J.

**Kiểm thử:** Chromium desktop và 375 px 2/2; WPE WebKit Linux 375 px 1/1. TypeScript, ESLint và Prettier đạt trên file test/helper, dùng gói build cục bộ của main `1619f88` (không đổi runtime). Bắt đầu từ trình duyệt trống; tất cả cửa, ca, cân, bàn giao, chờ và trả công đi qua UI. Đã kiểm tra giá lúc 08:00 ngày 8, hủy trước khi xác nhận, đúng năm mã ghi công và giữ ví sau tải lại. [Bảng xác nhận thật ở 375 px](weekly-payroll-375.webp). Chưa kiểm thiết bị thật; không deploy.
