# Điểm nối phiên

1. Kiểm tra latest main và PR mở. RPG03-B02 (#44) đã merge tại `ad71ace` sau CI xanh.
2. Kiểm tra CI exact head và merge `feature/rpg04-b01-event-runtime` khi đủ điều kiện. Engine đã chạy định nghĩa trong test, chưa có adapter gameplay.
3. Sau merge tách `feature/rpg04-b02-market-event-adapter` từ latest main. Kết nối bus tới một event ở chợ và áp effect qua registry/inventory, theo map và phiên. Mỗi receipt có ID ổn định, chống phát thưởng lại; cleanup trả lại trạng thái khi rời map, cancel/reload đúng.
4. Test điều kiện không ngắt hội thoại/assessment, một nhánh thành công và đường bỏ qua, trực quan desktop/375 px. Ghi hồ sơ và sang RPG05 khi RPG04 nghiệm thu.
