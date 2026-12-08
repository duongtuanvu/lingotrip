# Soạn liên tục, duyệt tập trung

Đợt duyệt bài sân bay: chủ dự án **duongtuanvu** đã duyệt A–D của đúng bản PR #7, SHA `48e6795`. Bản ghi feedback gắn ID, version và SHA-256 cho cả 9 revision. Đây là phản hồi biên tập thực tế, không phải chữ ký xuất bản hay xác nhận quyền. Không thay đổi văn bản của phiên bản đã duyệt, kể cả đề xuất ghi chú nghĩa theo ngữ cảnh.

Bản đang chờ duyệt chung nằm ở [Phiếu duyệt 9 cảnh](BEIJING_BATCH_REVIEW.md). Nguồn soạn ở `content/language/batches/beijing-followup.txt`. Không thêm vào manifest production. Ba batch đã hoàn thành bản nháp liên tiếp, không chờ duyệt giữa batch. Các thẻ từ dùng lại dữ liệu P2, bản dịch và mức độ vẫn cần duyệt. Không xem 9 bài là đã chính thức phân cấp.

`node scripts/beijing-review-batches.ts --write` tạo phiếu; bỏ `--write` để xác minh phiếu không lệch dữ liệu. Công cụ kiểm tra SHA review pilot, từng revision, NPC/vật thể, liên kết từ/ví dụ, các lựa chọn bài tập và cổng xuất bản. Phản hồi review có thể đánh theo ID cảnh hoặc theo batch, không cần review từng PR trung gian.

Batch kỹ thuật tiếp theo: hiển thị bài tập chỉ khi API trả revision đã xuất bản và bài tập được liên kết với đúng điểm. Chấm theo danh sách duyệt, hỗ trợ cách trả lời thay thế, phân biệt sai ngữ cảnh và chưa chấm được. Không gọi AI, không chấm chữ chưa gặp là sai. Fixture dùng cho test UI, không có bài tập thật nào đang xuất bản.
