# Điểm nối phiên

1. Kiểm tra latest main và PR mở. RPG05-B02 (#48) đã merge ở `1385c86` sau khi test local đạt. Với LingoTrip, không chờ GitHub Actions do giới hạn billing theo chỉ định người dùng; giữ workflow, không vượt bảo vệ nhánh.
2. Test chính xác nhánh `feature/rpg05-b03-market-quest-mechanisms`, merge nếu các test local đạt và quyền hợp lệ. B03 có nhiệm vụ nhặt và giao đúng túi giấy dựa trên giao dịch thật trong chợ.
3. Tách batch tiếp theo từ main mới. Nối thử thách bằng học liệu đã xác minh, sau đó UI mua hàng và các archetype còn lại; đánh giá đường chơi/hủy/restore/thưởng/câu chữ trước khi tính biến thể. Chưa đạt 100 biến thể.
