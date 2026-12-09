# B01 – Nhân viên chợ
Bộ lõi xác định trước đường hợp lệ qua hai điểm, thực hiện chu kỳ làm việc → đi → nghỉ → quay lại. Khi thẻ thử trái cây xuất hiện, NPC tạm dừng để hướng dẫn. Sprite, bóng, điểm chạm và mục tiêu điều hướng cập nhật cùng vị trí mà không tạo lại mỗi khung hình. NPC không chặn lối đi và đứng yên khi người chơi đang tới nói chuyện. Nội dung nói do game định nghĩa, không gọi AI.

## B02 – Giữ lịch khi tải lại

Chỉ lưu thời gian trong vòng lặp và số mili giây phản ứng còn lại, kèm chữ ký cấu hình để không nhận snapshot cũ sai đường. Khi khởi tạo lại, tính lại tọa độ từ lịch thay vì tin tọa độ ghi tùy ý. Nếu thẻ thử vị không còn, bỏ phản ứng cũ nhưng giữ vị trí. Lưu mỗi 2,5 giây chơi và trước khi chuyển khu hoặc ẩn trang; tab cũ không ghi đè dữ liệu tab khác.
