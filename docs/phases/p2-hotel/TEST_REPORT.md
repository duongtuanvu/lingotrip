# P2 · Hỏi dịch vụ tại khách sạn

Thêm 6 mục từ có ví dụ Việt–Trung tự biên soạn: phòng một người, phòng hai người, trả phòng, tiền đặt cọc, bữa sáng và gửi tạm đồ. Hai loại phòng nằm ở NPC lễ tân; bốn từ còn lại nằm ở Bảng dịch vụ khách sạn, một vật thể mới có thể đi tới. Không đổi ID cũ, không tự gán cấp HSK, chưa bổ sung bản thu âm.

Tổng nội dung đã có trong bản này: 77 từ / 23 điểm học (11 vật thể, 12 NPC) / 20 chủ đề hiện có. Chưa đạt mục tiêu P2 là 500 từ, 150 vật thể và bộ audio xác minh.

## Xuất xứ

- Pinyin đối chiếu với [CC-CEDICT contributors / MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07T06:04:36Z, SHA-256 `83327a1bdaab1e5a797cf849144d8ffb9bd348ffcce327de564e9aa3cca9a27a`.
- Dòng phiên âm ghi trong bản trích dùng giấy phép [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Nghĩa Việt và câu đối thoại được viết mới; không chép giải nghĩa tiếng Anh hay văn mẫu từ từ điển. Đối chiếu cách dùng [退房](https://dict.revised.moe.edu.tw/dictView.jsp?ID=55051&la=0&powerMode=0), [押金](https://dict.revised.moe.edu.tw/dictView.jsp?ID=151868&la=0&powerMode=0), [寄存](https://dict.revised.moe.edu.tw/dictView.jsp?ID=88858&la=0&powerMode=0) với các mục từ của Bộ Giáo dục Đài Loan; dùng chữ giản thể trong game.

## Kiểm thử local

- Kiểm checksum + 9 dòng dữ liệu ghim (6 mới): PASS.
- Lint, typecheck/build: PASS.
- Unit/integration 30/30: PASS.
- Playwright qua Worker local 6/6 trên desktop và mobile giả lập: PASS. Mở bảng dịch vụ trong game, xem câu trả phòng và chuyển sang gửi va li. Kiểm đếm đủ 77 từ.
- Điện thoại thật và audio thu sẵn: UNVERIFIED. Không merge hoặc deploy.
