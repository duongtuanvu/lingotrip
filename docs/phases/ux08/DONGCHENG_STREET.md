# UX08-B13 · Phố Đông Thành

Mở `/?dongcheng=layered` để thử bố cục mới. Không có tham số, Đông Thành vẫn
dùng bản cũ. Bố cục thử nghiệm có hai vỉa hè lát gạch nối nhau qua vạch sang
đường; phần lòng đường dành cho xe không phải vùng di chuyển. Nhà cao tầng,
mái kính khách sạn, cửa hàng, cầu thang metro, nhà chờ xe buýt, hộp thư và cụm
đèn tín hiệu cùng dùng hệ tọa độ sàn. Chi tiết hình khối được dựng trực tiếp
trong game, không dùng hình nền tĩnh hoặc tài sản bên ngoài.

Giữ nguyên các định danh NPC, nội dung học và sáu đích đến. Khi quay lại phố,
nhân vật xuất hiện cạnh lối tương ứng thay vì luôn xuất hiện giữa bản đồ.
Điểm lưu cũ trùng công trình hoặc lòng đường được đưa về điểm có thể đi lại;
dữ liệu học không đổi. Không thay đổi Worker, D1 hoặc tài sản production.

## Kiểm thử

- Unit kiểm tra các định danh, mọi điểm tương tác có thể tới được, va chạm tại
  cửa, đường vòng qua vạch sang đường và vị trí trở về từ cả sáu bản đồ.
- Chromium kiểm tra bấm/chạm vào cửa khách sạn, cửa hàng, ga tàu và đi qua vạch
  sang đường. Kiểm tra 375 px là mô phỏng, không phải điện thoại thật.
- Chưa xác nhận production hoặc nghiệm thu toàn bộ các bản đồ.

Kết quả Chromium tích hợp: 12/12 trên desktop và 375 px (8 ca Đông Thành, 4 ca Hutong).
Bản kiểm tra ban đầu phát hiện sprite cửa hàng bị lệch lên khỏi mặt sàn do
thừa hưởng điểm neo từ renderer cũ. Bản sửa giữ điểm neo của renderer mới;
cùng thao tác bấm/chạm trực tiếp vào cửa chạy thành công trên cả hai viewport.

- [Ảnh trong game, desktop](evidence/desktop-dongcheng.jpg)
- [Ảnh trong game, 375 px mô phỏng](evidence/375-dongcheng.jpg)
