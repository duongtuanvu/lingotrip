# J09-B01 · Tiết kiệm theo tuần trong Ví Life

Bật `life-clock=preview&life-savings=preview` trong Life Bắc Kinh, rồi mở **Ví Life**. Khi đủ số dư, người chơi được chọn để dành đúng 5 CNY mô phỏng vào mỗi tuần trong game, hoặc bỏ qua không bị phạt. Chỉ xác nhận mới ghi giao dịch. Có thể trả nguyên một khoản 5 CNY từ tuần đã để dành về ví; mỗi khoản chỉ được trả một lần. Trả xong không mở lại giới hạn tuần cũ.

Số dư có thể chi và tiền đã để dành dùng cùng sổ Ví Life, không có ví mới, phí hoặc lãi. Tổng hai số không đổi; chuyển nội bộ có nhãn riêng, không tính thêm vào **Tổng thu/Tổng chi**. Sổ cũ giữ nguyên lương, tiền thuê và dữ liệu chuyến đi. Không gọi API tài chính, không có tiền thật.

Khi tuần, sổ giao dịch hoặc cảnh đã thay đổi, xác nhận cũ không được áp dụng. Hiện còn giới hạn 4.096 bút toán của Ví Life; khi sổ đã đầy, có thể tạm thời chưa trả được khoản để dành về ví. Khoản đã để dành vẫn nằm trong sổ và không bị xóa. Nghiệm thu dài hạn cần xử lý chỗ cho giao dịch hoàn trả. B01 chưa bao gồm lương/chi phí định kỳ của các batch sau.

## Kiểm thử

23 Node theo phạm vi tiết kiệm, ví, căn hộ và các luồng cũ; build, TypeScript, ESLint và Prettier. 6 Chromium desktop/375 px DPR 3 và 3 WPE WebKit Linux 375 px: không ghi trước khi xác nhận, 10→5→10 CNY có thể chi, không đổi tổng thu 12 CNY/chi 2 CNY, không lặp khi tải lại, mở đúng giới hạn khi đồng hồ game sang tuần 2. Số dư 4 CNY không để dành được. Không có kiểm thử điện thoại thật hay triển khai production.

[Ảnh Ví Life sau khi để dành trên mobile](weekly-savings-mobile.webp).

Cập nhật J09-B03: các giao dịch mới phải [giữ chỗ hoàn khoản đã để dành](WALLET_RETURN_RESERVE.md). Bản lưu cũ đã vượt giới hạn dự phòng vẫn được giữ nguyên; không cắt lịch sử.
