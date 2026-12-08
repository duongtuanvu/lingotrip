# Xuất bản theo nguồn

Build và Worker dùng cùng cổng. Không có tài khoản người duyệt, khóa riêng, chữ ký, phiếu ký hoặc người ký bắt buộc. Chỉ hiện nội dung khớp nguồn có quyền dùng; phần không đạt bị bỏ khỏi game, không gắn nhãn trong giao diện. Dữ liệu cũ và tiến độ học vẫn giữ.

- Không coi một URL là đủ: bộ kiểm tra chỉ ghi nhận quyền và phép đối chiếu đúng trường. Ví dụ: CC-CEDICT xác nhận Pinyin, không xác nhận bản dịch Việt hoặc cuộc hội thoại.
- UNKNOWN, lỗi dữ liệu, quyền, trạng thái thu hồi hay tham chiếu không khả dụng chặn ứng viên. Không có đường tắt qua API hoặc nhãn trạng thái.
- Worker so revision/digest/trạng thái với D1. API no-store; offline vẫn đi lại, không mở lại nội dung đã thu hồi từ cache. Kiểm tra lại ở lượt đọc tiếp theo.
- Tệp ghi nhận phản hồi biên tập cũ và dữ liệu D1 trước đây là lịch sử, không phải đầu vào cho cổng hiện tại.

## Nguồn phiên âm đã nối

Ba cách đọc 行李, 行李箱, 转盘 lấy từ [CC-CEDICT, MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07T06:04:36Z. Lưu đúng phạm vi ba dòng chỉ có mục từ và Pinyin; không sao chép định nghĩa. Dữ liệu nguồn này theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), ghi công CC-CEDICT/MDBG và dự án CEDICT gốc của Paul Andrew Denisowski. Chạy `node scripts/verify-cedict-source-slice.mjs <archive.gz>` để đối chiếu lại nguồn và SHA-256. Không dùng ghi công của từ điển cho toàn bộ bản dịch riêng.
