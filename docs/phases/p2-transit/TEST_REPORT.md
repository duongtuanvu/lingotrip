# P2 · Metro và đi đường

Thêm 24 từ chia đều cho 6 điểm tương tác mới ở ga Đông Trực Môn và phố Đông Thành. Người học có thể hỏi hướng tàu, hỏi giá trị thẻ, đi qua cổng, xếp hàng, sang đường, đón taxi và chỉ lối. Mỗi mục gồm câu Trung–Việt tự viết theo ngữ cảnh, không gán cấp HSK hoặc dùng nội dung như chỉ dẫn tuyến thực. Bộ hiện có 101 từ / 29 điểm học, gồm 17 vật thể và 12 NPC.

Pinyin đối chiếu [CC-CEDICT / MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07T06:04:36Z, SHA-256 `83327a1bdaab1e5a797cf849144d8ffb9bd348ffcce327de564e9aa3cca9a27a`. Bản trích phiên âm tuân theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); không chép lời giải nghĩa hoặc ví dụ từ dữ liệu nguồn.

| Kiểm thử | Kết quả |
| --- | --- |
| Xác minh bản từ điển và 33 dòng trích (24 mới) | PASS |
| Unit/integration, gồm đường đi tới từng điểm mới và Pinyin từng từ | PASS, 35/35 |
| Build, typecheck và lint | PASS |
| Playwright Chromium qua Worker local, desktop/mobile giả lập | PASS, 14/14 |
| Điện thoại thật, audio thu sẵn | UNVERIFIED |

Không merge hoặc deploy. P2 tiếp tục mở rộng vật thể, từ vựng và tính năng nghe.
