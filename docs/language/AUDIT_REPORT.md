# Audit L0

Mốc GitHub P2: `a3aa0f3`. Nhánh lúc audit: main, P0, P1 và P2. P2 chứa đồ họa đã duyệt. Dữ liệu cũ: 71 thẻ chữ Hán/Pinyin/nghĩa/ví dụ, 22 điểm (10 object, 12 NPC). Nhóm seed từng nằm trong TypeScript, batch ở JSON. Không có hồ sơ duyệt người thật hoặc audio đã duyệt. Web dùng TTS cục bộ, không đánh giá âm. NPC/nội dung điều hướng ở Tiled JSON; giao diện Việt ở React. Chưa có hội thoại bài học nhiều lượt, bài tập chấm đáp án hay nhiệm vụ học. Worker/D1 ban đầu chỉ có guest/session/profile.

`node scripts/language-inventory.ts` liệt kê scene/điểm có nhãn hay thông báo. `--drafts` thêm 142 revision (từ + ví dụ), giữ ID gốc, nguồn và level chưa xác minh để trống. Kiểm kê OCR chữ trong asset và tách NPC ở L3. Không thay asset đã duyệt.

## L3: kiểm kê sau chuyển đổi

- 12 bản đồ, 22 điểm học có liên kết, 71 mục từ và 71 ví dụ. 49 nội dung nhãn/thông báo cũ (gồm lối đi, NPC, vật thể) lưu tại `content/language/legacy-scene-notes.json` làm bản nháp. Nhãn định hướng và vai NPC vẫn giữ; không dùng các ghi chú này làm bài học.
- Audit 142 revision bằng cổng hiện tại: 284 FAIL CRITICAL (nguồn và quyền theo trường), 142 FAIL MAJOR (cấp độ/mục tiêu còn trống), 710 UNKNOWN MAJOR, 0 xuất bản. Đếm kết quả validator, không phải số bài sai. 49 ghi chú Tiled là tài liệu chờ biên tập, chưa phải revision học liệu.
- Asset vẫn giống bản đã duyệt. Biển 24h và QR minh họa thuộc texture bối cảnh, không phải mẫu ngữ pháp, bài tập hoặc mã thanh toán thật. Không tuyên bố đã kiểm duyệt mọi chữ trang trí do hình tạo sinh.
- `node scripts/language-audit-l3.ts` kiểm tra ID nguồn, bản dựng không chứa mẫu văn bản nháp và manifest. CI chạy sau build.
