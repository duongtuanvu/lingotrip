# E3 · Cửa hàng tiện lợi (preview Cartoon)

- Mở cửa hàng với `?visual-style=cartoon` hoặc `?convenienceArt=cartoon`. Thêm `?visual-style=cartoon&convenienceArt=original` để giữ đồ họa 2.5D cũ; `?convenience=legacy` luôn dùng renderer phối cảnh cũ.
- Sàn đá kem và điểm xếp hàng tông xanh. Mười một mô hình dùng ngay hình chiếu Phaser: kệ đồ ăn/uống/đồ vệ sinh, tủ lạnh có khung kính/tay cầm, quầy gỗ tông xanh, máy thanh toán và máy in có mô hình phiếu giấy. Chai, túi và hộp có hình dáng riêng thay cho một khối lặp lại. Không thêm tải texture từ mạng.
- Không đổi kích thước va chạm, điểm cửa, tọa độ, nội dung học, ID hay save. Thiết bị thanh toán tiếp tục đặt trên quầy ở cùng độ cao; không thêm chức năng thanh toán. Không bật mặc định, không deploy.

## Kiểm tra

- Build, TypeScript, 2 Node, ESLint/Prettier và 12 ca Playwright Chromium desktop/375 px giả lập đều đạt. Đối chiếu cửa thật vào/ra, đi lối giữa các kệ, học máy thanh toán bằng click/chạm, save/offline và cả hai fallback.
- Build tĩnh dùng nội dung học dự phòng, không chạy Worker. Chưa thử iPhone hoặc Android thật, chưa đo FPS.
