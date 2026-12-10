# E3 · Theo dõi triển khai theo map

**Nhật ký lịch sử của 16 PR theo map.** Bản v4 đã vào main qua [#266](https://github.com/duongtuanvu/lingotrip/pull/266); xem [checklist E3 chính thức](../../ROADMAP.md#phase-e3-checklist-batch) cho tình trạng hiện tại. Bảng dưới giữ nguyên mốc mở nhánh, không phải danh sách PR đang chờ.
Phương án cũ vẫn là mặc định. `?visual-style=cartoon` dùng chung khi tích hợp.
Chủ dự án đã duyệt mở rộng từng map, không cấp quyền phát hành production.
Các PR được tạo từ main #247 `071950ff4b7ce40cf44bd2c23e22b28aa78704a2`.

| Map                | PR                                                        | Commit đầu nhánh tại thời điểm ghi |
| ------------------ | --------------------------------------------------------- | ---------------------------------- |
| Chợ Bắc Kinh       | [#250](https://github.com/duongtuanvu/lingotrip/pull/250) | `072b2c365a24`                     |
| Sảnh khách sạn     | [#251](https://github.com/duongtuanvu/lingotrip/pull/251) | `0ed6e067e077`                     |
| Ga Đông Trực Môn   | [#249](https://github.com/duongtuanvu/lingotrip/pull/249) | `ddb3f50d7b1c`                     |
| Phố Đông Thành     | [#254](https://github.com/duongtuanvu/lingotrip/pull/254) | `36d7b9496e50`                     |
| Phòng khách sạn    | [#255](https://github.com/duongtuanvu/lingotrip/pull/255) | `7dfe10a5300b`                     |
| Cửa hàng tiện lợi  | [#253](https://github.com/duongtuanvu/lingotrip/pull/253) | `c68c295a0d83`                     |
| Ngõ Hutong         | [#252](https://github.com/duongtuanvu/lingotrip/pull/252) | `5fc3d67f81fe`                     |
| Sân bay Bắc Kinh   | [#258](https://github.com/duongtuanvu/lingotrip/pull/258) | `89bcd457585a`                     |
| Khoang tàu         | [#257](https://github.com/duongtuanvu/lingotrip/pull/257) | `35e8c009d7bf`                     |
| Công viên Bắc Hải  | [#256](https://github.com/duongtuanvu/lingotrip/pull/256) | `fd91bec84f4d`                     |
| Sân Cố Cung        | [#259](https://github.com/duongtuanvu/lingotrip/pull/259) | `d05127668322`                     |
| Ga tàu điện London | [#260](https://github.com/duongtuanvu/lingotrip/pull/260) | `6e4132c9c82e`                     |
| Sân hướng dẫn      | [#261](https://github.com/duongtuanvu/lingotrip/pull/261) | `3f5e9b6fcbda`                     |
| Ga Hoa Giấy        | [#262](https://github.com/duongtuanvu/lingotrip/pull/262) | `4ee495efb2cd`                     |
| Cà phê London      | [#263](https://github.com/duongtuanvu/lingotrip/pull/263) | `365bebfe2b89`                     |
| Nhà hàng v7        | [#264](https://github.com/duongtuanvu/lingotrip/pull/264) | `01d9f247d66f`                     |

Mỗi PR có hồ sơ kiểm thử riêng. Các màn hình laptop và thiết bị giả lập 375 px
đạt theo các phạm vi ghi trong PR, không suy thành đã kiểm tra điện thoại thật.
Bản ghép local đầu tiên kiểm tra bốn cửa thực tế từ Đông Thành (khách sạn,
cửa hàng, ga tàu, Hutong) và quay lại, trong Cartoon và ở hai viewport (8 ca).
Bản ghép toàn bộ qua 60 test Node đúng phạm vi. Không thay Worker/D1.

## Khi nhận quyền merge mà không phát hành

- Mỗi PR tiếp tục nhắm main. Không force-push, không tắt CI, không bỏ bảo vệ.
- Các PR chợ/sảnh/phòng/sân bay/café/nhà hàng cùng có hunk ở `scene.ts`;
  hợp nhất ba phía so từ #247 và giữ cả hai nhánh tại nơi cảnh tiếp giáp.
  Chợ và nhà hàng cũng thêm nhánh độc lập vào `layered-market.ts`; giữ lựa chọn
  vật liệu chợ và tham số camera nhà hàng. Các hunk đã được ghép và kiểm thử
  trong bản xem riêng, chưa giải quyết conflict trên nhánh main thật.
- Không merge nếu cấu hình Cloudflare có thể đưa code vào production khi cập nhật
  main. Tách phê duyệt phát hành và kiểm chứng iPhone/Safari/thiết bị thật.

## Bản ghép 16 map (xem riêng)

- Gói 16 map đã chạy chung: build, TypeScript, 60 Node; đổi Cartoon/Bản cũ và tải đủ 16 map thật ở Chromium desktop lẫn 375 px, gồm hai trải nghiệm lưu riêng Bắc Kinh/London. Luồng nhà hàng v7 trên chính gói này đã qua lại: gọi món, bảng không cuộn trang, thanh toán một lần, chào/bắt tay và trở về bản cũ.
- SHA gói xem riêng: `69a8116536a842e8b61cc1dea12cd1c1b46f7b32`. Bản ghép không phải commit main, không cho biết trạng thái Worker hay điện thoại thật.
