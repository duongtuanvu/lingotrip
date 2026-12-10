# Phase G08 · Buổi thực hành có trả công đầu tiên

Trong Đi thử Life ở Bắc Kinh, nhân viên dịch vụ có thể gặp Vương Lệ tại sảnh khách sạn trong ca. Người chơi đóng vai khách để học quy trình nhận phòng, không giả rằng đây là công việc tiếp khách ngoài đời. Bài luyện dùng hội thoại đã có `hotel-check-in-v1`; chỉ các câu trả lời kết thúc thành công mới đủ điều kiện. Có thể chủ động chờ tới ca làm tiếp theo, không phải ở trong game tới giờ thật.

Khi đạt, người chơi tự nhấn **Nhận tiền công** để ghi 8 CNY mô phỏng vào ví Life đã mở. Khoản công gắn với ngày và giờ bắt đầu ca, một lần mỗi ca. Câu trả lời sai, chỉ mở hội thoại, hoàn thành nhưng chưa nhận, rời map hoặc tải lại không tự cộng tiền. Nếu đã nhận, màn thực hành hiển thị rõ. Không ghi vào Travel, không áp dụng cho London.

Trạng thái đã hoàn thành nhưng chưa nhận chỉ tồn tại trong lượt hội thoại đang mở. Nếu đóng màn hình trước khi nhận, có thể thực hành lại trong ca. Sau khi nhận thành công, sổ ví là nguồn xác nhận; bản nháp và hồi quy không dùng tiền thật.

Ứng viên tích hợp `index-BPbd-aKh.js`: build/typecheck, lint theo phạm vi, 19 Node, 10 Chromium 1280/375 (gồm 6 ca G08) và 2 Chromium nhận phòng Travel đều đạt. Hồi quy Travel dùng nội dung đóng gói khi không chạy Worker tại máy thử; không phải kiểm thử Worker hay máy thật. Ca mới bấm/chạm trực tiếp NPC trong canvas, không mở modal qua fixture.
