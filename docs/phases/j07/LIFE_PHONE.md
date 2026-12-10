# J07-B01 · Hộp thư và lịch trên điện thoại Life

Ở bản thử Life Bắc Kinh, bật `life-clock=preview&life-phone=preview` và chọn **Điện thoại**. Điện thoại là giao diện trong game, không yêu cầu số điện thoại hay quyền truy cập thiết bị.

## Hộp thư dùng lại lời nhắn G12

Vương Lệ gửi lời nhắc ôn câu báo với lễ tân khi phòng tắm không có nước nóng. Tin chỉ xuất hiện từ ngày trong game tiếp theo sau buổi thực hành thật, có bằng chứng đã nhận công. Tin đã đọc vẫn mở lại được nếu hồ sơ nguồn còn hợp lệ. Nút **Đánh dấu đã đọc** dùng lại bản ghi và khóa của Bảng hỗ trợ khách sạn; đọc ở một nơi không tạo tin chưa đọc ở nơi khác. Chỉ mở hộp thư không ghi dữ liệu và không cấp thưởng.

## Lịch

Hiển thị ca làm hoặc ca học theo vai trò và đồng hồ của chính hồ sơ, không dùng thời gian thật. Với tuyến logistics, bữa tối chỉ hiện khi có lịch hẹn Tôn Mỹ đã xác nhận, kèm trạng thái sắp đến giờ, đến giờ hoặc quá giờ. Điện thoại không thay đổi lời mời: người chơi vẫn trao đổi trực tiếp với Tôn Mỹ. Không tạo đồng hồ, sổ hẹn hoặc thông báo riêng. Đóng bằng nút hoặc Escape, trở về nút Điện thoại.

B01 chưa có trả lời tin nhắn, ghi chú học tập hoặc nhắc việc mới; tiếp tục J07-B02. Không gọi API bên ngoài, không đọc danh bạ/thông báo thiết bị và không deploy production.

## Kiểm thử

25 Node, TypeScript, build, ESLint và Prettier đạt. Sáu ca Chromium desktop/375 px đạt theo toàn bộ phạm vi: năm ca trong lượt tích hợp, một ca desktop chạy lại sau khi phép thử chờ đúng lần ghi tiền công bất đồng bộ. Người chơi tập với Vương Lệ thật, qua ngày mới, đánh dấu đã đọc, tải lại qua service worker khi offline và xem lại tin. Lịch hẹn chuyển qua ba trạng thái 18:15 → 18:30 → 19:15 mà không sửa lời mời, ví hay dữ liệu Travel.

Ba ca WPE WebKit Linux 375 px đạt. Giả lập offline của WPE trả lỗi nội bộ cả với bài đồng hồ cũ, nên bài offline chạy trên máy chủ loopback riêng: tắt đúng máy chủ đó, xác nhận kết nối bị từ chối, tải lại được từ service worker và vẫn mở được tin đã đọc. Đây không phải thử trên iPhone thật.

[Ảnh hộp thư ở 375 px](life-phone-inbox-mobile.webp).
