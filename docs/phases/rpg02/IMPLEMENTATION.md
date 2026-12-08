# RPG02-B01: Kho đồ thuần TypeScript

- Catalog riêng cho đồ đi đường, đồ nhiệm vụ, sưu tầm, đồ ăn/uống; asset ID không tải mạng. Hộ chiếu và túi hành lý là vật mở đầu đã bảo vệ.
- Stack có số lượng nguyên; mỗi đồ riêng có ID và một chủ sở hữu. Các lệnh gồm chuyển từ đất/người/NPC, mua/bán, dùng, cấp vật phẩm và cộng ví. Người sở hữu và khoản tiền kiểm trước khi ghi. Giá đơn lệnh lấy từ nghiệp vụ tin cậy, không lấy từ field tự nhập.
- Ví Beijing lưu số nguyên fen; sao đúng CNY từ profile v1, giữ hộ chiếu/túi. London không mang số dư/phần thưởng từ Beijing. Hồ sơ và các khóa lưu học hiện hữu không bị ghi đè.
- Kiểm tra và áp dụng trên bản sao; nếu thất bại không đổi tiền, đồ hay hàng đợi. Mọi ID hoàn thành được giữ, không xóa ID cũ để chấp nhận replay. Nhật ký tiền kiểm được số đầu, delta và số sau. Đây là tính nhất quán local, không phải hệ thống tiền thật hay chống gian lận server.
