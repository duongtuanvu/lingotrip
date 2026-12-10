# J09-B02 · Gia hạn thuê căn hộ

Bản thử Life Bắc Kinh: bật `life-clock=preview&life-apartment-renewal=preview`, đi qua cửa căn hộ thật và đến bàn hợp đồng. Trong 72 giờ cuối của hợp đồng G16 đang hiệu lực, người chơi có thể xem giá gia hạn 35 CNY mô phỏng cho 14 đêm và chủ động xác nhận hoặc hủy. Không tự thu tiền, không trừ phí khi chỉ mở báo giá, không bổ sung thuê bao hoặc tiền thật.

Ví chỉ lưu một khoản vào sổ gốc. Hợp đồng cũ vẫn có hiệu lực đến 12:00 ngày hết hạn. Kỳ mới bắt đầu ngay mốc đó; tải lại không thể tạo khoản thu thứ hai. Trước ngày cần gia hạn hoặc khi không đủ số dư, kỳ cũ không thay đổi. Khi giờ, vị trí bàn hợp đồng hoặc ví đổi trong lúc chờ, xác nhận cũ không có hiệu lực.

## Kiểm thử

31 Node về gia hạn, căn hộ, tiết kiệm và ví; build, TypeScript, ESLint và Prettier. 6 Chromium desktop/375 px DPR 3 và 3 WPE WebKit Linux 375 px: vào cửa thật, mở và hủy không ghi tiền, trả đúng 35 CNY một lần, giữ kỳ hiện tại tới 12:00 và chuyển kỳ mới đúng giờ. Kiểm tra thiếu tiền và chưa đến hạn; không thử điện thoại thật.

[Ảnh kỳ hiện tại và kỳ đã gia hạn trên mobile](apartment-renewal-mobile.webp).
