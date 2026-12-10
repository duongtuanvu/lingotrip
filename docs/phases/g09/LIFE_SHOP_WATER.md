# Phase G09 · Mua nước trong Life Bắc Kinh

Ở cửa hàng tiện lợi Bắc Kinh, chọn một chai nước (kệ nước hoặc tủ lạnh), sau đó đến máy thanh toán. Màn xác nhận hiển thị giá 3,00 CNY mô phỏng và mẫu câu tiếng Trung hỏi giá. Chỉ nhấn **Xác nhận mua 1 chai nước** mới thanh toán; không quét QR thật, không gọi dịch vụ bên ngoài.

Một giao dịch thành công ghi đồng thời khoản chi và một chai nước vào túi Life. Mã đơn cố định trong lúc xác nhận, tái thử không trừ lần hai. Mua tiếp cần quay lại kệ và chọn đơn mới. Kiểm số dư, tồn 12 chai ban đầu và khóa lưu trước khi ghi; lỗi hoặc thiếu tiền không trừ số dư, không thêm chai và không đổi tồn. Khi đóng hoặc tải lại, lượt chọn chưa thanh toán không tự mua. Biên nhận đọc từ sổ đã lưu. Travel và London không đổi.

Build `index-Bchs3xXj.js`, TypeScript, lint theo phạm vi, 16 Node và 4 Chromium desktop/375 px đều đạt. Browser thử bấm/chạm kệ, đi tới máy thanh toán, chưa xác nhận không trừ tiền, mua được nước, lưu sau tải lại, mở lại không có đơn và thiếu tiền không đổi dữ liệu. Kiểm thiết bị thật chưa thực hiện.
