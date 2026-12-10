# J01-B01B · Tồn kho và giao dịch chuối mô phỏng

Quả chuối dùng cùng hệ thống túi và sổ ví Life Bắc Kinh. Lần mua hợp lệ đầu tiên tạo tám quả tại sạp theo chính sách mô phỏng; không tạo tồn khi thiếu tiền, giỏ quá số lượng hoặc xác nhận thất bại. Khi hết hàng không tự cấp lại. Giá lấy từ [báo giá đã xác thực](BANANA_QUOTE.md), tính bằng fen nguyên.

Tính một kết quả nguyên tử trong bộ nhớ: chuyển đúng số quả sang người chơi và chỉ trừ một giao dịch đúng tổng tiền. Khi có tiền vừa đủ, số dư về 0; giỏ cũ, giỏ sửa, lần mua trùng hoặc thiếu dung lượng đều không ghi kho/ví. Biên nhận lấy mã giỏ và dòng trừ tiền thật từ lịch sử, nên nhận diện được sau khi có thêm giao dịch. Không đổi dữ liệu G09 hoặc Travel.

Batch này chỉ thêm SKU và quy tắc tính. Chưa được gọi từ UI, không tự ghi localStorage, không có hình ảnh chức năng thanh toán mới và không có thanh toán ngoài đời. Batch B01C phải nối cùng khóa ví hiện tại, đọc lại dữ liệu và vị trí sống trong khóa, ghi thành công đúng một lần.
