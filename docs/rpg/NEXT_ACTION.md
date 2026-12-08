# Điểm nối phiên

1. Kiểm tra latest main, các PR mở và `docs/rpg/PROGRESS.md`. PR #40 đã merge sau Actions xanh, main xác minh `fe2b2e6`; thử được NPC/túi giấy ở chợ.
2. Xác minh CI của `feature/rpg02-b01-inventory-core`, tự merge khi tất cả kiểm thử đạt và không đổi head. B01 model không thay UI.
3. Tách `feature/rpg02-b02-inventory-pickup-ui` trực tiếp từ main mới: lưu inventory per experience, ánh xạ Tiểu Hà runtime vào owner do engine xác minh, nối pilot nhặt túi → hiện trong túi đồ → trả NPC, dùng ID giao dịch ổn định. Không ghi đè profile/sổ từ; thử reload, 375 px, đổi hành trình và nhặt lại.
4. Khi đã nghiệm thu RPG02 và merge, sang RPG03 event bus; không tạo nhánh dựa trên feature.
