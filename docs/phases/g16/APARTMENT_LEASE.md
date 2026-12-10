# G16 · Thuê căn hộ ở Đông Thành

Đi vào căn hộ mẫu vẫn không mất phí. Trong nhà, chọn hồ sơ thuê để xem đề nghị **14 đêm giá 35 CNY mô phỏng**. Giá, ngày bắt đầu và thời điểm hết hạn (12:00 ngày trả) hiển thị trước khi xác nhận. Khi có lượt thuê đang hiệu lực, không thể tạo thêm lượt chồng lên. Hết hạn không tự gia hạn hoặc trừ tiền.

Khoản thuê nằm trong sổ ví Life hiện có. Giờ game và phiên bản sổ ví phải khớp lúc xác nhận; khóa theo thứ tự đồng hồ rồi ví để không ghi hai lần hoặc dùng báo giá cũ sau đổi ngày. Chỉ có một khoản trừ, không tạo cọc hoặc nghĩa vụ ngoài đời. Lịch sử ví hiển thị “Tiền thuê căn hộ”. Giường trong căn hộ cho phép chủ động nghỉ đến 08:00 sáng hôm sau khi còn lượt thuê; không khấu trừ lần nữa. Không thay đổi lối đi hay lượt nghỉ khách sạn, không ghi dữ liệu Travel hoặc London.

Phạm vi Life đầu tiên ở Bắc Kinh: có đồng hồ/lịch, nhận công, mua sắm, ở tạm và thuê căn hộ, nghỉ, ký ức và lời nhắn theo ngày. Chưa phải thị trường nhà ở hoàn chỉnh, nhiều căn hộ, chuyển đến quốc gia khác, hệ thống nghề nghiệp dài hạn hay nghiệm thu production.

## Kiểm thử local

- Build, TypeScript, manifest nội dung và ESLint phạm vi đạt; 19 Node đạt, gồm thiếu tiền, giá/hạn cũ, ghi trùng, hạn đúng 12:00 và phục hồi lượt thuê.
- 6 Chromium (desktop và giả lập 375 px) và 1 WebKit Linux giả lập 375 px đạt. Ca thuê tương tác hồ sơ vật lý, kiểm không trừ trước, xác nhận đúng một khoản, nghỉ qua đêm ở giường thật, tải lại còn hạn và không đổi Travel. Kiểm hồi quy xem nhà miễn phí và chỗ nghỉ khách sạn theo tuần.
- Ca sơ bộ cho thấy nhân vật tới đúng điểm đứng cạnh giường nhưng bộ kết thúc đối chiếu khoảng cách với tâm giường thay vì điểm đứng. Đã cho căn hộ dùng điểm tương tác đã bố trí, không bỏ kiểm thử.
- Chưa kiểm thiết bị thật hoặc production.
