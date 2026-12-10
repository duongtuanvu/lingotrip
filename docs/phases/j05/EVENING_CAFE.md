# J05-B04 · Đồ uống không cồn buổi tối

Bản thử Life Bắc Kinh dùng `life-cafe=preview&life-cafe-evening=preview&life-clock=preview`. Từ 18:00 đến trước 21:00, quán Hutong bật đèn ấm và Lâm Hiểu có thêm trà nóng 8 CNY hoặc nước chanh 10 CNY mô phỏng. Người chơi có thể chọn **Chưa gọi đồ uống**; việc đó không đặt món, trừ tiền hay chuyển giờ. Menu cà phê/nước ép ban ngày vẫn giữ nguyên.

Lượt gọi đồ uống buổi tối bắt buộc qua quầy thật và dùng đồng hồ Life tại thời điểm ghi. Hết giờ, không được đặt món tối mới. Món đã gọi vẫn có thể nhận, uống và thanh toán, kể cả khi tải lại sau giờ. Đây là phục vụ buổi tối tại café, chưa thêm quán nhậu riêng hoặc rượu bia.

Build/TypeScript, ESLint, Prettier, 24 Node; 6 Chromium desktop/375 DPR3, 1 WPE Linux 375 cho lượt tối, 2 Chromium hồi quy café thường. Luồng trình duyệt gọi trà lúc 20:50, chủ động chờ 15 phút, uống và trả 8 CNY đúng một lần lúc 21:05. Không thay ví Travel hoặc hóa đơn nhà hàng. Chưa thử máy thật và chưa phát hành production.

[Biên lai trà nóng sau 21:00 trên mobile](cafe-evening-receipt.webp).
