# G14 · Chỗ nghỉ theo tuần trong Life

Ở sảnh khách sạn Bắc Kinh, người chơi có thể chọn **1 đêm (5 CNY)** hoặc **7 đêm (28 CNY)** mô phỏng. Bảng giá hiển thị ngày hết hạn cụ thể trước khi xác nhận nếu đủ tiền. Không đặt phòng khi chỉ đổi lựa chọn; không đặt chồng khi đang có phòng, không tự gia hạn. Phòng dùng được đến 12:00 ngày trả phòng. Nghỉ tại giường vẫn chỉ tiến đồng hồ đến 08:00 sáng hôm sau, không thu thêm phí.

Giữ nguyên mã giao dịch một đêm và dùng loại mã riêng cho tuần để tính hạn từ sổ ví phiên bản cũ. Giữ khóa đồng hồ rồi đến khóa ví khi xác nhận; giá, ngày và phiên bản sổ ví được kiểm lại tại lúc trừ tiền. Không sửa Travel, cảnh, World ID, học liệu hoặc hạ tầng.

Đây là chỗ nghỉ có thời hạn tại bản đồ thật, không phải căn hộ riêng hay hợp đồng thuê thực tế.

## Xác minh

- Build, TypeScript, manifest nội dung và ESLint phạm vi thay đổi đạt. 17 Node kiểm tra đặt phòng, ví, khóa và lời nhắn đạt.
- 8 Chromium desktop và giả lập 375 px trên máy chủ cục bộ tách riêng, và 1 WebKit Linux 375 px đạt. Kiểm luồng thật từ quầy lễ tân, nội dung báo giá, không trừ khi chưa xác nhận, tải lại, hồi quy một đêm và vòng chơi G13. Lượt trình duyệt dùng chung trước đó gặp lỗi cấu hình cổng hoặc timeout; chạy lại ứng viên chốt với cổng/thư mục riêng, không thay kiểm tra.
- Chưa kiểm thiết bị thật hoặc production.
