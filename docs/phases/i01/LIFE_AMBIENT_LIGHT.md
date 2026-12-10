# I01-B03 · Ánh sáng ngày và đêm trong bản thử Life

Dùng cùng phút game v1: ban ngày giữ màu gốc; từ 18:00 ánh sáng dịu hơn, từ 21:00 tối hơn. Ánh sáng chỉ áp dụng Life Bắc Kinh khi mở `life-clock=preview`. Không đổi default, Travel hay London; không coi đồng hồ hỏng là ban đêm hoặc viết lấp dữ liệu.

Cảnh Phaser chỉ dùng một lớp màu đặt dưới các nhãn tương tác và không thu sự kiện chuột/chạm. Không tính pha giờ theo từng khung hình, không thêm bộ lọc hay hiệu ứng chuyển động. Đổi khu vực hoặc tải lại lấy đúng pha đồng hồ đã có.

Ứng viên từ `21ed0de`: 18 test Node (có 2 test palette và phạm vi chiếu); 4 ca Chromium desktop và mobile 375 px giả lập. So ảnh pixel sàn phòng làm việc trước và sau bước chờ 20:59 → 21:14, xác minh màu vẫn đúng sau tải lại, vùng tương tác Lý Mai vẫn bấm được và bản lưu hỏng không bị sửa. Build/type/lint/format theo phạm vi. Chưa kiểm thử điện thoại thật hoặc triển khai.
