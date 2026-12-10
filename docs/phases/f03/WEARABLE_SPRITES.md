# F03-B01: Ngoại hình đã lưu xuất hiện trong khu đi thử Life

Mở hồ sơ nhân vật, chọn kiểu tóc và trang phục, lưu lại rồi chọn **Đi thử với nhân vật đã lưu**. Khi chọn ngoại hình trong F02, nhân vật Life dùng một trong tám bộ sprite tương ứng. Các khung đứng/đi theo hướng, tốc độ khung hình dựa theo quãng đường và có hỗ trợ giảm chuyển động. Hành trình du lịch mặc định và NPC không lấy trang phục từ hồ sơ Life.

Chỉ dùng bộ ảnh mới khi sprite có đủ khung và đúng kích thước. Nếu thiếu ảnh, ảnh lỗi hoặc là hồ sơ cũ chưa chọn ngoại hình, dùng bộ nhân vật gốc; không thay dữ liệu người chơi. Tám bộ di chuyển và tám ảnh hồ sơ đều được đóng gói ngoại tuyến. Không có pose mới cho ngồi/ăn và không mở Phase G.

## Kiểm thử local

- Build/TypeScript, ESLint và Prettier theo file thay đổi.
- 15 Node theo phạm vi, gồm tám bộ sprite, đổi hướng, giảm chuyển động, vị trí Life lưu riêng và bốn điểm xuất phát.
- Kiểm tra byte, alpha, kích thước và đúng một mục precache cho mỗi trong 16 WebP.
- Chromium desktop và 375 px giả lập: đi bộ và mở lại offline, Bắc Kinh và London qua cửa và tải lại, ảnh trang phục không tải được vẫn đi với sprite thường, hồ sơ cũ và hành trình thường không đổi. Ca qua cửa phát hiện hướng dẫn khu bắt đầu còn hiện khi đã rời khu; đã sửa ở giao diện mà không bỏ điều kiện test.
- Không thử điện thoại thật, không dùng kết quả local để ghi CI PASS hay nghiệm thu phát hành. Không deploy thủ công.
