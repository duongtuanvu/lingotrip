# Audit L0

Mốc GitHub P2: `a3aa0f3`. Nhánh lúc audit: main, P0, P1 và P2. P2 chứa đồ họa đã duyệt. Dữ liệu cũ: 71 thẻ chữ Hán/Pinyin/nghĩa/ví dụ, 22 điểm (10 object, 12 NPC). Nhóm seed từng nằm trong TypeScript, batch ở JSON. Không có hồ sơ duyệt người thật hoặc audio đã duyệt. Web dùng TTS cục bộ, không đánh giá âm. NPC/nội dung điều hướng ở Tiled JSON; giao diện Việt ở React. Chưa có hội thoại bài học nhiều lượt, bài tập chấm đáp án hay nhiệm vụ học. Worker/D1 ban đầu chỉ có guest/session/profile.

`node scripts/language-inventory.ts` liệt kê scene/điểm có nhãn hay thông báo. `--drafts` thêm 142 revision (từ + ví dụ), giữ ID gốc, nguồn và level chưa xác minh để trống. Kiểm kê OCR chữ trong asset và tách NPC ở L3. Không thay asset đã duyệt.
