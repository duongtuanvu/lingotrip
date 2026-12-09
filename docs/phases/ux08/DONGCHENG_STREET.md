# Phố Đông Thành · UX08-B13 và UX08-B21

## UX08-B13 · Bố cục thử nghiệm ban đầu

Ở batch B13, tham số `/?dongcheng=layered` bật bản thử; từ B21 bản 2.5D được
mở mặc định (xem phần dưới). Bố cục có hai vỉa hè lát gạch nối nhau qua vạch sang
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

## UX08-B21 · Phố Đông Thành mặc định

Phố Đông Thành nay dùng bố cục sân chơi 2.5D mặc định ở `/`. Liên kết
`/?dongcheng=layered` vẫn hoạt động; `/?dongcheng=legacy` chỉ chuyển riêng
Phố Đông Thành về phối cảnh cũ. Không thay đổi D1, nội dung học, ID các
điểm tương tác hoặc dữ liệu tiến độ. Save cũ có tọa độ vướng hình học
mới được đưa đến điểm có thể đi, không xóa hồ sơ.

Các ca bổ sung kiểm tra sáu lối đi bằng tương tác trực tiếp trên vật thể ở
phố, sau đó quay lại qua liên kết hành trình và kiểm tra tọa độ đích tương ứng.
Các ca phối cảnh cũ của khách sạn và cửa hàng tiếp tục kiểm tra hình học cũ
qua tham số `dongcheng=legacy`; ca kiểm tra ga tàu xác nhận hành khách trở
về đúng lối lên ga của phố mới.

Xác minh tại chỗ: build/typecheck, lint, 199 unit test và Worker/D1 local
(dry-run, không deploy) PASS. Chromium 16/16 PASS trên desktop và 375 px:
qua đường, bấm/chạm vào cả sáu lối, trở lại đúng vị trí, tải lại khi offline,
mở liên kết cũ và chuyển renderer. Chưa kiểm tra điện thoại thật hoặc production.

[Ảnh mặc định desktop](evidence/desktop-dongcheng-default.jpg) ·
[Ảnh mặc định 375 px](evidence/375-dongcheng-default.jpg)

Kiểm tra tương thích bổ sung: 8/8 ca desktop và 375 px đạt, gồm lối cũ
vào/ra khách sạn và cửa hàng, lối ga trả về đúng vỉa hè mới, và nhiệm vụ chỉ
đường cho Lý Văn qua ga Đông Trực Môn.

Kiểm thử hành trình dài phát hiện một lỗi mà ca bắt đầu sát cửa không thấy:
nhân vật đi tới đúng ngưỡng khách sạn nhưng không vào, vì trình xử lý cuối
đường đo khoảng cách đến tâm tòa nhà. Bản sửa chỉ áp dụng cho Đông Thành:
khi có điểm tiếp cận soạn sẵn, so vị trí với điểm ở cửa thay vì tâm hình
khối. Ca bấm vào cửa khách sạn nay bắt đầu từ vỉa hè để kiểm tra cả đoạn đi.

Sau bản sửa điểm tiếp cận: 4/4 ca Chromium PASS, gồm cả hành trình mười
khu Bắc Kinh và đoạn đi từ vỉa hè vào khách sạn, trên desktop và 375 px.

Latest integration at `fc41a3c`: build/typecheck, lint and 203 unit tests PASS; 6/6 Chromium cases on desktop/375px covering the whole ten-area route, walk from sidewalk to actual hotel door, and offline/legacy save.
