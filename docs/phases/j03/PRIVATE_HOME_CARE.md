# J03-B02B · Khu vệ sinh riêng trong căn hộ thử

Trong Life Bắc Kinh, cờ `life-home-care=preview` đặt một cửa khu vệ sinh bên tường căn hộ. Người chơi bấm cửa và đi tới đúng vị trí để chọn rửa mặt (5 phút trong game) hoặc tắm (15 phút). Cửa giữ đóng; không hiển thị nhân vật đang tắm. Không bắt buộc chăm sóc và không phát sinh phí.

Hành động kiểm tra lại hợp đồng thuê, thời gian và trạng thái cảnh dưới khóa đồng hồ → ví. Chỉ đồng hồ Life đổi; lệnh cũ, đã thực hiện hoặc gửi từ xa không ghi thêm. Hết hạn thuê thì nút bị khóa. Mặc định không có cửa thử; điểm tiếp cận và đường đi cũ giữ nguyên.

[Ảnh cửa khu vệ sinh 375 px](care-door-mobile.webp) · [Ảnh hành động 375 px](care-private-mobile.webp). Chưa triển khai production hoặc kiểm tra thiết bị vật lý.

Kiểm thử: build/typecheck, lint/format phạm vi, 17 Node, 12 Chromium desktop/375 px (vệ sinh, tủ và căn hộ J02), 2 WPE WebKit 375 px thực hiện và hết hạn thuê. Hai cấu hình 375 px là giả lập.
