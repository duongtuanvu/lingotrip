# Duyệt đồ họa 2.5D

Nhánh thử nghiệm chỉ đổi hình ảnh. Giữ tọa độ map, lưu game, collision và nội dung P2. Không deploy.

- Hai atlas WebP trong `apps/web/public/art/diorama` là asset tạo riêng cho LingoTrip từ hướng clay/diorama người dùng chọn: bốn nhân vật, cổng Hutong, cây, hồ/cầu và cổng cung điện. Không dùng hình tham chiếu làm asset, không sao chép nhân vật từ ảnh tham chiếu. Canvas Phaser nạp atlas và cắt frame bằng vùng alpha, không chuyển sang engine mới.
- Mặt đất, viền đá, rặng núi, bóng bản đồ và đạo cụ được dựng trong source. Các lớp cảnh trang trí không sửa dữ liệu Tiled; vẫn dùng bộ điều hướng và camera của game. Có điều chỉnh bố cục camera cho Hutong, Bắc Hải và Cố Cung.
- Ảnh gửi để duyệt chụp từ bản build chạy Chromium: Hutong viewport cảm ứng 390×844, Bắc Hải và Cố Cung desktop. Cửa sổ NPC được mở qua hành động trong game. Không phải ảnh mockup và chưa kiểm tra trên thiết bị vật lý.
- Chưa có sprite sheet bước chân đủ hướng. Hình ảnh của một số bản đồ khác còn trộn với asset cũ; không nên nhân rộng artwork trước khi chốt góc máy, nhân vật và chất liệu theo ba mẫu này.

## Vòng 2: Bắc Kinh ngày nay

- Mẫu mới ưu tiên sân bay PEK, ga Đông Trực Môn và phố Đông Thành thay vì Cố Cung/Bắc Hải. Cố Cung và các cảnh di sản vẫn giữ đúng chủ đề của địa điểm, không dùng làm hình ảnh đại diện cho cả game.
- Atlas `beijing-today.webp` thêm bốn mô hình cùng chất liệu 2.5D: mặt tiền kính của sân bay, đoàn tàu Airport Express, quán cà phê phố và kệ cửa hàng tiện lợi. Asset tạo riêng bằng ImageGen, dùng hình khối minh họa, không sao lại địa điểm ngoài đời.
- Các cảnh phố hiện đại sử dụng skyline, vỉa hè sáng, biển chỉ đường kim loại, kiosk, đèn LED; vùng ga/sân bay có dải dẫn màu vàng. Không đổi vị trí NPC, cổng, lưới đi lại hoặc dữ liệu đã lưu. Những cảnh khác chưa được làm đồng đều về mô hình.
- Phạm vi duyệt: ảnh chụp Phaser chạy trên Chromium desktop và mô phỏng mobile; chưa xác minh trên iPhone thật. Vẫn giữ P2 tạm dừng, không push hoặc deploy.

## Vòng 3: trang phục đường phố và giao diện xanh cobalt

- Bốn nhân vật 2.5D dùng trang phục hiện đại: áo khoác, jeans, sneakers, ba lô, điện thoại và thẻ nhân viên. Cùng atlas nguồn tạo chân dung cho hồ sơ, chọn avatar và hội thoại. ID avatar, NPC và dữ liệu đã lưu giữ nguyên.
- Phố Đông Thành có đường nhựa, vạch kẻ qua đường, đèn tín hiệu, làn xe đạp và xe điện minh họa. Ngõ Hutong và chợ cũng có đường nhựa. Họa tiết và xe chỉ là đồ họa, không đổi lưới đi lại.
- Web chuyển từ sắc giấy cũ sang nền sáng, chữ xanh đậm, điểm nhấn cobalt, phông sans-serif và biểu tượng PWA đồng bộ. Kiểm tra bản build trên desktop/mô phỏng mobile; không phải xác minh điện thoại vật lý.
