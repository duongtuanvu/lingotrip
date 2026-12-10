# Phase G06 · Lưu ví Life Bắc Kinh

Ví Life Bắc Kinh có nơi lưu riêng trên thiết bị và dùng chung giữa các map Bắc Kinh. Không đọc đồng nào từ ví Travel. Việc đọc không tạo bản ghi; khi khởi tạo theo yêu cầu, số dư là 0 fen. London chưa được hỗ trợ, không chạm dữ liệu lưu.

Một thay đổi ví được ghi trong khóa của trình duyệt, chỉ từ phiên bản vừa đọc và qua bộ tính lương/chi G05. Khóa không khả dụng, dữ liệu hỏng, bản ghi đời mới, số dư không đủ và giao dịch trùng đều không làm đổi tiền. Không nối với tiền thật.

Chưa tự tạo ví hay trả tiền trong giao diện. G07 mở ví và thử hành động nhận/chi trong ngữ cảnh gameplay có điều kiện; không cấp tiền khi người dùng chỉ mở màn hình.

Kiểm thử local: 10 Node cho phép tính ví và lưu ví, TypeScript, lint/format theo phạm vi đều đạt. Bao gồm thử đọc thụ động, không chạm bản Travel, khóa, bản lưu hỏng, ghi cũ, lương áp dụng một lần, chi thấu chi và thanh toán trùng.
