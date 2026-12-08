# Điểm nối phiên

1. Kiểm tra latest main, các PR mở và `docs/rpg/PROGRESS.md`. RPG02-B02 (#42) đã vào main `9ecdd0a`; luồng nhặt–giữ–giao ở chợ đã qua desktop và 375 px.
2. Xác minh CI exact head và merge `feature/rpg03-b01-typed-event-bus` nếu tất cả kiểm tra đạt. Chưa coi bus đã dùng trong gameplay.
3. Tách `feature/rpg03-b02-gameplay-event-bridges` từ latest main sau merge. Kết nối publisher thực tế từ portal/nhặt–trả túi/quest, action ID ổn định; snapshot chỉ đọc world/player/learning theo phiên và locale. Không phát mỗi frame; không đưa nội dung câu trả lời cá nhân vào event.
4. Test end-to-end hoặc integration thực với state cũ, switch locale, bản đồ và cleanup; lập kế hoạch RPG04 sau khi RPG03 đã merge.
