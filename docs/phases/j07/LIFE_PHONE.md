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

## J07-B02 · Phản hồi và ghi chú ôn tập

Sau khi chủ động đánh dấu đã đọc lời nhắn hợp lệ, người chơi có thể trả lời Vương Lệ bằng câu soạn sẵn tiếng Trung, có pinyin và tiếng Việt. Chỉ có một phản hồi cho cùng buổi thực hành; hai tab không lưu trùng. Đây là tương tác với NPC, không gửi tin qua thiết bị hay mạng.

Mục **Ghi chú** lưu một ghi chú ôn câu về nước nóng trên thiết bị, tối đa 280 ký tự Unicode. Có thể sửa, xóa, giữ nguyên ngày nhắc hoặc đặt lại vào ngày mai theo giờ Life. Lời nhắc chỉ xuất hiện trong điện thoại khi đã đến ngày ôn, không gửi thông báo hệ điều hành. Xóa ghi chú cũng xóa nhắc. Một bản sửa cũ không thể đè lên dữ liệu mới từ tab khác. Đóng điện thoại trong lúc chờ khóa hủy yêu cầu chưa ghi. Không tính tiền, không thưởng và không đổi đồng hồ ngoài thao tác chờ do người chơi thực hiện.

### Kiểm thử B02

34 Node, build/TypeScript, ESLint và Prettier đạt. 10 Chromium desktop/375 px DPR 3 (có hồi quy B01 offline) và 2 WPE WebKit Linux 375 px. Đã kiểm tra phản hồi một lần và mở lại; ghi chú lưu/xóa; lời nhắc chưa hiện trong ngày hiện tại nhưng xuất hiện khi qua ngày game tiếp theo. Luồng giữ nguyên hồ sơ, ví, Travel/London và không phát yêu cầu ghi HTTP. Chưa thử iPhone thật.

[Ảnh nhắc ôn ở 375 px](life-phone-reminder-mobile.webp).
