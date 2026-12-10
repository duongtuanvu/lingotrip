# I02-B02 · Lịch NPC hiện trong game

Trong bản thử Life Bắc Kinh `life-clock=preview`, Văn phòng Đông Thành hiển thị lịch Lý Mai, phòng kiểm tra nhãn hiển thị lịch quản ca Lâm. Khi qua 12:00 theo đồng hồ v1, người chơi thấy ca sáng vừa kết thúc, giờ nghỉ trưa và lần làm tiếp theo. Ngày nghỉ và giờ trước/sau ca dùng cùng lịch vai trò. Không có bản đồng hồ khác hay lịch ngoài game.

Lịch là hướng dẫn, không khóa hội thoại hoặc sửa nhiệm vụ đã lưu. Hai NPC vẫn ở vị trí cũ để người chơi tới gặp; di chuyển sẽ thực hiện ở I03 để hình ảnh và vùng tương tác đi cùng nhau. Bản mặc định, Travel và London không đổi. Nếu đồng hồ hỏng, chỉ báo chưa đọc được lịch và giữ dữ liệu nguyên trạng.

Kiểm thử thực tế trong trình duyệt: gặp Lý Mai/quản ca ở hai khu, xác nhận chờ qua 12:00, xem lịch nghỉ và ca kế tiếp, tải lại đúng giờ. Xác minh vẫn mở được điểm tương tác nghề đã có, bản mặc định không thêm lịch và bản lưu lỗi không bị ghi đè. 24 test Node phạm vi đồng hồ/lịch; 6 Chromium desktop và 375 px giả lập; build/type/lint/format. Chưa thử trên điện thoại thật hay sản xuất.
