# H15 · Ca kiểm tra nhãn tại nhà máy

Nhân viên nhà máy trong Life ở Bắc Kinh có ca thực hành từ 08:00 tới trước 12:00, thứ Hai đến thứ Sáu theo đồng hồ trong game. Phòng thực hành nối với phố Đông Thành bằng cửa hai chiều. London và Travel không có vai trò hay cửa này.

1. Gặp quản ca Lâm để nhận yêu cầu.
2. Đến bàn kiểm tra và đọc chữ trên từng nhãn. Ba nhãn ghi **红色** (đỏ), một nhãn ghi **蓝色** (xanh dương). Vị trí thùng sai thay đổi theo ngày. Người chơi dựa vào chữ chứ không phải màu của thùng.
3. Quay lại Lâm để báo đã kiểm tra bao nhiêu thùng, thùng nào sai và vì sao. Báo sai được sửa; báo đúng mở hai cách diễn đạt tiếng Trung. Không báo cáo hai lần trong cùng ca.

Tiến độ từng thùng và báo cáo lưu cục bộ, có khóa chống ghi đè khi mở nhiều tab. Không vận hành máy thật, ghi tiền công, thay kho, hay đổi Travel.

## Kiểm thử

- Nền đã merge #314: TypeScript, build Vite, schema và gói offline đạt.
- 19 Node qua logic/đường đi/lưu nhà máy và hồi quy ca văn phòng. 4 Playwright Chromium desktop và 375 px/DPR3: đăng ký nghề, gặp Lâm, tra bốn mẫu, tải lại giữa chừng, báo sai rồi đúng; thử cả cửa thật từ Đông Thành và trở lại đúng vị trí.
- Lần đầu điểm thử bước vào vướng dấu chân bàn; lộ trình kiểm thử chuyển sang giữa lối đi. Paving ngoài cửa được mở đủ rộng cho đường từ vỉa hè qua điểm đứng. Không nới ngưỡng test, không thử thiết bị vật lý hay deploy.
