# UX09-B11 · Giữ tài nguyên qua nhiều lượt đổi cảnh

## Cách tái hiện

Node 24 và Chromium theo lockfile dự án. Chạy `npm ci` và `npm run build`
ở checkout muốn kiểm tra. Trong một terminal, mở bản build cục bộ:
`npm exec -- vite preview --host 127.0.0.1`. Ở terminal khác:

    LT_TOUR_ORIGIN=http://127.0.0.1:4173 LT_TOUR_SOURCE="$(git rev-parse HEAD)" \
      LT_TOUR_CYCLES=22 LT_TOUR_WARMUP=3 \
      node scripts/check-market-scene-retention.mjs > scene-retention-soak.jsonl

Có thể đặt `CHROMIUM_BIN` nếu dùng Chromium cục bộ thay cho bản do
Playwright quản lý. Script mặc định 22 chu kỳ đo, 3 chu kỳ làm nóng,
giới hạn lần lượt 1–60 và 1–10. Chế độ ít chu kỳ chỉ hữu ích để chẩn
đoán harness; không thay cho phép đo dài. Script dùng renderer mặc định,
không gọi API production.

## Phương pháp

- Một trình duyệt Chromium headless, context nối tiếp: desktop 1280 ×
  900 dùng chuột và 375 × 812 mô phỏng điện thoại dùng chạm, DPR 1.
  Dùng hồ sơ mới cho từng context, bật giảm chuyển động, chặn service
  worker để không trộn cache PWA vào phép đo.
- Mỗi vòng dùng nút **Tương tác quanh đây** và chọn lối về Hutong, sau đó
  chọn lối trở lại chợ. Đây là thao tác qua UI và portal thật, không gọi
  trực tiếp hàm đổi cảnh hoặc nạp lại trang; không đo quãng đường mỗi vòng.
- Sau mỗi nửa vòng, chờ xác nhận tên cảnh, renderer 2.5D, đúng một
  canvas và điều khiển sẵn sàng. Khi trở lại chợ, chờ 225 ms, yêu cầu
  V8 thu gom rác rồi lấy `JSHeapUsedSize`, `Nodes`, `Documents`
  qua Chrome DevTools Protocol và đếm phần tử DOM đang gắn trực tiếp.
- JSONL ghi riêng mẫu làm nóng và đo; phần tổng hợp loại trừ làm nóng.
  Báo cáo đầu/cuối, min/max, chênh giữa trung vị 5 chu kỳ đầu/cuối và độ
  dốc hồi quy tuyến tính theo chu kỳ. Không đặt ngưỡng RAM như tiêu chí
  nghiệm thu khi chưa có mốc so sánh đủ dài.
- JS heap sau GC không bao gồm toàn bộ bộ nhớ texture, native, GPU,
  worker hoặc tiến trình khác. Số `Nodes` và `Documents` do CDP cung
  cấp không đồng nghĩa số phần tử đang hiển thị; phép đếm DOM trực tiếp
  được ghi riêng. Host chia sẻ; không suy ra hiệu năng trên điện thoại
  thật, WebKit/Safari, hoặc kết luận game không rò bộ nhớ.


## Kết quả đo cục bộ

Mã gameplay: `101d88018b0aacfbe83b27bc18cb7267eb834a6d` (#162), cộng
harness của batch này; không phải bản #164. Đo ngày 2026-12-09 trên Linux
6.18.64 x64, Node 24.22.3, Chromium Headless Shell **140.0.7339.186**,
9 luồng CPU khả dụng, khoảng 9,7 GiB RAM. Host load trung bình 1 phút
khi bắt đầu: 2,28; khi kết thúc desktop: 3,34; khi kết thúc 375 px: 3,21.
Vite Preview cục bộ cổng 4254. Không khởi động Worker; không đổi app, dữ
liệu hay cấu hình production.

| Viewport | Vòng đo / làm nóng | Thời lượng context | Heap sau GC đầu → cuối | Chênh trung vị 5 đầu → 5 cuối | Độ dốc heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 900 | 22 / 3 | 40,51 s | 9.857.572 → 10.148.604 B | +493.040 B | +27.455 B/vòng |
| 375 × 812 mô phỏng chạm | 22 / 3 | 42,62 s | 9.869.080 → 10.111.636 B | +494.024 B | +26.931 B/vòng |

Tổng 88 lượt đổi cảnh thuộc phép đo, 100 lượt nếu kể làm nóng; tất cả giữ
đúng một canvas sau mỗi lần chuyển và không có lỗi trang chưa xử lý.
Trong 22 mẫu quay về chợ mỗi viewport, CDP ghi cố định 1.054 node và 43
document; đếm trực tiếp 134 phần tử DOM đang gắn vào tài liệu chính.

Heap sau GC tăng khoảng **0,47 MiB** theo chênh trung vị đầu/cuối ở cả hai
viewport trong lần đo này; không tuyên bố đã ổn định hay không rò bộ nhớ.
Cần thêm nhiều lượt chạy, heap snapshot/đường giữ tham chiếu khi cần
phân biệt cache hợp lệ với giữ đối tượng ngoài dự kiến, và theo dõi bộ
nhớ đồ họa riêng. Đây không phải benchmark FPS hoặc phần cứng thật.

Build/typecheck, kiểm tra cú pháp Node, Prettier và ESLint cho script PASS.
Benchmark thoát mã 0; [53 dòng JSONL nguyên bản](evidence/scene-retention-soak-chromium.jsonl)
gồm cấu hình, 50 mẫu (cả làm nóng) và hai bản tổng hợp.
