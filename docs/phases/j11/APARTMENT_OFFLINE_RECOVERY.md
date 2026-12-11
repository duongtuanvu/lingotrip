# J11-B06 · Khôi phục căn hộ khi mất mạng

Bài kiểm thử dùng đúng hành trình từ hồ sơ logistics mới của [J11-B05](FRESH_FIRST_APARTMENT_MEAL.md). Người chơi làm bảy ca, nhận 42 CNY, mua nguyên liệu mất 5 CNY, thuê căn hộ mất 35 CNY, rồi nấu, ăn và dọn bếp. Không dựng trước ví hoặc tiến độ. Batch này chỉ thêm kiểm thử và tài liệu; không thay mã gameplay hay Service Worker.

## Bằng chứng

- Sau ngày 9 lúc 08:05, ngắt mạng trong trình duyệt rồi tải lại hai lần. Cả hai lượt dùng Service Worker, báo offline và mở đúng căn hộ.
- So sánh dữ liệu lưu trước/sau theo từng byte: ví và giao dịch gồm 2 CNY còn lại, tiến độ nghề, giờ, vị trí, hồ sơ, hai ví Du lịch Bắc Kinh/London. Bật lại mạng và tải lại một lần nữa: vẫn ở căn hộ, dữ liệu giữ nguyên.
- Chromium desktop và 375 px giả lập: 2/2 bài tích hợp vượt qua. Không tuyên bố WebKit offline, thiết bị thật/VoiceOver/FPS hoặc phát hành. [J11-B05](FRESH_FIRST_APARTMENT_MEAL.md) vẫn là bằng chứng WebKit Linux trực tuyến.

![Căn hộ đã mở lại trong Chromium 375 px khi đang ngoại tuyến](apartment-offline-375.webp)
