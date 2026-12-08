# P4: Nhiệm vụ học tập theo hành trình

Ba tuyến nhiệm vụ sử dụng đủ 10 cuộc hội thoại P3. Mỗi tuyến có mục tiêu theo thứ tự, hướng dẫn qua cổng thật trên bản đồ và một huy hiệu:

| Tuyến | Mục tiêu | Huy hiệu |
| --- | --- | --- |
| Ngày đầu ở Bắc Kinh | Nhận hành lý → mua vé tàu → hỏi đường → nhận phòng | Lữ khách tự tin |
| Một buổi đi ăn và mua sắm | Gọi món → mua hai quả táo → hỏi cách đổi/trả hàng | Bạn của khu phố |
| Dạo hồ và thăm phố cổ | Hỏi đi thuyền → chuẩn bị tham quan → xin phép chụp ảnh | Nhà khám phá lịch sự |

Mở **Nhiệm vụ** ở thanh công cụ. Người chơi có thể đổi tuyến và giữ tiến độ tuyến trước. Nút chỉ đường dẫn tới cổng kế tiếp hoặc NPC qua hệ thống đi bộ hiện có, không dịch chuyển tức thì. Mục tiêu chỉ được tính khi người chơi chọn được một kết thúc đúng cho NPC và hội thoại của bước đang làm. Chọn nhầm, nói chuyện lại hoặc ghé trước sang một điểm khác không tính thêm. Huy hiệu hiển thị một lần theo trạng thái hoàn thành, không đổi số dư CNY.

Tiến độ P4 được lưu riêng trên trình duyệt, không sửa hồ sơ cũ, schema API, Worker hay D1. Với trình duyệt chặn lưu trữ, có thể chơi trong phiên hiện tại và giao diện thông báo rằng sẽ không giữ được tiến độ khi tải lại. Hội thoại sân bay vẫn tuân theo điều kiện tải bài đã phát hành qua API của P3; không mở khóa nội dung chưa tải chỉ vì tuyến có mục tiêu sân bay.

## Kiểm thử

- Kiểm đủ 10 NPC, quy tắc tính tiến độ, trạng thái lưu, không cấp thêm huy hiệu và hướng đi bằng cổng thật trong unit test.
- Playwright điều khiển nhân vật qua các cảnh trên cả ba tuyến, xử lý lựa chọn sai, mở lại sau tải trang, nhận huy hiệu và kiểm tra khi trình duyệt chặn lưu trữ.
- Không tính là đã thử Safari hay điện thoại thật.
