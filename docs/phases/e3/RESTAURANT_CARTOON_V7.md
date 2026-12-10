# E3 · Nhà hàng Bắc Kinh: đưa bản Cartoon v7 vào mã nguồn

Bản v7 đã duyệt: `5165739ec01c40da9b4a2b299aa0d96d510dee01` trên Site
thử riêng. Bản tích hợp giữ giao diện và tương tác v7, không bật mặc định
cho bản chính hay áp dụng các tương tác đời sống sang map khác.

- `?visual-style=cartoon` dùng chung với danh sách map trong bản thử E3,
  chỉ bật nghệ thuật và tính năng v7 của nhà hàng tại đúng map nhà hàng.
- `?visual-pilot=restaurant-b` vẫn dùng được. `?visual-pilot=restaurant-original`
  giữ đồ họa layered đang có dù có tham số Cartoon. `?restaurant=legacy` ưu
  tiên cao nhất và dùng trình dựng trước đây. Không có tham số thì giữ cũ.
- Camera zoom, chạy/nhảy, ghế, chào NPC, bảng gọi món/thanh toán, ảnh đồ ăn,
  vật dụng WebP và các điểm bám sàn lấy từ bản v7. Bảng gọi món nổi trong
  map, nên mở thực đơn hoặc hóa đơn không làm cuộn trang.
- Ví chỉ trừ tại đúng nhà hàng qua sổ cái chung; hóa đơn lưu và nhận diện
  mã giao dịch để tránh trừ lại khi tải lại. Không đổi cơ chế tài khoản,
  Worker/D1, nội dung học hay cách chuyển map.

## Kiểm tra trước phát hành

Build/kiểm tra TypeScript/release schema: đạt. Node `tests/restaurant-*.test.ts`:
27 ca đạt. Chromium desktop 1280 px và mobile giả lập 375 px: cả hai bước vào
bản thử dùng tham số chung, bấm ghế, mở thực đơn không đẩy trang, zoom, chọn
món/ăn, lưu hóa đơn/tải lại, thanh toán một lần, đứng dậy và tương tác chào,
sau đó quay về đồ họa layered cũ và legacy. Dùng bản build tĩnh tại máy;
chưa thử thiết bị thật hoặc Worker trực tiếp. Không triển khai production.

Tái lập bản review cục bộ (không có tác vụ deploy):

```sh
npm run build
node --test tests/restaurant-*.test.ts
node review/package-review.mjs . /tmp/lingotrip-restaurant-preview
node review/verify-restaurant-life.mjs /tmp/lingotrip-restaurant-preview/dist
```

Kiểm thử Chromium sử dụng `/tmp/chromium` theo thiết lập của lần kiểm thử.
