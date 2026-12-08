# Nguồn và quyền sử dụng art

Toàn bộ SVG ở apps/web/public/art, icon.svg và tile terrain.svg được tạo trực tiếp cho LingoTrip. Thuật toán dựng nằm ở scripts/draw-portraits.mjs; không lấy artwork của showcase Phaser. Font là system font. Không kèm ảnh địa danh bên thứ ba. Khi bổ sung, ghi tác giả, nguồn, quyền dùng thương mại/sửa và attribution.

P1: terminal, train, mặt tiền, quầy, xe hành lý, hồ, tháp, cổng và nội thất SVG được dựng bởi scripts/draw-beijing-art.py từ hình học gốc. Tài liệu địa danh tham khảo trong docs/WORLD_DESIGN.md; không chép ảnh, layout chính xác hay logo nhà cung cấp.

Đề xuất đồ họa 2.5D: hai atlas `cast.webp` và `landmarks.webp` là ảnh gameplay được tạo riêng cho mẫu duyệt bằng công cụ tạo ảnh, không phải ảnh tham chiếu người dùng hoặc hình du lịch của bên thứ ba. Đạo cụ SVG và texture nền dựng trong source; hướng mỹ thuật và giới hạn ghi ở [ART_REVIEW.md](ART_REVIEW.md).

Atlas `beijing-today.webp` tạo riêng bằng ImageGen cho cảnh Bắc Kinh hiện đại; không dùng logo thương mại, ảnh chụp hay hình của người dùng. Các biển chỉ đường, lan can, kiosk và đèn `city-*.svg` được vẽ trong source.

`city-cast.webp` và `city-portraits.webp` dùng cùng nguồn sprite mới do ImageGen tạo riêng. `city-ev.svg` và `city-signal.svg` là vector vẽ trong dự án, không gắn nhãn hãng xe.
