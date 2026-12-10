# H06: Ca lễ tân — hướng dẫn khách trả phòng

Tại khu Life của khách sạn Bắc Kinh, nhân vật nghề dịch vụ nói chuyện với Vương Lệ. Sau khi đã hoàn thành và nhận công buổi hướng dẫn G08, người chơi có thể chọn **Làm ca trả phòng**. Đây là ca làm ở vai nhân viên, không phải trả phòng đang thuê của người chơi.

1. Nghe khách nói **我马上要走了。** (Tôi sắp đi rồi). Hỏi lại khách muốn trả phòng hay chỉ ra ngoài một lát, không tự làm thủ tục khi chưa xác nhận.
2. Sau khi khách xác nhận trả phòng, nhờ khách đưa lại thẻ bằng câu lịch sự **麻烦您把房卡交给我。** Có giải thích khi chọn sai; có thể luyện lại lựa chọn hoặc để sau.

Trò chơi dùng nội dung viết sẵn, có chữ Hán, pinyin, nghĩa tiếng Việt và tùy chọn nghe giọng đọc cục bộ khi thiết bị hỗ trợ. Tiến độ lưu cục bộ theo ngày thực hành đã kiểm chứng; ca làm không nhận thêm tiền, không đổi đặt phòng, đồng hồ, Travel hoặc D1. Không ghi đè dữ liệu không hợp lệ. Không phụ thuộc thiết bị thật để tiếp tục kiểm thử kỹ thuật; chưa nghiệm thu thiết bị thật.

## Bằng chứng kỹ thuật

- Build, TypeScript, xác thực schema nội dung, ESLint và định dạng phạm vi thay đổi đạt. 6 test Node đạt (3 ca H06 và 3 ca xác thực nhật ký công G08 làm điều kiện mở).
- Chrome desktop và 375 px giả lập: 2/2 ca H06 đạt trên bản cuối, dùng thao tác chạm/bấm trực tiếp Vương Lệ trên bản đồ. Cả hai ca luyện G08 và nhận công thật trong game trước khi mở H06, chọn sai rồi sửa ở cả hai lượt, chọn để sau, tải lại giữa hai bước và sau hoàn thành. Xác minh dữ liệu ví Life, đồng hồ và Travel không đổi trong H06.
- Hồi quy liên quan: 6/6 ca G08 desktop/mobile và G13 mobile đạt trong đợt đầu. G13 desktop đạt khi chạy lại trên bản cuối: vẫn đặt phòng, vào phòng, nghỉ và đọc lời nhắn. Đợt ban đầu có timeout ở khi trình duyệt khởi tạo và khi nhân vật còn đang đi tới cửa; khi nhiều trình duyệt chạy đồng thời cũng quan sát GPU Chromium bị dừng. Lượt cuối chạy tuần tự với GPU/WebGL tắt trong Chromium (ứng dụng vốn dùng Phaser Canvas), chờ map nằm trong viewport trước khi đọc trạng thái camera. Không kéo các kết quả này sang WebKit hoặc thiết bị vật lý.
