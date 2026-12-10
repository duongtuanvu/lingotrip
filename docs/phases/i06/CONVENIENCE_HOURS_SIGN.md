# I06-B02 · Biển giờ mở cửa ở Đông Thành

Biển Mở cửa/Đóng cửa đặt cạnh đúng cửa hàng trong cảnh. Khi người chơi đến gần, bảng nhỏ dễ đọc hiển thị giờ và lần mở tiếp theo; không chắn điểm chạm và không đẩy canvas. Lịch đón khách là giờ mẫu trong game, không phải giờ thực. Không khóa khách trong hoặc ngoài ở batch này. Dữ liệu lỗi hoặc trường hợp ngoài bản thử không được dùng để cản lối.

4 Chromium desktop/375px mô phỏng: bản mặc định không hiện bảng; chờ từ 07:45 tới 08:00 cập nhật bảng và vào qua cửa thật; chờ tới 20:00, tải lại bên trong, đi ra rồi vào lại qua cửa thật, clock/hồ sơ/ví/Travel giữ nguyên ngoài thao tác đã chọn. Lấy đúng điểm chạm do renderer tạo, không gọi sự kiện nhập vai giả. Build, lint, format; chưa nghiệm thu trên máy thật hoặc production.
