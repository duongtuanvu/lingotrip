# E3 · Hồ sơ chuẩn bị triển khai theo map

**Trạng thái: WAITING_USER_APPROVAL (Gate 3).** Đây là hồ sơ trước khi triển khai, không thay mặc định map, không đổi game đang chạy, không cấp quyền phát hành. V7 ở preview riêng; không nhập nguyên gói web tĩnh vào repo.

## Phần tái sử dụng và phần phải tách

- Giữ quyết định renderer tại [scene-layout.ts](../../../apps/web/src/scene-layout.ts), để preload và create dùng cùng bộ điều kiện. Không đổi engine Phaser 2.5D.
- Chợ đã có geometry, lối đi và trạm cân/đóng gói trong [market-floor-plan.ts](../../../apps/web/src/market-floor-plan.ts). [Registry](../../../apps/web/src/world-art-registry.ts) chỉ điều khiển cách hiển thị; không được lấy kích thước sprite làm vùng va chạm.
- Tái sử dụng màu, chất liệu, bóng tiếp đất, cách dựng vật dụng nhận diện được và mẫu bảng nổi theo tọa độ camera. Không đưa món, ví nhà hàng, bắt tay theo NPC hoặc điều kiện riêng của nhà hàng vào mọi map. Chuyển tính năng dùng chung và nội dung từng map thành hai việc riêng.

## Thứ tự đề xuất khi được phép

| Batch | Phạm vi | Kiểm tra trọng tâm |
|---|---|---|
| E3-01 · Chợ Bắc Kinh | Áp dụng vật liệu sáng, bóng và độ nét trên nhóm cân/đóng gói và quầy hàng; tạo variant opt-in. Giữ nhận dạng từng nhóm sản phẩm và lối đi chợ. | Direct click/touch, phân biệt vật dụng, đi vòng quầy, vật thể động, đơn hàng và nhặt/trả đồ, cổng Hutong, tọa độ sau khi mở lại. |
| E3-02 · Khách sạn | Áp dụng sảnh trước, phòng sau; kiểm điểm chạm sàn của quầy, ghế sofa và thang máy. | Vào/ra đúng cửa, lễ tân, lên phòng và đọc save cũ ở sảnh/phòng; không làm tắc lúc qua cửa. |
| E3-03 · Ga tàu | Tách máy bán vé, cổng soát vé và khu lên tàu theo chức năng và màu. | Mua vé, cửa sân ga/toa, quay lại đúng chỗ, trao đổi đúng NPC và tải lại offline. |

Các map còn lại chỉ mở rộng sau khi xác nhận mẫu chợ. Mỗi map giữ World/NPC/Entity/Portal/Quest ID, locale, dữ liệu học và tọa độ liên kết. Đối chiếu cùng góc camera trên desktop/375 px, kiểm vùng chạm, tuyến đường, depth/occlusion, tải lại save, lỗi asset và khả năng quay về bản cũ mà không reset game. Chạy test đúng phạm vi từng nhánh; không dùng lại số liệu thiết bị thật chưa có. Gate 3 không cấp quyền production.
