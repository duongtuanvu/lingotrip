# I01-B01 · Chính sách đồng hồ Life

Một nguồn dữ liệu duy nhất: `LifeClock.elapsedMinutes` của Phase G. Bộ tính mới tách phần thời gian đang chơi ra khỏi việc ghi bản lưu. Ba mức thử nghiệm là 5, 10 hoặc 20 phút game mỗi phút chơi chủ động. Chỉ cộng phút sau các mẫu đơn điệu liên tiếp. Không bù thời gian đóng game hoặc treo máy. Phiên không đủ điều kiện, đổi lượt, đồng hồ đi lùi hoặc khoảng trống lớn hơn 2 giây đều đặt lại điểm mốc. Số dư dưới một phút chỉ giữ trong bộ nhớ, không tạo khóa lưu mới.

Buổi trong ngày được suy từ cùng đồng hồ ở 06:00, 11:00, 14:00, 18:00, 21:00. Batch này **chỉ** là hàm và test, chưa đổi hành vi người chơi, ánh sáng hay lịch ca. B02 nối vòng đời foreground và ghi có điều kiện; B03 nối ánh sáng thử nghiệm. Vẫn giữ Travel, London, các luồng nghề cũ và từng khóa lưu.

Kiểm thử: ba tốc độ với nhiều cách chia mẫu; nghỉ/chuyển lượt; đổi tốc độ không tính ngược; dữ liệu sai, ngủ máy, giới hạn số nguyên; biên ngày-tuần và các buổi. Thêm Node và lint/format phạm vi, không chạy lại toàn bộ main.
