# Duyệt hàng loạt, không xuất bản tự động

Xuất một phiếu cho cả batch, đọc và ghi quyết định một lần. Không yêu cầu gửi khóa riêng cho Dot, không đặt khóa riêng trong repo và không chạy thao tác ký bằng khóa thật trên Cloud Computer. Công cụ không gọi mạng, không tạo quyền, không đưa học liệu vào manifest.

1. Chuẩn bị (Node 24): `node scripts/language-review-workbench.ts prepare content/language/pilots/airport-baggage.draft.json <reviewer-id> linguist review.json`. Kết quả in các mã cần kiểm tra và ghi phiếu **trống**; script không điền quyết định thay người duyệt.
2. Người duyệt điền `decision`, ghi chú từng mục và chỉ điền `covered` cho những kết quả UNKNOWN thực sự đã xác minh. Có thể bỏ mục chưa duyệt. Vai trò quyền (`license`) tách riêng. Nội dung thay đổi thì xuất phiếu mới.
3. Khi đã có danh tính reviewer và khóa P-256 do họ quản lý, ký trên máy người duyệt bằng `node scripts/language-review-workbench.ts sign <revisions.json> review.json <public-reviewer.json> <private-jwk-locally.json> receipts.json`. Giữ tệp private ngoài repo, quyền file riêng. Tệp công khai có `id`, `roles`, `locales`, `publicKey` (JWK công khai, không có `d`). Chỉ chia sẻ receipts và khóa công khai.
4. Kết quả ký không gắn PUBLISHED. Registry tin cậy của game vẫn không tự thêm reviewer từ CLI; việc bật một danh tính thật và phát hành là quyết định riêng, sau khi đủ nguồn, quyền và dữ kiện kiểm tra.

Phiếu không chứa bản sao khóa. Thay revision/validator, dùng sai locale/vai trò, dùng khóa không khớp hoặc khai dư phạm vi đều bị từ chối. Test chỉ dùng khóa giả ngắn hạn. Phản hồi của chủ dự án trong chat vẫn là bằng chứng biên tập, không được ký thay.
