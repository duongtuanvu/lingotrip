# J04-B03 · Sửa vỏ đệm ghế sofa

Trong bản thử Life Bắc Kinh, thêm `life-home-repair=preview`. Bấm hoặc chạm vào ghế sofa thật rồi chọn **Sửa vỏ đệm ghế sofa**. Đệm được căn lại và đường may hiện liền ngay trong khung cảnh; chân đế, va chạm, tọa độ và độ che của ghế không đổi. Khi tắt cờ, giữ nguyên ghế mặc định.

- Chỉ thực hiện tại ghế thật, khi đang thuê căn hộ. Không tốn tiền và không chỉnh đồng hồ.
- Ghi một dấu sửa vào nhật ký có sẵn; không tạo kho lưu thứ hai. Mỗi ghế chỉ sửa một lần kể cả mở hai tab; số dư, nguyên liệu, bữa ăn, chậu cây được giữ.
- Đồng bộ trạng thái ghế bằng dữ liệu đã lưu; tải lại hoặc quay lại căn hộ không làm mất kết quả.
- Chưa bật mặc định hoặc phát hành production.

## Kiểm thử

Build/TypeScript, nội dung, ESLint và Prettier theo phạm vi đạt. 26 Node (sửa ghế, lưu hai tab, bữa ăn, cây, bàn); 6 Chromium desktop/375 px và 1 WPE WebKit Linux 375 px. Chưa kiểm tra iPhone thật.

[Ảnh từ trình duyệt 375 px: trước sửa bên trái, sau sửa bên phải](sofa-before-after-mobile.webp).
