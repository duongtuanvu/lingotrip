# I10-B04A · Quy tắc lỡ chuyến mô phỏng ở Đông Trực Môn

Người chơi phải tự ghim một chuyến trên bảng giờ mô phỏng của ga trong bản thử Life. Nếu ở lại sân ga và giờ đã qua, có thể hỏi nhân viên Hà về chuyến tiếp theo. Không báo lỡ khi chưa ghim, vào đúng phút tàu chạy hoặc đã đi qua một lối rời sân ga. Mốc giờ hỏi lại lấy từ bảng giờ hiện hành; nếu giờ thay đổi giữa lúc xem và xác nhận, lựa chọn cũ không ghi đè mốc mới. Sau chuyến cuối 23:00, dữ liệu thử chuyển sang 06:00 ngày sau.

Vòng đời hỏi nhân viên, kiểm tra câu trả lời và kết thúc dùng engine sự kiện RPG hiện có. Nội dung tiếng Trung có pinyin và bản dịch tiếng Việt. Không thu tiền, không tạo vé, không đổi quyền lên tàu, không lấy giờ thật hay ghi dữ liệu Travel.

B04A chỉ có luật/lời thoại; B04B mới tích hợp bảng và nhân viên thật, lưu phiên, đóng khi rời ga và kiểm thử trình duyệt. Chưa là tính năng phát hành.

Kiểm thử cục bộ: 8 Node gồm luật mới, khôi phục vòng đời, giờ cuối qua ngày mới và hồi quy bảng giờ ga; typecheck, ESLint, Prettier, validate nội dung đạt.
