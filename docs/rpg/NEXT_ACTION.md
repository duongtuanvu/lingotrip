# Điểm nối phiên

1. Kiểm tra latest main, PR mở và `docs/rpg/PROGRESS.md`. RPG04-B02 (#46) đã merge ở `8b59a9d`, pilot thẻ thử trái cây đã qua CI.
2. Xác minh CI exact head rồi merge `feature/rpg05-b01-quest-archetypes`. Chưa báo hoàn thành RPG05: core có bốn cơ chế, không phải 100 biến thể playable.
3. Tách `feature/rpg05-b02-market-quest-content` từ main sau merge. Dùng actor/đồ/đường và bài tập đúng scope, nối publisher/bus, event và inventory. Cần tách nguồn dữ liệu tác giả, quyền dùng và kiểm tra câu chữ; không hiện nhãn nội bộ cho người học.
4. Đảm bảo một biến thể có đường thắng, hủy, resume và thưởng đúng một lần trên cảnh chợ. Mở rộng archetype sau khi thử cả desktop/mobile; đếm biến thể có kiểm chứng, không đếm đổi chi tiết trang trí.
