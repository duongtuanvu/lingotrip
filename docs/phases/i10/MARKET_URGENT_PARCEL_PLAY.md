# I10-B03B · Chuẩn bị kiện hàng thứ hai ở chợ

Bản thử Life Bắc Kinh dành cho người làm logistics. Sau khi đã nhận công một ca và xác nhận điểm giao của kiện H16, người chơi có thể nhận hoặc bỏ qua một kiện hàng gấp riêng từ Tôn Mỹ. Khi nhận, hộp thứ hai xuất hiện trên bàn đóng gói. Người chơi đi tới bàn thật, đọc nhãn tiếng Trung, chọn lại nếu sai và tự mang kiện đã dán nhãn đúng về giao tại Tôn Mỹ.

Hộp từ bàn chuyển sang tay người chơi sau khi chọn nhãn xanh dương, biến mất khi bàn giao/từ chối/hết giờ và được khôi phục từ phiên hợp lệ khi tải lại. Lớp hình không chắn lối đi. Cảnh cung cấp vị trí thật khi giữ khóa ghi. Công việc chính và cuộc hẹn đang diễn ra có thể tạm dừng đơn gấp. Không ghi lại phiếu H16, không thưởng thêm công, không đổi ví, tiến độ nghề hay Travel.

Đây là lát cắt chơi được ở chợ trong bản thử, không phải triển khai production. I10 gồm ba bối cảnh đã duyệt về mặt kỹ thuật: mưa ở Đông Thành, chuyến tàu mô phỏng, và kiện hàng gấp.

Ảnh gameplay thật: [cầm kiện thứ hai trên desktop](market-urgent-package-desktop.webp) · [panel đọc nhãn trên 375px mô phỏng](market-urgent-reading-mobile.webp).

Kiểm thử cục bộ: build/typecheck, ESLint/Prettier, 10 Node và 8 Chromium đạt. Chromium gồm bốn lượt trải nghiệm/lùi bước của kiện mới cùng bốn hồi quy H22 và hẹn Tôn Mỹ, trên desktop và viewport 375px mô phỏng. Lượt mobile được chạy lại riêng sau khi môi trường ngắt giữa chừng.
