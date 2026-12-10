# I01-B02 · Bản thử đồng hồ chạy khi đang chơi

Chỉ mở bằng tham số `life-clock=preview` trong Life Bắc Kinh. Người chơi tự bấm **Chạy đồng hồ**; mặc định không chạy, kể cả khi tải lại. Có ba tốc độ 5/10/20 phút game trên một phút hoạt động. Khi đang đọc hội thoại, mở bảng nghề, tải cảnh, rời tiêu điểm hoặc ẩn tab, bộ tính bỏ điểm mốc cũ. Không tự chạy bù thời gian vắng mặt. Bấm **Tạm dừng đồng hồ** hoặc tiếp tục dùng **Chờ 15 phút** như trước.

Chỉ một tab được giữ quyền tính giờ foreground tại một thời điểm. Lượt tự chạy chỉ cộng vào bản lưu đồng hồ v1 sau kiểm tra thay đổi dưới khóa hiện có; trước khi thực sự ghi, kiểm tra lại tab, vùng chơi và trạng thái tạm dừng. Lỗi lưu, chỉnh từ tab khác và lần ghi quá chậm không được cộng lại. Không có bản lưu thời gian riêng, không sửa lịch ca, ví, phần thưởng, Travel hay London. Bản thử này chưa thay thế quy tắc cảnh báo khi chờ vượt ca; ánh sáng ngày/đêm ghép riêng trong B03.

Kiểm thử Node: bộ tính, bộ điều phối không tính bù, khóa đang chờ bị hủy đúng lúc và CAS giữ bản ghi cũ. Trên Chromium desktop và 375 px giả lập: opt-in, tiến giờ thật, vào hội thoại bằng thao tác trên bản đồ, tạm dừng và tải lại; hồi quy hành trình nghề văn phòng khi bản thử tắt.

Ứng viên từ `8a3eb0c`: 16 Node và 6 ca Chromium desktop/mobile 375 px giả lập, build/type/lint/format đúng phạm vi. Chưa kiểm thử trên điện thoại thật hoặc production.
