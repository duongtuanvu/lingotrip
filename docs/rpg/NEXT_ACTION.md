# Điểm nối phiên

1. Kiểm tra latest main và PR mở. RPG05-B02 (#48) đã merge ở `1385c86`; B03 (#49) ở `bc0153a`. Giữ workflow và quyền nhánh; chỉ cần test local đạt, không chờ GitHub Actions theo chỉ định người dùng ngày 08/12/2026.
2. Xác minh và merge `feature/rpg05-b04-market-conversation-quest` sau khi các suite local đều đạt. B04 nối kịch bản hội thoại thực; không công bố đủ 100 biến thể.
3. Tách batch sau từ main: giao dịch mua thật hoặc thử thách bằng học liệu đã xác minh, rồi mở pool những nhiệm vụ có đường thắng khác nhau. Không đếm đổi màu/số lượng như cơ chế mới. RPG06 chỉ sau khi nghiệm thu RPG05.
