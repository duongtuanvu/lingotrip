# P3: Hội thoại phân nhánh

## Batch 1 — Sân bay

Gặp Lý Mai ở khu đến để luyện hỏi nơi nhận hành lý. Câu hỏi mua vé dẫn tới lời hỏi lại của nhân viên. Nếu hỏi về hành lý, người học có thể tự tìm chuyến bay trên màn hình hoặc nhờ nhân viên tra số băng chuyền. Bài hội thoại mẫu, thẻ từ và bài tập nhập câu hiện có vẫn hoạt động.

## Batch 2 — Khách sạn

Gặp Vương Lệ ở sảnh để làm thủ tục nhận phòng. Lễ tân phân biệt nhận và trả phòng. Người học có thể chọn đưa email xác nhận hoặc nhờ lễ tân tra theo tên. Tình huống không nhận email, giấy tờ hay thông tin cá nhân thật.

## Kiến trúc và phạm vi

Mỗi hội thoại gồm các nút có câu nói của nhân vật, lựa chọn kèm giải thích, đích đến và kết quả rõ ràng. Engine không gọi AI, máy chủ hoặc mic. Tiến độ hội thoại chỉ ở trong cửa sổ hiện tại, không thay đổi hồ sơ, D1, điểm số hay lịch ôn. Bản tiếng Trung và tiếng Việt là ví dụ biên soạn cho game, không phải chỉ dẫn du lịch trực tiếp.

Đối chiếu nghĩa của từ khóa với [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07, SHA-256 `83327a1bdaab1e5a797cf849144d8ff9bd348ffcce327de564e9aa3cca9a27a`: 行李, 机票, 屏幕, 航班, 号码, 预订, 入住, 退房, 姓名, 确认, 邮件. Đối chiếu không phải chứng thực toàn bộ câu dịch hoặc dữ liệu thực địa.

Đã triển khai 2 trong 10 tình huống theo mốc P3. Chưa triển khai các tình huống còn lại. Không merge hay deploy.

## Kiểm thử

- Lint, format check, validate nội dung, 46 unit test và build: đạt.
- Wrangler dry-run và Worker/D1 local: đạt. Không chạy trên D1 production.
- Hai bài chạy từ bản đồ thật trên Chromium desktop và mobile giả lập. Test đi qua cả hai kết quả thành công, tình huống chọn nhầm và thử lại. Bài sân bay kiểm tra cả mở lại từ NPC và chiều ngang ở 320 px.
- Nhánh P3 tách từ main sau khi PR #27 được merge. Phạm vi P2 vẫn giữ nguyên.
- Chưa thử trên điện thoại thật hoặc Safari. Chưa thêm giọng đọc cho hội thoại P3.

## Các tình huống tiếp theo

Ưu tiên ga tàu điện, đường phố và quán ăn để nối tiếp hành trình sau sân bay và khách sạn. Mỗi tình huống cần gắn với một NPC trên bản đồ, có lựa chọn xử lý đúng ngữ cảnh và dẫn tới kết quả khác nhau. Kiểm thử đường đi tới NPC, chọn nhầm, thử lại và bố cục mobile trước khi tính vào mốc P3.
