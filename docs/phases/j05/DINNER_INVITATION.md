# J05-B02A · Lời mời ăn tối từ Tôn Mỹ

Trong bản thử Bắc Kinh, bật `life-clock=preview&life-restaurant-companion=preview`. Sau khi thực sự dự cuộc gặp I08 (có lịch sử công việc hợp lệ và Tôn Mỹ hiện diện tại chợ), người chơi được đọc lời mời, nhận, từ chối hoặc hủy. Lịch hẹn ở nhà hàng lúc 18:30 trong game; chọn tối cùng ngày nếu còn kịp, nếu không là tối hôm sau. Phạm vi đến nhà hàng: 18:30 đến trước 19:15.

Lời mời thuộc đúng cuộc gặp đã xác minh và cần người chơi hiện diện gần Tôn Mỹ. Hai tab không được lưu hai quyết định cho một lượt hẹn. Không trừ ví, không nhảy giờ, không thay lịch I08 và không tạo tiến độ quan hệ chỉ từ việc nhận lời. B02B mới nối nhân vật và ghế trong nhà hàng.

Kiểm thử local: build, TypeScript, ESLint, Prettier; 13 Node; 2 Chromium desktop/375 DPR3 và 1 WPE WebKit Linux 375. Luồng trình duyệt dùng cuộc gặp I08 thật, nhận lời rồi tải lại, giữ nguyên dữ liệu đồng hồ, ví và cuộc gặp. Kiểm thử luật từ chối/hủy và hồ sơ không hợp lệ ở Node. Chưa kiểm tra điện thoại thật hoặc phát hành.
