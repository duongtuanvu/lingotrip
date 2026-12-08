# P5: Luyện tập và ghi nhớ

Mở **Sổ từ → Mở buổi ôn**. Chỉ đưa từ đã gặp và vẫn có trong danh mục đã phát hành vào hàng đợi. Người chơi có thể chọn:

- **Thẻ ghi nhớ:** tự nhớ nghĩa trước khi lật thẻ, rồi đánh dấu đã nhớ hoặc cần ôn lại.
- **Đọc / nghe và chọn nghĩa:** chọn nghĩa tiếng Việt sau khi đọc chữ Hán hoặc nghe từ. Phần nghe chỉ mở đáp án sau khi bản thu hoặc giọng trên thiết bị đã bắt đầu phát; không bật mic.
- **Dịch sang tiếng Trung:** chọn mục tiếng Trung tương ứng với nghĩa tiếng Việt. Đây là bài chọn đáp án, không phải chấm bản dịch tự do.
- **Xếp câu:** 12 ví dụ đã phát hành có các cụm câu được biên soạn sẵn. Chỉ mở một câu khi ví dụ trong danh mục vẫn khớp chính xác các cụm đã soạn.
- **Luyện theo tình huống:** chơi lại 9 hội thoại P3 từ Sổ từ, không ghi có vào nhiệm vụ P4. Bài sân bay không xuất hiện trong menu này vì vẫn phụ thuộc điểm học đã phát hành của P3.

Sau mỗi lần nhớ đúng, lịch giãn lần lượt 1, 3, 7, 14 và 30 ngày. Nếu chưa nhớ, từ quay về bước đầu và tới hạn sau 10 phút. Không ghi hai kết quả cho cùng từ trước khi tới hạn. Sau ba lần nhớ đúng theo lịch, mục đó được tính vào “từ đã nhớ theo lịch”; đây không phải điểm kiểm tra năng lực. Tiến độ P2/P4 và lịch ôn lưu riêng trên trình duyệt. Không gửi danh sách từ đã gặp cho Worker, không thêm bảng D1. Vẫn phải tải danh mục đã phát hành để ôn từ; không phát nội dung chưa kiểm được khi offline.

## Kiểm thử

- Unit test cho lịch ôn, lưu/đọc, loại đáp án trùng nghĩa/đồng âm, và đối chiếu 12 câu với ví dụ đã phát hành.
- Playwright qua Worker local kiểm tra gặp từ trong cảnh thật, lưu lịch sau tải lại, trả lời sai có giải thích, phát và giải mã bản thu đã có, xếp câu và luyện tình huống không đổi P4.
- Giọng máy chỉ dùng giọng trên thiết bị đúng locale; chưa xác nhận chất lượng giọng, Safari hoặc điện thoại thật.
