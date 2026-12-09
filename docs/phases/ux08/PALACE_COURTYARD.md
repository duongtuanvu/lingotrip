# Sân Cố Cung · UX08-B18 và UX08-B24

## UX08-B18 · Bố cục thử nghiệm ban đầu

B18 giới thiệu sân Cố Cung 2.5D qua `/?palace=layered`. Bố cục lấy lối giữa lát đá và cổng mái ngói vàng làm trục; gian
trưng bày, tủ kính, quầy vé và quầy lưu niệm nằm hai bên. Cột cổng, đế
đèn, bệ trưng bày và bóng tiếp đất dùng cùng hệ tọa độ với sàn. Đây là
bố cục cách điệu phục vụ trải nghiệm học, không phải bản khảo sát kiến
trúc Cố Cung.

Giữ nguyên các định danh có sẵn, Hứa Lan, điểm học và đích về Bắc Hải.
Ở B18, người chơi vào từ Bắc Hải xuất hiện bên trong cổng khi bật bản thử.
Vị trí lưu hợp lệ giữ nguyên, vị trí cũ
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


## UX08-B24 · Sân Cố Cung mặc định

Cố Cung mở bố cục 2.5D theo mặc định. Liên kết đã chia sẻ
`/?palace=layered` vẫn hoạt động; `/?palace=legacy` chỉ chuyển riêng Cố Cung
về phối cảnh cũ. Người chơi từ Bắc Hải đến đúng vị trí bên trong cổng; chiều
về vẫn tôn trọng bố cục đang sử dụng của Bắc Hải. Giữ nguyên các định danh,
điểm học, NPC và tiến độ. Không cần migration hay thay đổi D1.

Build/typecheck, lint, 203/203 unit test và Worker/D1 local (gồm dry-run;
không deploy) PASS. Ca lưu offline dùng tọa độ chỉ có ở sân mới, sau đó mở
bản cũ để xác nhận hồ sơ còn nguyên và vị trí không hợp lệ về điểm xuất phát.

[Ảnh mặc định desktop](evidence/desktop-palace-default.jpg) ·
[Ảnh mặc định 375 px](evidence/375-palace-default.jpg)

Chromium 16/16 PASS trên desktop và 375 px mô phỏng: đường qua Bắc Hải,
tiếp cận cổng từ xa, đi hai chiều, đúng điểm trở về, Hứa Lan, tủ kính,
tải lại offline và tham số tương thích. Không dùng kết quả này để xác nhận
thiết bị thật hoặc API nội dung trên production.

Bài hành trình đủ 10 khu chạy bổ sung có timeout desktop trước khi đến
Cố Cung, ở chặng Hutong → nhà hàng: trace còn cách điểm cửa khoảng bốn
đơn vị tại giới hạn 15 giây. Không đổi Hutong hoặc nới timeout trong batch
Cố Cung; kết quả này tách riêng với 16 ca Palace/Bắc Hải đã đạt.
Hành trình đủ 10 khu trên 375 px PASS. Ca bấm trực tiếp vào biển ở Bắc Hải
bản cũ, vào Cố Cung mặc định rồi trở đúng điểm Bắc Hải bản cũ PASS cả desktop
và 375 px. Tổng nhóm bổ sung: 3 PASS, 1 FAIL (chặng desktop ở trên).

Tích hợp trên `502269d`: build/typecheck, lint, 203 unit tests và 6/6 ca Chromium + Worker chạy tuần tự đã đạt trên desktop/375 px, gồm cả hành trình mười khu. Lượt desktop Hutong → nhà hàng trước đó đã chạy lại nguyên vẹn và đạt, không tăng timeout.
