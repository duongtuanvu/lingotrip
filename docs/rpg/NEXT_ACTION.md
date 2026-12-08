# Điểm nối phiên

1. Kiểm tra main, PR đang mở và `docs/rpg/PROGRESS.md`. RPG00 (#38) đã vào main tại `d206e24`; hồi quy 375 px (#37) ở commit merge `4e1fcb7`, CI PR #37 xanh.
2. Xác minh CI của `feature/rpg01-b01-entity-registry`, merge nếu được phép và tất cả check đạt. Test B01 là model; chưa đóng RPG01.
3. Sau merge tách `feature/rpg01-b02-phaser-entities` từ main mới: thêm adapter Phaser phối cảnh/isometric, registry là cùng mối cho sprite/bóng/hitbox/collision/Nearby. Đừng giữ tham chiếu path cũ khi NPC dời/xóa; kiểm tra vị trí người chơi và cổng khi spawn vật cản.
4. Test trong cảnh không chuyển map: spawn → move → tap → despawn; kiểm tra cleanup scene, reload snapshot, keyboard, giảm chuyển động và 375 px. Cập nhật mốc rồi tiếp tục sau khi đã merge.
