# Kiểm thử RPG01-B01

Unit test có spawn, move, update, despawn; trạng thái ẩn không va chạm hay tương tác; dùng route cũ quanh vật cản; asset/ID không hợp lệ, vùng cổng và điểm xuất phát, snapshot corrupt/sai world, không đổi map gốc. Chưa có test E2E gameplay entity động trong B01 vì chưa nối Phaser. Không báo đã thử điện thoại thật.

Local trên main d206e24 + B01: lint, format, validate, typecheck/build và 67 unit tests PASS (4 ca mới).
