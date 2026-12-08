# Điểm nối phiên

1. Kiểm tra latest main và PR đang mở. RPG03-B02 (#44) ở `ad71ace`; RPG04-B01 (#45) ở `e0d498d`, đều sau CI xanh.
2. Xác minh CI và merge `feature/rpg04-b02-market-event-adapter`. Ca pilot thẻ thử trái cây phải chứng minh xuất hiện, chạm, khôi phục, cleanup và không mở bảng ngoài ý muốn.
3. Khi pilot đã vào main, tạo `feature/rpg05-b01-quest-archetypes` trực tiếp từ latest main. Bắt đầu các archetype có thể chơi từ nội dung/địa điểm/actor và template tương thích đã có, không gán tên/đổi số vào cùng một cơ chế rồi tính là đa dạng.
4. Xây trình kiểm tra reachable, đường thắng/tạm dừng/tiếp tục, ID thưởng ổn định, dùng nhiều seed. Đạt 100 biến thể có xác minh ở lát cắt chợ trước khi báo hoàn thành RPG05.
