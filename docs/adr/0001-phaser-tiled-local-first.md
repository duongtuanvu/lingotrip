# ADR 0001: Phaser 3 + Tiled, guest local-first

Chọn Phaser 3.90 Canvas để hỗ trợ game isometric mà không phụ thuộc WebGL cho P0. Collision dùng logic mặt phẳng vì sprite và vật cản isometric không trùng hitbox màn hình. React giữ UI và accessibility ngoài canvas. PWA và guest local không cần khóa. Rủi ro: bundle nặng, tối ưu sprite và vùng vẽ ở P6 trước khi đổi stack. Khi cần Phaser major mới, giữ hành vi qua E2E trước khi nâng.
