# Từ gói đã duyệt đến bản phát hành

## Ai làm gì?

- Chủ dự án: xác nhận nội dung/quyền trong một gói, ký trên thiết bị giữ khóa. Không gửi khóa riêng, không phải chạy các batch xây dựng. Khóa công khai và phạm vi người duyệt là cấu hình versioned trong `content/language/trusted-reviewers.json`; hiện danh sách trống cho tới khi chủ dự án đăng ký khóa thật.
- Dot: chuẩn hóa nội dung, tạo phiếu, tiếp nhận chữ ký/phản hồi, chạy preflight, thử staging và chuẩn bị gói thật. Không ký thay, không thay trắng cấp độ hoặc giấy phép, không tự deploy.

## Kiểm tra trước khi dựng bản

`node scripts/language-release-preflight.ts <drafts.json> <signed-receipts.json> <manifest-version> <out.json>`

- Nếu bị chặn: ghi báo cáo mã lỗi theo từng revision; **không tạo manifest hay câu lệnh D1**. Ứng viên sân bay thật hiện chưa đủ nguồn theo trường, cấp độ và chữ ký đã đăng ký.
- Nếu đủ điều kiện: tạo ứng viên manifest và kế hoạch D1 tham số hóa. CLI chỉ xuất file; không sửa release-candidates.json và không có URL database/credentials. Các khóa giả chỉ dùng trong test.
- Rehearsal: dùng bản dựng staging và D1 local riêng để so manifest/digest, preview theo scene. Nếu triển khai thật được đồng ý, apply qua công cụ vận hành đúng môi trường, kiểm tra manifest/revision digest rồi smoke test. Không có endpoint admin hay chức năng bỏ qua gate. Bản ghi REVOKED/REJECTED/DEPRECATED không bị lệnh chạy lại khôi phục.
- Quyền xuất bản, việc apply D1 và deploy cần được xác nhận theo kế hoạch phát hành. Chưa thực hành production hoặc xác nhận domain người dùng trên PR này.

Không gọi preflight PASS là “web đã phát hành”. Đây là bước chuẩn bị file ứng viên từ nội dung có chữ ký, không thay cho kiểm duyệt chuyên môn.
