# RPG02-B01: Kho đồ thuần TypeScript

- Catalog riêng cho đồ đi đường, đồ nhiệm vụ, sưu tầm, đồ ăn/uống; asset ID không tải mạng. Hộ chiếu và túi hành lý là vật mở đầu đã bảo vệ.
- Stack có số lượng nguyên; mỗi đồ riêng có ID và một chủ sở hữu. Các lệnh gồm chuyển từ đất/người/NPC, mua/bán, dùng, cấp vật phẩm và cộng ví. Người sở hữu và khoản tiền kiểm trước khi ghi. Giá đơn lệnh lấy từ nghiệp vụ tin cậy, không lấy từ field tự nhập.
- Ví Beijing lưu số nguyên fen; sao đúng CNY từ profile v1, giữ hộ chiếu/túi. London không mang số dư/phần thưởng từ Beijing. Hồ sơ và các khóa lưu học hiện hữu không bị ghi đè.
- Kiểm tra và áp dụng trên bản sao; nếu thất bại không đổi tiền, đồ hay hàng đợi. Mọi ID hoàn thành được giữ, không xóa ID cũ để chấp nhận replay. Nhật ký tiền kiểm được số đầu, delta và số sau. Đây là tính nhất quán local, không phải hệ thống tiền thật hay chống gian lận server.

## B02 — Hành lý có vật phẩm thật

Túi giấy đi qua ba chủ: điểm nhặt trong chợ → người chơi → Tiểu Hà. Vòng đời trong Phaser chỉ thay bước sau khi giao dịch kho đồ thành công; hai phần trạng thái lưu chung trong một record phiên bản 1, tách khóa Bắc Kinh/London. Cùng ID giao dịch cố định ngăn xử lý hai lần. Tải lại giữa chừng cho thấy túi vẫn ở đúng chủ. Đọc được checkpoint pilot cũ và số dư profile v1 mà không xóa các khóa cũ. Khi storage bị khóa/hỏng, hiển thị trạng thái chỉ lưu trong phiên và không ghi đè dữ liệu hỏng hoặc trạng thái đã thấy từ tab khác.

Panel Hành lý giữ hộ chiếu, túi mở đầu và ví; bổ sung ảnh, tên, loại và số lượng vật phẩm thực tế. Trên luồng chính, người chơi chạm vật thể để nhặt, vào Hành lý xem túi và chạm Tiểu Hà để trả. Không có giao dịch tiền thật, dữ liệu server hoặc AI.
