# P2 · Nghe từ bằng giọng trên thiết bị

Giữ bản thu thật nếu bài có bản thu. Nếu không, thẻ từ có nút Nghe từ và Nghe chậm. Chỉ dùng giọng đúng locale do trình duyệt khai báo là xử lý tại thiết bị ([Web Speech API](https://webaudio.github.io/web-speech-api/#dom-speechsynthesisvoice-localservice)). Không bật mic, không dùng âm thanh đám mây, không tự chuyển sang giọng sai phương ngữ. Dừng phát khi đóng thẻ hoặc rời trang. Nếu không có giọng phù hợp, game vẫn hiện phiên âm và cho tự luyện đọc.

Build/lint/typecheck: PASS. Unit/integration 36/36. Playwright Chromium desktop/mobile giả lập 34/34. Kiểm tra lựa chọn giọng, tốc độ, hủy và từ chối giọng từ xa bằng Web Speech API mô phỏng. Chưa xác minh chất lượng âm thanh trên thiết bị thật. Đây không phải bộ thu âm đạt yêu cầu P2.
