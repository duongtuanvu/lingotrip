# H10 · Sửa phiếu đã ghi tại nhà hàng Bắc Kinh

Sau khi nhân viên hoàn tất ít nhất một ca ghi món H09, Cao Giai có thể giao tình huống đổi món vào một ngày làm sau đó. H09 vẫn là lựa chọn; chỉ nhận một phiếu mỗi ngày. H10 không sửa hoặc phủ nhận phiếu đã bàn giao của ngày trước: đây là yêu cầu của khách mới có phiếu đã nhập nhưng bếp chưa chuẩn bị.

- Phiếu ban đầu: một bát mì trứng cà chua, cho ít ớt. Yêu cầu mới: **不好意思，我想换成两碗牛肉面，不要放葱。** (Xin lỗi, tôi muốn đổi sang hai bát mì bò, đừng cho hành lá.)
- Tại **Bàn giới thiệu món đạm**, người chơi đối chiếu món cũ/mới, chọn đúng món và số bát, rồi xác nhận gia vị. Trả lời sai không làm thay đổi phiếu; có giải thích để thử lại.
- Tại **Quầy nhận món**, phiếu bàn giao ghi rõ món cũ phải hủy và chỉ định món mới cho bếp. Không bàn giao hai lần. Tiến trình đối chiếu giữ sau tải lại, không phát sinh mua món hoặc tiền công.
- Dùng đồng hồ, bản lưu và khóa ghi của H09. Bản lưu từ H09 vẫn đọc được; các trạng thái H10 là riêng. Không đổi ví Life, Travel, Studio, Worker/D1, renderer hoặc bản production.

## Phạm vi kiểm thử

Đối chiếu khóa nhận ngày sau, ba kiểu sai, đúng vị trí/nhân vật, ngay trong ca, tải lại, bàn giao một lần và toàn vẹn bản lưu khác. Không có kiểm thử thiết bị vật lý.

- Baseline `33accc7` (#304). Build, TypeScript, lược đồ nội dung, gói offline, ESLint và Prettier theo phạm vi đạt; **24/24 Node**.
- **6/6 Chromium**: mỗi luồng Studio, H09 và H10 đạt trên desktop và 375 px/DPR3 giả lập. H10 dựng mốc H09 đã ghi nhận và đồng hồ qua ngày; sau đó đi, click/chạm Cao Giai, Bàn giới thiệu món đạm và Quầy nhận món thật trong game. Kiểm tra món cũ bị hủy, bản sửa không bàn giao lặp, ví Life và Travel không đổi. Không chạy lại toàn bộ main; chưa thử WebKit hoặc thiết bị thật cho H10.
