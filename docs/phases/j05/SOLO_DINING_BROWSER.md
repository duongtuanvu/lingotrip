# J05-B01B · Dùng bữa solo trong nhà hàng

Trong bản thử Bắc Kinh, bật `life-restaurant-dining=preview`. Bấm/chạm ghế cạnh bàn, gọi nhân viên, chọn món, nhận món, dùng bữa và xin hóa đơn. Món xuất hiện trên bàn; bảng thao tác gọn mở cạnh chỗ ngồi. Thanh toán cần xác nhận và chỉ dùng ví Life. Tải lại rồi ngồi lại tại bàn sẽ thấy biên lai; không trừ lần thứ hai.

Việc neo bảng vào canvas dùng tọa độ CSS, không dùng điểm ảnh vật lý. Tại 375 px, canvas 3× trước khi sửa làm hộp thoại kéo lệch vùng cảnh; kiểm thử mới đo giới hạn hộp thoại, bố cục khung và xác nhận canvas vẫn vẽ sau thanh toán.

## Kết quả

- 6 Chromium desktop/mobile, gồm 375 px mật độ 3×. Gọi sủi cảo, món xuất hiện, trả 18 CNY mô phỏng một lần (ví Life 65 → 47 CNY), biên lai giữ khi tải lại, ví và bản lưu thanh toán v7 của Travel nguyên byte. Không vay từ ví Travel khi thiếu tiền Life. Tắt cờ thì không có chức năng thử.
- 1 WPE WebKit Linux 375 px với vòng bữa ăn và tải lại.
- 6 hồi quy Chromium theo phạm vi giờ mở cửa, lối ra/vào và ca làm việc tại nhà hàng.
- Build/TypeScript, ESLint và Prettier theo phạm vi. Không có bằng chứng trên iPhone thật; không bật mặc định, không phát hành production.

[Ảnh gameplay và hóa đơn trên Chromium 375 px/3×](solo-dining-mobile.webp).
