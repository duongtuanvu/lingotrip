# P6: Âm thanh và phát âm

- **Từ vựng:** Dùng lại 26 bản thu Phổ thông đã có giấy phép, checksum và ghi công. Các bản thu được phục vụ cùng nguồn với ứng dụng. Trình phát dùng `preload="none"`; bộ nhớ đệm của service worker vẫn giữ cơ chế có sẵn. Người học chọn tốc độ chuẩn hoặc phát chậm 0,75× từ cùng một tệp; không tính phát chậm là một bản thu mới. Nếu không có tệp hoặc tải lỗi, có thể thử giọng đọc cục bộ.
- **Câu ví dụ:** Mở “Nghe câu ví dụ” trên thẻ từ để nghe tốc độ chuẩn hoặc chậm. Phần này là lời đọc từ thiết bị, không phải thu âm người thật.
- **Hội thoại:** Có nút nghe toàn bộ hội thoại mẫu và nghe riêng lời nhân vật hoặc câu vừa chọn trong hội thoại phân nhánh. Người học vẫn nhìn được cả câu tiếng Trung và nghĩa tiếng Việt.
- **Ôn nghe P5:** Tiếp tục chỉ mở đáp án sau khi phát được âm thanh. Giữ nguyên lịch ôn và nhiệm vụ P4.

Chỉ một bộ phát hoạt động tại một thời điểm. Đổi lượt, đóng thẻ, thu phần nghe hoặc chuyển sang tab khác sẽ dừng giọng đang phát. Giọng đọc cục bộ phải đúng locale và có cờ `localService` theo [Web Speech API](https://webaudio.github.io/web-speech-api/#dom-speechsynthesisvoice-localservice); ứng dụng không chọn giọng qua mạng, dùng mic, thu âm hay chấm phát âm. Không tạo R2, đổi Worker/D1 hoặc deploy.

## Kiểm thử

- Mở và giải mã bản MP3 có ghi công trên Chromium; kiểm tra tốc độ 0,75×, ngắt bản thu khi nghe câu, lỗi tải bản thu và chuyển về giọng trên thiết bị.
- Kiểm tra với giọng mô phỏng: đúng locale, gạt giọng từ xa, đọc cả đoạn hội thoại mẫu, chuyển lượt và dừng lúc đóng phần nghe.
- Chưa nghe kiểm định chất lượng giọng của hệ điều hành, chưa thử Safari hoặc điện thoại thật. Không thêm bản thu người thật cho câu và hội thoại trong batch này.

## Hồi quy trên GitHub Actions

Mobile E2E ở Cố Cung bắt được trường hợp một cú chạm cũ đang dẫn nhân vật tới vật thể. Khi đóng danh sách quanh đây để chọn NPC, vòng cập nhật của Phaser có thể hoàn thành thao tác cũ trước callback của lựa chọn mới. Ứng dụng xóa mục tiêu và lộ trình cũ trước khi bỏ tạm dừng cho lựa chọn mới. Có thêm bài kiểm thử chọn bàn mẫu rồi lập tức đổi sang Hứa Lan trong danh sách; bài kiểm thử gốc vẫn giữ nguyên.
