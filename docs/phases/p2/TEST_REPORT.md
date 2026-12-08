# Kiểm thử checkpoint P2

- 10/10 unit PASS.  Kiểm tra schema ID từ duy nhất, tham chiếu đúng điểm tương tác, ví dụ chứa từ, chuyển trạng thái gặp/lưu/tự ôn.
- 14/14 Chromium E2E PASS. Mở thẻ 行李 từ bảng hành lý, lưu, reload, lọc từ đã lưu, tự luyện và đánh dấu đã nhớ. Hồi quy P0/P1.
- Seed hiện có 12 thẻ ở 12 điểm tương tác, trong đó 2 NPC và 10 vật thể, thuộc 11 chủ đề. Đây là dữ liệu mẫu làm thật, chưa phải bộ 500 từ đã biên tập.
- Audio cục bộ phụ thuộc giọng có trên máy. Môi trường tự động không xác nhận chất lượng giọng thật. Không chấm phát âm, không thu âm, không gọi AI.
- Còn thiếu quy mô, kiểm duyệt Pinyin/ngữ cảnh toàn bộ, bộ audio chuẩn và thử giọng thật. P2 chưa nghiệm thu.

## Checkpoint B · Đồ họa đã duyệt và mở rộng từ vựng

- Tích hợp ba lần chỉnh đồ họa 2.5D đã được duyệt: Bắc Kinh hiện đại, trang phục đời thường và giao diện cobalt.
- 71 mục từ, 20 chủ đề, 22 điểm học thật trong 10 khu: 10 vật thể + 12 NPC. Mỗi điểm có thể mở nhiều thẻ; chỉ thẻ thực sự mở mới được đưa vào Sổ từ. Dữ liệu đã lưu trước đó giữ nguyên.
- Pinyin: kiểm tra với [CC-CEDICT do MDBG phát hành](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07T06:04:36Z. Khớp 68 mục nguyên từ và 3 cụm ghép đã đánh dấu; 0 lệch. Chạy lại: `node scripts/check-beijing-pinyin.mjs /path/to/cedict.txt.gz`. Không chép định nghĩa từ điển vào game; nghĩa Việt và câu ví dụ được viết riêng. Kết quả không thay thế rà soát phát âm thực tế.
- PASS: lint, TypeScript/build, kiểm tra dữ liệu bản đồ, 11/11 unit và 16/16 Chromium E2E desktop/mobile mô phỏng. Bao gồm lưu từ, reload, tìm tiếng Việt không dấu/Pinyin và tình trạng không có kết quả.
- Chưa nghiệm thu P2: còn thiếu quy mô 500 mục / 150 vật thể, cần kiểm tra giọng thật và xác minh trên thiết bị vật lý. Không có deploy, AI hay ghi âm.
