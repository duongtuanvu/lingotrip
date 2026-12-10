# I10-B02A · Lưu phiên thẻ chỉ đường

Thêm lớp phiên riêng cho Life Bắc Kinh. Mọi lần bắt đầu, tương tác và ghi nhận hiệu ứng dùng cùng khóa Web Locks và đọc lại giờ, NPC cùng vị trí người chơi sau khi giữ khóa. Nhật ký kiểm tra bằng engine trước khi dùng, từ chối bản sai/hỏng thay vì tự tạo lại. Lượt cũ không ghi lên một phiên mưa mới. Receipt và cleanup khôi phục theo cùng ID; không lưu trùng lần hoàn thành. Dữ liệu Travel, ví và hồ sơ không được ghi.

B02A là lớp lưu/khôi phục cục bộ đã kiểm thử độc lập. Chưa gắn vào Phaser, chưa hiển thị thẻ hoặc panel đọc trong game; B02B nối các hiệu ứng tạo/thu/dọn vào vật thể động thật.

Kiểm thử: 6 Node (trong đó 2 kiểm thử lớp phiên), typecheck, ESLint và Prettier đạt. Kiểm thử có đổi vị trí NPC ngay trước lúc nhận khóa, khôi phục rồi nhận receipt trùng, từ chối, bản lưu hỏng và không đụng Travel.
