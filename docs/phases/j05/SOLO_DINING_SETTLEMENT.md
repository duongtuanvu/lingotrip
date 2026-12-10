# J05-B01A · Bữa solo, hóa đơn và ví Life

Dùng lại thực đơn và trình tự ăn của nhà hàng v7. Hóa đơn Life chỉ hoạt động trong nhà hàng Bắc Kinh, lưu riêng với ví Travel và hóa đơn v7. Người chơi phải ngồi đúng ghế; không thanh toán tự động và giá được tính từ món đã gọi trong thực đơn, không từ dữ liệu bấm nút.

Khóa lần lượt nhật ký nhà hàng và ví Life. Một lần mua ghi một khoản chi duy nhất, giữ nguyên quyền sở hữu vật phẩm và chỗ dành cho hồ sơ bếp. Khi đã trừ ví nhưng chưa ghi được hóa đơn, mở lại sẽ đối chiếu biên lai khớp cả ID và số tiền để hoàn tất mà không trừ lần nữa. Hóa đơn đã thanh toán nhưng không có khoản khớp được báo lỗi; không tự ghi bù.

Kiểm thử cục bộ: hai xác nhận cùng lúc, gián đoạn khi ghi sau khi đã trừ ví, thiếu tiền, ghế và số tiền sai, thao tác sai trình tự, ví Travel và bản lưu v7 không bị thay đổi. Chưa nối giao diện nhà hàng hoặc phát hành; kiểm chứng bằng chuột và chạm trong J05-B01B.

Kết quả: 16 Node theo phạm vi (10 ca nhà hàng, 6 ca khóa lưu căn hộ), TypeScript, ESLint và Prettier đều đạt.
