# I02-B01 · Lịch theo phút game cho hai NPC thử nghiệm

Lý Mai và quản ca Lâm dùng cùng phút game v1 và lịch vai trò của Life. Từ dữ liệu đó, bộ đọc phân biệt trước ca, trong ca, nghỉ trưa, sau ca và ngày nghỉ; trả về ca hiện tại hoặc ca kế tiếp. Không tạo đồng hồ, lịch chung, bản lưu hay NPC thứ hai. Không đổi vị trí hoặc cấm người chơi gặp nhân vật khi lịch đổi. Quy tắc giờ riêng của từng nhiệm vụ tiếp tục do nghiệp vụ hiện có quyết định.

Chỉ nhận đúng route, điểm đến, bản đồ và ID NPC của Life Bắc Kinh. Dữ liệu giờ hỏng giữ khả năng tương tác cũ và không tự suy ra lịch. B02 nối lịch vào UI bản thử. Di chuyển, đường đi và việc render đúng một NPC thuộc I03, không được tính đã làm trong bản này.

Ứng viên từ `028631c`: 4 test Node theo giờ ranh giới, ngày nghỉ/cuối tuần, khôi phục xác định và cách ly scope/lỗi; kiểu dữ liệu và lint/format. Không có runtime UI hoặc dữ liệu cần chuyển đổi ở batch này.
