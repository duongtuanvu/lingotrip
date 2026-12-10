# E3 · Phố Đông Thành Bắc Kinh (preview Cartoon)

- Mở phố với `?visual-style=cartoon` hoặc `?dongchengArt=cartoon`. Bỏ tham số hoặc thêm `?visual-style=cartoon&dongchengArt=original` để dùng đồ họa 2.5D cũ. `?dongcheng=legacy` ưu tiên chế độ phối cảnh cũ.
- Vỉa hè đá sáng và lối băng đường tương phản với mặt đường xanh xám; vạch nổi nằm đúng hai đầu lối qua đường. Khách sạn, cửa hàng và khối văn phòng có mặt đứng riêng, cửa và mái che phân biệt được. Lối xuống tàu, nhà chờ xe buýt, hộp thư và bồn cây dùng khối và chất liệu riêng.
- Chỉ đổi phần hiển thị. Dùng cùng Phaser, bóng theo chân đồ vật, không tải thêm ảnh từ mạng. Không đổi tọa độ, footprint, ID, save, lời thoại hay kết nối giữa các map. Không bật mặc định hoặc deploy.

## Kiểm tra

- Build, TypeScript, 2 Node, ESLint, Prettier và 16 ca Playwright Chromium desktop/mobile giả lập 375 px đều đạt. Kiểm tra vạch sang hai vỉa hè, sáu đường sang ga, sân bay, khách sạn, cửa hàng, hẻm và công viên, điểm trở về phố, và tải lại offline. Có đối chiếu mode gốc và fallback phối cảnh.
- Chưa kiểm thử trên iPhone hoặc Android thật. Không có số đo FPS và không đánh giá production từ batch này.
