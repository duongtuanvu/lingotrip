# J05-B02C2 · Dùng bữa cùng Tôn Mỹ và gặp lại ở chợ

Bản thử Life Bắc Kinh dùng `life-clock=preview&life-restaurant-companion=preview`. Vào đúng giờ hẹn, chọn ghế bàn 1 để Tôn Mỹ ngồi đối diện. Tư thế ngồi dùng ảnh riêng của cùng nhân vật, đóng gói với trò chơi; không cần gọi dịch vụ tạo ảnh khi chơi.

Khi món đã được mang ra, người chơi có thể trò chuyện với Tôn Mỹ về món yêu thích. Sau khi ăn và thanh toán, nút **Ghi nhớ bữa ăn cùng Tôn Mỹ** mới xuất hiện nếu cuộc trò chuyện được ghi nhận đúng lượt. Việc này không tính thêm tiền, không chia hóa đơn và không tự cộng điểm quan hệ. Tôn Mỹ nhắc lại bữa ăn khi người chơi trở về gặp cô tại chợ, kể cả sau khi tải lại trang.

Không thay đổi tuyến mặc định. Chưa kiểm thử trên điện thoại thật hoặc phát hành production.

## Bằng chứng

Build/TypeScript, ESLint, Prettier và 32 Node theo phạm vi. Hai lượt Chromium desktop/375 px (3×) và một lượt WPE WebKit Linux 375 px chạy từ bàn ăn đến lời cảm ơn ở chợ bằng cửa thật, không đổi tọa độ bằng dữ liệu test. Sáu lượt Chromium hồi quy bữa solo, gặp Tôn Mỹ và chơi khi tắt bản thử cũng đạt. Chỉ có đúng một khoản 18 CNY mô phỏng cho món sủi cảo; đồng hồ, I08 và lời mời vẫn giữ nguyên.

[Ảnh gameplay 375 px: Tôn Mỹ ngồi đối diện và xác nhận ký ức](shared-dinner-memory-mobile.webp).
