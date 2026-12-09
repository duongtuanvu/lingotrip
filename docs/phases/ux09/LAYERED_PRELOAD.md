# UX09-B04 · Tải hình khi mở bản đồ

Phaser dùng cùng lựa chọn bố cục cho lúc tải tài nguyên và lúc dựng cảnh.
Hutong, Bắc Hải và sân hướng dẫn nay không yêu cầu ảnh nền phối cảnh cũ
khi dùng renderer 2.5D. Các tham số chuyển về renderer cũ vẫn dùng đúng
ảnh nền cũ. Mọi cảnh 2.5D tiếp tục dùng atlas bước đi chung; đồ họa và
atlas riêng của NPC chợ chỉ tải cho cảnh chợ, nơi NPC động được khởi tạo.

Ba file WebP không còn được yêu cầu bởi scene loader ở chế độ 2.5D:

| Bản đồ | Ảnh nền cũ | Byte của file |
| --- | --- | ---: |
| Hutong | `/art/chibi/world/hutong.webp` | 89.876 |
| Bắc Hải | `/art/chibi/world/beihai.webp` | 93.222 |
| Sân hướng dẫn | `/art/chibi/world/courtyard.webp` | 85.406 |
| Tổng ba file | | 268.504 |

Đây là dung lượng của các file ảnh riêng lẻ, không phải mức giảm ròng
khi mở ứng dụng. Khi tải lạnh, cảnh 2.5D có thể yêu cầu atlas bước đi dùng
chung (139.668 byte) nếu texture chưa có. Không thay đổi danh sách cache
hoặc chính sách service worker, do đó không suy ra dung lượng tải lúc PWA
cài cache, thời gian chạy, FPS hay RAM từ những số liệu này.

## Xác minh

- Local build/typecheck, lint, 205 unit test: PASS.
- Chromium 14/14 trên desktop và viewport 375 px: mỗi bản đồ 2.5D không
  yêu cầu ảnh nền cũ, tải atlas bước đi một lần, vẫn mở được hộp thoại
  bằng bấm/chạm NPC; mỗi chế độ legacy yêu cầu đúng một ảnh, số byte
  trong thân HTTP khớp file WebP. Cảnh chợ vẫn yêu cầu bộ hình riêng.
- Tắt service worker trong kiểm tra mạng để quan sát riêng các request
  từ scene loader. Browser dùng nội dung đóng gói, không xác minh API
  ngôn ngữ, hiệu năng sản xuất hoặc điện thoại thật.

## Kiểm thử

14 ca Chromium desktop và 375 px trên nhánh kiểm thử chạy với Service Worker bị tắt có chủ đích. Các ca xác nhận số request, dung lượng HTTP của từng nền phối cảnh ở chế độ cũ, cảnh 2.5D bỏ đúng nền đó, atlas bước đi chung tải một lần và tương tác với NPC hiện đúng hộp thoại. Không dùng bộ này để xác nhận API học liệu hoặc tốc độ tải trên thiết bị thật.

Tích hợp trên `c1dbce7`: build/typecheck, lint, 205 unit test và 20/20 ca Chromium + Worker local đã đạt. Trong đó 14 ca kiểm tra request/renderer và 6 ca offline qua các bản đồ. Không đo tốc độ thực của iPhone hoặc thay đổi tổng dung lượng PWA cache.
