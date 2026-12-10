# D04 · Mở cửa căn hộ trong Visual Lab

Ở phong cách B, chạm hoặc bấm trực tiếp cửa gỗ trong căn hộ. Nhân vật
đi tới ngưỡng trước khi cửa mở. Khung, ngưỡng và chân bản lề đứng yên;
sáu khung Blender xoay cánh cửa và tay nắm trong 735 ms, rồi nhân vật
xuất hiện trên đúng vỉa hè. Chế độ giảm chuyển động chuyển cảnh mà không
chạy các khung mở. Phong cách A/C giữ chuyển cảnh sẵn có; không giả lập
cùng một cánh cửa khác màu trong hai phong cách này.

[Blender và atlas gốc](authoring/door-motion/README.md). Atlas alpha của
Preview Premium: 27.646 byte, gói texture tổng cộng 362.432 byte. Đây là
animation chuyển cảnh, không phải mô phỏng cửa đóng mở tùy ý hoặc thay đổi
va chạm trong game mặc định.

Typecheck, bản dựng và 8 ca Playwright Chromium đã qua: cửa và bàn làm
việc trên desktop và viewport 375px giả lập, gồm kiểm tra khung và giảm
chuyển động. Chưa kiểm tra trên điện thoại thật; không triển khai hoặc
thay đổi trạng thái Gate 1.
