# Điểm nối phiên

1. Kiểm tra main và các PR mở. RPG00 (#38) đã vào main tại `d206e24`, RPG01-B01 (#39) tại `2059c22`.
2. Xác minh CI/merge của `feature/rpg01-b02-phaser-entities`. B02 có pilot nhặt túi giấy và trả NPC ngay trong chợ; không tuyên bố đã có inventory, director hay thế giới sống.
3. Khi B02 vào main và đạt kiểm thử, tách `feature/rpg02-b01-inventory-core` trực tiếp từ main. Bắt đầu định nghĩa item, stack/instance có version, ID và sổ giao dịch tiền/vật bảo toàn và chống trùng. Chuẩn bị migration cho profile v1 mà không sửa kinh nghiệm cũ/D1.
4. B02 của RPG02 sau đó nối pilot vào luồng nhặt–giao qua inventory và kiểm thử mobile/đổi hành trình/reload. Không triển khai nhánh feature phụ thuộc trước khi batch trước merge.
