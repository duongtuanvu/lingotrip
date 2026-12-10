# J01-B01D · Chơi thử mua chuối tại Chợ Bắc Kinh

Luồng mua trong bản thử Life mở riêng bằng `?life=walk&destination=china&life-market-food=preview`. Không thay hành vi mặc định hoặc Travel. Dùng ID thật của sạp trái cây, cân, bàn đóng gói và Tôn Mỹ; phải đi tới điểm đứng tương tác của từng vật thể bằng lối đi thực tế.

1. Chọn số quả chuối ở sạp trái cây. Báo giá mô phỏng là ¥2,00 mỗi quả.
2. Ghé cân; phép cân chỉ minh họa 120 g mỗi quả trong game, không tính giá theo gam.
3. Sang bàn đóng gói. Tới Tôn Mỹ mới xem lại đầy đủ giá và xác nhận.
4. Giao dịch hợp lệ trừ ví Life một lần, chuyển đúng số quả vào túi, trả biên nhận. Có thể gặp lại Tôn Mỹ để xem biên nhận sau tải lại; không xác nhận thêm. Đóng bảng giữ giỏ trong lượt chơi; hủy bỏ giỏ hoặc rời vùng xóa bản nháp, không trừ tiền.

Móc xác nhận lấy người chơi, đích và NPC đang hiện diện trong cảnh, sau đó kiểm tra lại bên trong khóa ví. Giỏ lưu tạm không phải biên nhận, không tự phục hồi như giao dịch hoàn tất. Tách thao tác mua khỏi công việc logistics khi dùng chung NPC và vật thể. Không gửi dữ liệu tới máy chủ, không giao dịch ngoài đời, không deploy production.

Các mặt hàng khác như cà chua hoặc gạo đã có căn cứ vật thể và từ vựng nhưng chưa đưa vào giỏ. Tính cả J01 vẫn đang triển khai.

## Kiểm thử theo phạm vi

- 19 Node cho giỏ, định lượng, báo giá, giao dịch và khóa ví; build, typecheck, ESLint và Prettier đạt.
- 16 Chromium trên desktop và 375 px mô phỏng: đi thật qua các vật thể, sửa số lượng bắt buộc cân lại, đóng/hủy không ghi tiền, thiếu tiền không nhận hàng, tải lại biên nhận, cùng một giỏ từ hai tab treo sau cùng khóa chỉ ghi một lần, và công việc logistics giữ riêng ngay khi đang có giỏ.
- [Biên nhận desktop](banana-receipt-desktop.webp), [biên nhận 375 px](banana-receipt-mobile.webp) và [thông báo khi không đủ tiền](banana-insufficient-mobile.webp) chụp từ các lượt kiểm thử; không phải ảnh thiết kế.
- Không kiểm thử thiết bị iPhone hoặc Android thật và không xác nhận phát hành.
