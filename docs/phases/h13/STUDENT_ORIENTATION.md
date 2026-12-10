# H13 · Điểm danh tân sinh viên tại Sân ga mùa hạ

- Nhân vật Sinh viên ở Bắc Kinh có thể chọn **Đến điểm hẹn tân sinh viên** trong Life. Đây là buổi tập trung ở sân ga, không giả định có trường học trên bản đồ.
- Trong lịch học Life 09:00–12:00, thứ Hai đến thứ Sáu, nói chuyện với **chị Lan**, đọc **Biển tập trung và điểm danh**, nhận một bộ ở **Kệ tài liệu học** rồi quay lại trả lời giờ tập trung. Tiến độ có thể tiếp tục ở buổi học sau theo đồng hồ trong game.
- Biển viết **请在上午十点到集合点签到。** Mốc đúng là **10 giờ sáng (10:00)**. Hệ thống phân biệt 十点 và 十一点, giải thích khi chọn sai và chỉ điểm danh một lần.
- Vị trí buổi tập trung lưu riêng; **Về vị trí Life trước đó** trả lại phiên Life thường. Không tặng tiền hay ghi giao dịch, không sửa vị trí Travel, không thay đổi bản đồ, cổng hay nội dung hướng dẫn ngoài tuyến sinh viên.

## Kiểm thử

- Baseline `82d690e` (#307); build, TypeScript, lược đồ nội dung, gói offline, Prettier và ESLint theo phạm vi đạt. 18/18 Node theo tiến độ, lịch, điểm khởi đầu, và cách ly vị trí.
- 2/2 Chromium desktop và 375 px/DPR3: mở điểm hẹn từ vị trí khách sạn đã lưu, thật sự đi và tương tác với Lan, biển và kệ; tải lại giữa chừng, thử giờ sai, điểm danh đúng một lần rồi trở về vị trí khách sạn cũ. Điểm chạm đường đi đầu tiên vô tình trúng mép kệ; điều chỉnh lộ trình tới lối đi và vẫn chạm chính kệ để lấy tài liệu.
- Không đổi bản production, chưa thử thiết bị thật.
