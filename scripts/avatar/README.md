# Nhân vật theo nghề

Chạy từ thư mục gốc với Blender 4.3 và Node 24.

```sh
blender -b -t 4 -P scripts/avatar/model.py
node scripts/avatar/pack.mjs scripts/avatar/studio.glb
```

Tệp GLB trung gian gồm cả nội thất của bản căn hộ. Chỉ đưa `apps/web/public/art/career/avatar.bin` đã nén vào bản phát hành. Model và ảnh chân dung được lưu cùng các tài nguyên ngoại tuyến.

Hồ sơ Life dùng lại look, role, hair và outfit. Mỗi nghề có hai bảng màu theo lựa chọn trang phục. Khi đổi nghề, game gắn lại đồng phục và phụ kiện vào cùng các khớp trong `apps/web/src/avatar/tailor.js`. Chế độ Du lịch dùng áo khoác và ba lô cho hai nhân vật chibi, vẫn cho phép chọn trang phục cổ điển.

Three.js dựng nhân vật trên nền trong suốt. Phaser giữ chiều sâu, tọa độ, bóng chân và vùng tương tác của từng bản đồ. Trình duyệt thiếu WebGL 2 dùng bộ dựng hình CPU. Khi không tải hoặc giải nén được model, game giữ ảnh chuyển động dự phòng.

Để kiểm tra, chạy `npm run build` rồi `npm run test:e2e -- career-model f03-life-portal-appearance j10-life-career-switch life-object-card`.

[Xem nhân vật nữ làm việc tại nhà máy khi đến sân bay Bắc Kinh](../../docs/Life-Airport-V8.png). Ảnh được chụp sau khi tải lại hồ sơ trên Chromium.
