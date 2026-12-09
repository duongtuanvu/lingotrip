# UX08-B18 · Sân Cố Cung

Mở `/?palace=layered` để trải nghiệm sân Cố Cung dựng theo phối cảnh
2.5D. Bố cục lấy lối giữa lát đá và cổng mái ngói vàng làm trục; gian
trưng bày, tủ kính, quầy vé và quầy lưu niệm nằm hai bên. Cột cổng, đế
đèn, bệ trưng bày và bóng tiếp đất dùng cùng hệ tọa độ với sàn. Đây là
bố cục cách điệu phục vụ trải nghiệm học, không phải bản khảo sát kiến
trúc Cố Cung.

Giữ nguyên các định danh có sẵn, Hứa Lan, điểm học và đích về Bắc Hải.
Vào từ Bắc Hải sẽ xuất hiện bên trong cổng nếu bật bản thử. Bản cũ vẫn
dùng được khi không có tham số; vị trí lưu hợp lệ giữ nguyên, vị trí cũ
nay vướng vật cản được đưa về điểm có thể đi lại. Không đổi nội dung học,
sơ đồ dữ liệu hoặc cấu hình môi trường.

## Kiểm thử tại chỗ

- Build/typecheck PASS; 195/195 unit test PASS. Các ca mới kiểm tra mọi điểm
  học có đường đến, va chạm công trình, vị trí vào từ Bắc Hải và save cũ/mới.
- Chromium 4/4 PASS: hai trục di chuyển, chạm Hứa Lan và tủ kính, vào từ
  Bắc Hải, tải lại và chạm cột cổng để về Bắc Hải. Browser dùng nội dung
  đóng gói; không dùng kết quả này để xác nhận API nội dung.
- 375 px là viewport mô phỏng. Chưa xác nhận trên điện thoại thật hay production.

[Ảnh desktop](evidence/desktop-palace-courtyard.jpg) ·
[Ảnh 375 px](evidence/375-palace-courtyard.jpg)

Rechecked on `17be07f` (Hutong default): local build/typecheck and six Chromium scenarios passed across desktop and 375px. Both physical gates connect when both previews are enabled. An initial replay interacted before the Beihai canvas was ready; the final suite explicitly waits for that renderer. 197 unit tests and lint had passed on the integration branch. No physical iPhone or production test.
