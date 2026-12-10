# H07 · Ca làm tại cửa hàng tiện lợi Bắc Kinh

- Studio Bắc Kinh có nghề **Nhân viên cửa hàng tiện lợi**. Hồ sơ mới chọn **Đang ổn định chỗ ở** bắt đầu trong cửa hàng; hồ sơ có vị trí đã lưu tiếp tục ở vị trí cũ. Hồ sơ London không dùng nghề này.
- Trong ca 08:00–12:00, thứ Hai đến thứ Sáu theo giờ trò chơi, gặp **Kiều Tân** để nhận yêu cầu của khách. Đi tới **Kệ đồ uống**, đọc câu tiếng Trung và chuẩn bị đúng loại lẫn số lượng, rồi tới **Bảng giá ở quầy thu ngân** để bàn giao. Câu sai về đồ uống và câu sai về số lượng có phản hồi khác nhau.
- Ca ngày lẻ dùng **我想要两瓶水。** (Tôi muốn hai chai nước); ca ngày chẵn dùng **我想要两瓶牛奶。** (Tôi muốn hai chai sữa). Một yêu cầu mỗi ngày, có thể tải lại giữa chừng và không thể bàn giao lặp. Công việc không phát sinh thanh toán, không thêm/trừ tiền ảo và không thay đổi túi đồ. Kệ nước đóng chai và máy thanh toán riêng của G09 vẫn hoạt động.
- Dữ liệu công việc chỉ lưu cục bộ tại Bắc Kinh; bản lưu không hợp lệ được giữ nguyên. Phiên ghi dùng khóa đồng hồ trước khóa ca bán lẻ. Không đồng bộ worker/D1, không dùng AI, không deploy.

## Kiểm thử
- Build/typecheck/schema ngôn ngữ, ESLint và Prettier trong phạm vi thay đổi: đạt. 22 ca Node gồm chặn sai vai/trễ ca, sai điểm thao tác, sai loại/số lượng, bản lưu lỗi, thay ngày, hộp đồ/ví cá nhân.
- Chromium desktop và viewport 375 px: kiểm tra Studio và luồng trên bản đồ; đi tới nhân vật, kệ, quầy, thử sai loại/số lượng, chuẩn bị đúng, tải lại rồi bàn giao. Hồi quy G09 người mua có tiền/không đủ tiền qua cả desktop và viewport 375 px. Ca cửa hàng trên 375 px đạt sau khi đưa canvas vào vùng nhìn trước lúc kiểm tra camera; không đổi runtime.
- WebKit Linux 375 px: chọn nghề đúng nơi; luồng cửa hàng hoàn chỉnh qua lần chạy chẩn đoán sau lỗi tải sân khấu ban đầu. Đây không phải thiết bị iPhone thật.
