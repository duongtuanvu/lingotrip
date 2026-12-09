# Hướng giao diện · LingoTrip

Các hệ thống RPG mới ưu tiên tương tác trong cảnh, phản hồi nhỏ và giữ focus. Xem [chiến lược kiểm thử viewport và trợ năng](rpg/TEST_STRATEGY.md).

- **Bố cục ưu tiên khung chơi (Game-First Viewport)**: thanh đầu gọn để phần lớn màn hình dành cho thế giới 2.5D và thanh điều khiển dưới chân luôn nằm trong tầm nhìn.
- **Hộp thoại linh hoạt**: desktop chia 2 cỡ (`500px` cho cài đặt/hồ sơ/túi đồ, `740px` cho bản đồ, nhiệm vụ, từ vựng và hội thoại); mobile (`<= 640px`) dùng dạng **Bottom Sheet** bám đáy. Đóng bằng `Escape` và trả focus về nút mở.
- **Điều khiển cảm ứng trực tiếp**: bỏ cần điều khiển ảo; người chơi chạm trực tiếp sàn để di chuyển, chạm NPC/đồ vật/cổng hoặc dùng nút **Tương tác** và gợi ý có động từ rõ khi đứng gần.
- **Khả năng tiếp cận**: nút tối thiểu `44px`, không cuộn ngang ở `320px` và `375px`, hỗ trợ chế độ chữ lớn (`largeText`) và giảm chuyển động (`reducedMotion`).

- **Mobile UI01**: dành một hàng riêng dưới canvas cho âm thanh, toàn màn hình và Tương tác. Bảng tương tác ưu tiên Nhân vật, ghi rõ Nói chuyện/Xem/Đi qua và không đổi cách chọn bằng chạm trực tiếp. Giữ đồ họa và cơ chế RPG.
