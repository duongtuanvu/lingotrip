# J01-B03B · Tỏi dùng chung sổ ví Life

Giỏ có tỏi dùng mã v3. Lần mua hợp lệ đầu tiên có thể cấp tối đa 16 củ ở Tôn Mỹ theo số tồn mô phỏng. Các món chuối, cà chua và gạo dùng chung phần hàng đã cấp của v1/v2, không cấp lại để lách hết hàng. Kiểm tra nguyên tử trước khi ghi, một giá tổng bằng fen và một lần ghi dưới khóa ví hiện có. Mã giỏ, chuỗi chuyển từng món và bút toán trừ thực tế phải khớp trước khi xác minh biên nhận.

Hai củ tỏi và 500 g gạo trừ 640 fen đúng một lần. Thử lại cùng mã chỉ đọc biên nhận lịch sử; không đổi dữ liệu Travel, tiền công hoặc G09. Batch này chưa nối nút chọn tỏi vào UI. Chưa có đồ họa trứng/thịt trong bản chơi và không triển khai production.

Kiểm thử: 47 Node theo phạm vi, build/typecheck/ESLint/Prettier; hai Chromium desktop và 375 px hồi quy mua giỏ v2 qua quầy thật trên build mới. V3 được kiểm thử ở sổ ví, không tuyên bố đã test mua tỏi qua giao diện.
