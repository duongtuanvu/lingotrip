# H11 · Đề nghị đồ uống thay thế

- Hồ sơ Nhân viên cửa hàng tiện lợi ở Bắc Kinh có thể nhận thêm một tình huống trong ca làm sau khi đã bàn giao một đơn thường. Ca làm và bản lưu H07 không đổi.
- Gặp Kiều Tân để nhận yêu cầu hai chai sữa. Kiểm tra tại kệ đồ uống, phát hiện hết sữa, rồi hỏi khách ở quầy xem họ có muốn đổi sang hai chai nước không. Câu nói nhầm rằng sữa còn, hoặc đề nghị chỉ một chai nước, đều có hướng dẫn riêng và không đặt hàng.
- Chỉ khi khách đồng ý mới chuẩn bị hai chai nước tại kệ rồi quay lại quầy bàn giao. Nhánh có một phản hồi đồng ý được soạn sẵn; chưa mô phỏng khách từ chối hay kiểm kê thực tế. Yêu cầu đã nhận tiếp tục được trong ca sau, và chỉ bàn giao một lần.
- Trạng thái mô phỏng tách riêng khỏi kho, thanh toán, ví Life, Worker/D1 và Travel. Thao tác đến sai điểm, sai thứ tự hoặc ngoài ca bị chặn; bản lưu lỗi không bị ghi đè.

## Kiểm thử

- 7/7 bài Node theo phạm vi H07/H11: yêu cầu ca hợp lệ, không đi tắt qua bước đồng ý, phản hồi sai, lưu qua ngày và không bàn giao lặp.
- Bài Playwright dùng phiếu H07 đã bàn giao làm dữ liệu đầu vào. Phần thử H11 đi và click/chạm Kiều Tân, kệ đồ uống và quầy thu ngân thật; thao tác giữa hai khu vực vẫn đúng sau tải lại, dữ liệu H07/Travel và ví không đổi.
- Baseline chính thức `9307e3f` (#305). Bản tích hợp H11/H12 build/TypeScript/lược đồ/gói offline đạt; H11 đạt **2/2 Chromium** (desktop và mobile 375 px/DPR3). Chưa chạy trên điện thoại thật.
