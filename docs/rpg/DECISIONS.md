# Quyết định kiến trúc

| ID | Quyết định | Lý do / giới hạn |
| --- | --- | --- |
| D01 | Zero generative AI runtime; seeded rules và authored content. | Kiểm thử tái lập, chơi offline, không có khóa API. |
| D02 | Tiled bất biến, lớp phủ động theo world và experience. | Không làm hỏng cổng, save, map hoặc scope locale cũ. |
| D03 | Giữ save v1; chỉ bổ sung migration có fixture. | Không viết đè notebook/SRS của Bắc Kinh hoặc London. |
| D04 | Mọi action/event là dữ liệu có schema và xử lý hữu hạn. | Không eval, không chạy lệnh từ data; giảm loop và giao dịch trùng. |
| D05 | Lát cắt chợ dùng engine sản phẩm, giới hạn phạm vi từng batch. | Giảm rủi ro làm xong framework nhưng chưa có gameplay. |
| D06 | Không tái lập Language Quality Gate chặn CI; giữ schema, test tính đúng và audit. | Tách chất lượng sư phạm/nội dung khỏi quy trình phát hành kỹ thuật đã loại bỏ. |
| D07 | Tách PR từ main đã xác minh, không stack nhánh; Test local đạt và quyền merge hợp lệ là điều kiện hiện hành; không chờ Actions theo chỉ định 08/12/2026. | Tiếp tục tự động khi có đủ quyền; không biến merge thành deploy production. |
| D08 | Baseline và kiểm tra Cố Cung đi hai PR riêng, không sao chép nội dung PR #37 vào batch audit. | Thay đổi test ngoài baseline đã có chủ sở hữu; RPG01 phải chờ cả docs lẫn baseline xanh. |
