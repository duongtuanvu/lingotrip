# J01-B01C · Xác nhận mua trong khóa ví Life

Lệnh mua thực phẩm dùng cùng khóa ví với G09, thuê phòng và tiền công. Khóa xong mới đọc lại trạng thái ví và kiểm tra người chơi trong đúng phiên cảnh chợ đang hoạt động. Dùng vị trí người chơi và Tôn Mỹ thực; từ chối nếu đổi cảnh, đang đi, NPC ẩn/không duy nhất hoặc đứng sai phía quầy. Không xác nhận từ tên nút hoặc tọa độ trong save tab khác.

Một lượt hợp lệ ghi toàn bộ kết quả một lần. Thử xác nhận lại đúng mã đã mua chỉ trả biên nhận xác minh được từ ví; không trừ lần thứ hai. G09 thắng khóa trước làm báo giá cũ bị từ chối. Giỏ giả, tình huống lỗi hoặc thiếu khóa không ghi. Không kết nối tiền ngoài game, không có mặc định UI gọi lệnh mua.

Kiểm thử có hai luồng chờ cùng một khóa mô phỏng để xác minh một lần ghi, và thay đổi cảnh lúc chờ. Thử nghiệm riêng trên trình duyệt xác nhận hai cửa sổ cùng origin xếp đúng thứ tự dưới Web Locks trên desktop và 375 px; không gửi yêu cầu mua trong thử nghiệm này. Bài end-to-end với giỏ và thị trường thật thuộc batch B01D.
