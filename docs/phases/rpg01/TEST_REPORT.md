# Kiểm thử RPG01-B01

Unit test có spawn, move, update, despawn; trạng thái ẩn không va chạm hay tương tác; dùng route cũ quanh vật cản; asset/ID không hợp lệ, vùng cổng và điểm xuất phát, snapshot corrupt/sai world, không đổi map gốc. Chưa có test E2E gameplay entity động trong B01 vì chưa nối Phaser. Không báo đã thử điện thoại thật.

Local trên main d206e24 + B01: lint, format, validate, typecheck/build và 67 unit tests PASS (4 ca mới).

## B02

Kiểm thử unit: mở tình huống, sinh túi, chuyển trạng thái/vị trí, khôi phục, chống lặp, va chạm và save cũ. Playwright thêm hai luồng × desktop/mobile: click/touch vào thực thể trên cảnh phối cảnh, khôi phục giữa tình huống và xóa thực thể; chế độ isometric đi/ra/vào cổng và giữ trạng thái; kiểm tra 375 px và giảm chuyển động. Thiết bị thật: UNVERIFIED.
