# I01-B05 · Nghiệm thu kỹ thuật bản thử đồng hồ Life

- Mở bản thử bằng `life-clock=preview` trong Life Bắc Kinh. Không tự bật ngay khi mở trang; không đổi mặc định, Travel hoặc London.
- Lượt chạy sử dụng đồng hồ v1, không tạo tiến độ khi rời game. Bảng nghề và thao tác đọc tạm dừng; không cộng bù. Mốc tan ca có cảnh báo và người chơi quyết định.
- Kiểm thử tranh chấp bằng Web Locks thật: tab thứ hai nắm đúng khóa foreground, bản thử không ghi trong thời gian đó; sau khi thả, bản thử có thể ghi và nhả khóa khi dừng. Headless Chromium có thể báo nhiều tab cùng có tiêu điểm, nên ca này không tuyên bố đã xác minh thao tác chuyển cửa sổ của thiết bị thật.
- Sau khi Service Worker thực sự điều khiển trang, tắt mạng và tải lại từ Service Worker; giờ không chạy khi bản thử chưa bật, rồi có thể tiến và lưu cục bộ. Tải lại vẫn giữ lựa chọn đã lưu và không sửa hồ sơ, ví hoặc tiến độ Travel.
- Đã đo ảnh ghi từ canvas thật khi chuyển chiều → đêm trong cùng khu, sau tải lại và tương tác trên map. Không dùng ảnh concept.

Điều kiện đạt kỹ thuật trong bản thử để sang I02, không phải nghiệm thu production. Còn kiểm tra thiết bị thật, WebKit Linux đang thiếu thư viện, và quyết định bật mặc định. Sự kiện động, giờ hoạt động từng địa điểm và hành vi NPC thuộc các batch sau.

Kết quả trên runtime `e1ea285`: 4 ca Chromium desktop/375 px giả lập ở B05, 8 ca ánh sáng/biên ca trên cùng runtime thử nghiệm trước đó và 22 test Node trong phạm vi. B02 có thêm 6 ca tại mốc ghép đồng hồ, gồm hồi quy tuyến văn phòng khi bản thử tắt. B05 chỉ thêm test và tài liệu.
