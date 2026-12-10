# E3 · Khoang lên xuống tàu Đông Trực Môn (preview Cartoon)

- Dùng `?visual-style=cartoon` hoặc `?trainArt=cartoon`; thêm `trainArt=original` để quay về đồ họa 2.5D hiện tại. Bản này đổi khoang lên xuống tàu, không đổi đồ họa sân ga.
- Cửa về ga có khung vỏ ngọc, dải chỉ thị xanh và bậc cảnh báo vàng. Cửa ngăn đóng là cặp cánh kính khác với cửa thoát. Ghế ngồi tách từng chỗ, có tay vịn; bảng chỉ chuyển tuyến có thân và mặt riêng. Sàn sáng và dải mép đặt theo cùng hình chiếu Phaser, không tải thêm ảnh từ mạng.
- Giữ kích thước mặt đất, tọa độ, ID, nội dung học, đường lên/xuống và save. Không mở cửa ngăn toa hoặc mô phỏng tàu chạy. Không bật mặc định, không deploy.

## Kiểm tra

- Build, TypeScript, 2 Node, ESLint/Prettier và 4 ca Playwright Chromium desktop/375 px giả lập đạt khi chạy tuần tự. Lượt hai worker có timeout khởi tạo canvas trước khi vào toa ở cả hai chế độ; lượt tuần tự cả bản gốc và Cartoon đều đạt.
- So sánh bản cũ và Cartoon qua cửa thật, nền đường ray không đi được, chỉ dẫn chuyển tuyến, vị trí và tiền trong save sau tải lại offline, điểm trở về sân ga.
- Chưa thử trên iPhone/Android thật, chưa đo FPS.
