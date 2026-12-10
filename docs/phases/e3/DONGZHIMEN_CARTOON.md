# E3 · Ga Đông Trực Môn (preview Cartoon)

- Mở ga với `?visual-style=cartoon` hoặc `?stationArt=cartoon`. Bỏ tham số hoặc thêm `?visual-style=cartoon&stationArt=original` để giữ đồ họa 2.5D cũ. `?station=legacy` luôn trở về renderer phối cảnh cũ.
- Sàn lát đá sáng, viền vàng và dải chỉ dẫn xanh có màu riêng. Bổ sung các hình khối có độ sâu cho đoàn tàu, ghế ưu tiên, máy bán vé có màn hình/khe nhận vé, trụ đọc thẻ, cổng kiểm soát, quầy hỗ trợ và hộp báo động. Phaser tiếp tục dùng hình chiếu hiện tại và bóng tiếp đất theo dấu chân đồ vật; không tải texture/asset mới qua mạng.
- Không đổi map/entity ID, đường đi, collision, điểm lên/xuống tàu, dữ liệu lưu hay nội dung học. Sân ga được đổi đồ họa; khoang tàu, điểm mua vé và đường nối sang sân bay/phố giữ logic cũ. Không bật mặc định, không deploy.

## Kiểm tra

- Build và TypeScript đạt; 2 kiểm thử Node, ESLint và Prettier đạt. 12 ca Playwright đạt trên Chromium desktop và mobile giả lập 375 px: hai chế độ, máy bán vé qua click/chạm, lối sang sân bay/phố, lên/xuống toa và phục hồi vị trí khi tải lại offline. Đây là kiểm thử build tĩnh dùng nội dung học dự phòng, không chạy Worker.
- Chưa kiểm thử trên iPhone hoặc Android thật. Không có số đo FPS và không đánh giá triển khai production từ batch này.
