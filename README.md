# LingoTrip · Nhật ký viễn du

LingoTrip là game mô phỏng cuộc sống kết hợp học ngoại ngữ. Trang chủ cho chọn ngôn ngữ rồi mở **Từ vựng** hoặc **Virtual World**. Tiếng Trung và tiếng Anh có hành trình riêng; tiếng Hàn hiện có thẻ từ vựng. Bạn có thể học mà không cần tài khoản. Trong Life, chọn **Chơi chế độ Du lịch** để dùng hành trình Du lịch riêng. Các liên kết cũ như `/?mode=travel` vẫn hoạt động.

## Bắt đầu với Life

- Chọn Bắc Kinh, nghề logistics và mục tiêu tự lập để thử hành trình đi chợ và nấu ăn. Nhận việc từ Tôn Mỹ, lĩnh tiền công rồi mua hai quả cà chua và hai quả trứng. Cân, đóng gói và thanh toán trước khi về căn hộ đã thuê tại Đông Thành.
- Ở chợ, chọn **Nghe tên hàng** để nghe từ tiếng Trung. Trong bếp, bạn có thể nghe hướng dẫn và ôn lại hai nguyên liệu. Giọng đọc phụ thuộc vào giọng tiếng Trung có sẵn trên thiết bị.
- Để chuyển thiết bị, chọn **Menu → Chỉnh nhân vật → Sao lưu và chuyển thiết bị**. Tải tệp JSON, chọn đúng điểm đến trong Studio trên máy mới rồi nhập tệp trước khi tạo nhân vật. Tệp có thể chứa tên và ghi chú cá nhân. Bản sao không bao gồm Du lịch hoặc dữ liệu đang thao tác chưa lưu. Thiết bị nhận phải chưa có tiến độ Life tại điểm đến đó.

[Xem phạm vi mặc định và các tính năng thử nghiệm](docs/LIFE_FEATURES.md). PWA cần tải tài nguyên trước khi chơi offline. Học liệu cần xác minh trực tuyến không tự động dùng bản lưu cũ.

## Phát triển

Node 24: `npm ci && npm run dev`. Kiểm tra game: `npm run build && npm run test:e2e`; Worker/D1 local: `npm run db:local && npm run test:integration`. Không dùng cấu hình test để deploy.

[Master Plan](docs/MASTER_PLAN.md) · [Roadmap](docs/ROADMAP.md) · [Tiến độ](docs/PROGRESS.md) · [Việc tiếp theo](docs/NEXT_ACTION.md) · [Các bước duyệt](docs/APPROVAL_GATES.md).
