# Cặp nhân vật chibi và sân Cố Cung

Thêm lựa chọn **Nam** (mũ len xanh, áo khoác xanh, balô vàng) và **Nữ** (tóc hai búi, varsity tím, balô màu đào). Dùng ảnh WebP có alpha, mặt trước và sau. Người chơi có thể chọn ở **Hồ sơ lữ khách**, chơi các bản đồ Phaser hiện có, hoặc mở **Ngắm Cố Cung** tại khu Cố Cung. Cảnh này có điều khiển riêng, không thay đổi vị trí và tiến độ trên bản đồ.

- Giữ nguyên ba ID trang phục cũ, schema phiên bản 1, các điểm học và NPC.
- Cảnh Cố Cung tải riêng qua React lazy. Tổng ảnh bổ sung khoảng 352 KiB; game có thể dùng cache offline.
- Art dựng sẵn theo ảnh mẫu do chủ dự án cung cấp, không phải mô hình 3D thời gian thực hay ảnh chụp địa điểm.
- Kiểm thử hồi quy gồm: chọn Nam/Nữ, tải lại vẫn giữ lựa chọn, mở cảnh, đổi phía trước/sau, di chuyển, quay lại bản đồ, và kiểm tra HTTP tải các asset.
- Không có benchmark trên điện thoại thật; không dùng FPS của demo độc lập để kết luận FPS của toàn trò chơi.
