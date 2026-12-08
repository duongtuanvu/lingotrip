# Hàng chờ chung cho phần từ vựng P2 còn lại

Chạy `node scripts/legacy-lexicon-review.ts` để kiểm kê. Chạy `node scripts/legacy-lexicon-review.ts <reviewer-id> <gói-json-ngoài-repo>` để xuất một gói chia theo cảnh/điểm. Gói có nội dung để đọc, revision nháp và phiếu trống khóa đúng digest. Không gán danh tính mặc định cho một bản xuất thật.

Bỏ 3 từ kèm ví dụ đã có trong bài sân bay, tránh gửi lại cùng nội dung cho người duyệt. Giữ nguyên các ID cũ, không gán cấp hoặc tự bổ sung quyền; bản nháp không được trình bày trong game. Nếu một cảnh có bộ dự thảo biên tập mới ở PR khác, duyệt đúng version được chọn, không dùng feedback của revision cũ cho bản sửa.

Không lưu tệp export trong `apps/web/public`, không dùng làm manifest xuất bản. Đây là công cụ gom việc cho người duyệt, không đặt lịch và không khóa việc soạn nội dung tiếp theo.

## Đính kèm bằng chứng Pinyin

`node scripts/check-beijing-pinyin.mjs /path/to/cedict.txt.gz --evidence > pronunciation-evidence.json` tạo kết quả từng từ cùng checksum bản tải; có thể đối chiếu với file ban đầu và gói nháp. Phân biệt mục nguyên từ với trường hợp chỉ khớp từng phần. Không cam kết nghĩa tiếng Việt, cách đọc biến điệu trong câu, cấp độ hoặc phạm vi giấy phép từ kết quả này. Không cập nhật nguồn/manifest tự động nếu tải được phiên bản khác bản registry đã ghim.
