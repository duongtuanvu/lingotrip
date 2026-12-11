# J11-B08 · Mở lại chợ trước và sau thanh toán

- Phạm vi: kiểm thử trình duyệt, không đổi code chạy, giao diện mặc định, dữ liệu lưu hay cơ chế phát hành.
- Từ hồ sơ logistics mới ở Studio, chơi bảy ca để có 42 CNY ngày 9. Đi đến đúng khay hàng, cân, đóng gói rồi gọi báo giá hai quả cà chua và hai quả trứng gà tại quầy Tôn Mỹ.
- Tải lại ngay khi nút xác nhận mua đã xuất hiện, trước khi nhấn. Vị trí và dữ liệu ví giữ nguyên; báo giá chưa xác nhận không tự phục hồi và không ghi chi. Người chơi chọn lại nguyên liệu và chuẩn bị lại giỏ qua các vật thể trong chợ.
- Xác nhận một lần: biên nhận 5 CNY, tổng khối lượng mô phỏng 370 g, ví còn 37 CNY, một bút toán mới. Sau tải lại, mở lại biên nhận ở quầy; không có nút trả thêm, dữ liệu ví khớp từng byte. Chơi tiếp từ chợ đến căn hộ, thuê, nấu, ăn, dọn; còn 2 CNY. Phép thử B06 sau bữa vẫn kiểm tra hai lần mở ngoại tuyến và một lần có mạng.
- Bằng chứng: Playwright Chromium desktop (3,6 phút) và 375 px giả lập (4,6 phút), 2/2 trên bundle `index-8JGzU4Su.js`. Bản thử Chromium không thay thiết bị thật, WebKit hay phép thử mất mạng đúng lúc xác nhận. Thao tác trước khi xác nhận không lưu giỏ; đây không phải bằng chứng phục hồi bản nháp hoặc mô phỏng giao dịch từ xa.
- Còn lại trước khi chốt J11: đối chiếu khôi phục giữa sự kiện (B01 đã thử tải lại giữa ca), kéo dài kỳ thuê qua nhiều tuần và đánh giá trải nghiệm; không mở K dựa riêng trên kết quả này.
