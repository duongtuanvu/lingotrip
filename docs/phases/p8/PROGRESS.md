# P8: Hành trình độc lập theo ngôn ngữ

Batch đầu thêm **Tiếng Anh · London** trong **Cài đặt → Ngôn ngữ và hành trình**. Có hai bản đồ gốc liên kết qua cổng qua lại: ga tàu điện và quán cà phê góc phố; hai NPC riêng Ellie và Sam; 14 từ/cụm từ, 14 câu ví dụ, hai hội thoại mẫu và hai bài tập nhập câu có cách diễn đạt thay thế.

Worker phát hành riêng lane `en-GB`; locale Tiếng Trung vẫn có đủ 500 từ. Không định nghĩa bài London là bài Bắc Kinh được dịch sang tiếng Anh. Mỗi hành trình lưu vị trí, sổ từ và lịch ôn ở khóa riêng; giữ nguyên khóa cũ của Bắc Kinh. London không hiển thị ví CNY hoặc nhiệm vụ Bắc Kinh. Các chức năng ôn cơ bản dùng từ đã gặp; bài xếp câu và tình huống P3 tiếng Trung không xuất hiện trong menu London.

Từ vựng và câu do dự án biên soạn. Tham khảo [vé một chiều và vé khứ hồi của TfL](https://tfl.gov.uk/how-to-pay/season-and-paper-tickets/single-and-return-tickets) và [ngữ cảnh gọi món của British Council](https://learnenglish.britishcouncil.org/comment/202733). Không sao chép đoạn hội thoại, bản thu hoặc nội dung bài luyện của nguồn. Bản đồ London là mô phỏng, không phải dữ liệu thực về giờ tàu, giá vé hoặc địa chỉ.

## Kiểm thử

- Kiểm tra sơ đồ cổng, tách khóa lưu, không đọc từ/bài của locale khác và 14 mục trong catalog London.
- Qua Worker local, đổi Bắc Kinh → London, mở tài liệu tại ga, ôn từ với khóa riêng, đi cổng sang quán, làm bài ở Sam, tải lại và trở về sổ từ Bắc Kinh.
- Không tạo tài nguyên, không deploy và chưa thử điện thoại thật. Giai đoạn này chưa triển khai hành trình Hàn và Nhật; không hiện mục giả trong menu.
