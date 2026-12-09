# UX09-B19 · Chỉ tải atlas cần dùng khi mở sân bay

Baseline đã kiểm tra: main #172, `4a48115c9f7babd7a127405020c7dcf67a2cc62c`.

Chế độ 2.5D của sân bay PEK tự dựng cổng nhà ga và bồn cây từ các khối
nội thất có sẵn. Hai atlas `beijing-today.webp` và `landmarks.webp`
không cần thiết trong cảnh này. Phaser vẫn tải atlas `city-cast.webp`
cho các nhân vật đến sân bay và giữ nguyên cách tải của chế độ
`?airport=legacy` và các bản đồ còn lại. Khi chuyển map, loader của
bản đồ tới vẫn có thể yêu cầu hai atlas đó. Không thay đổi vị trí,
sprite, hình học, hoặc chính sách cache của service worker.

| Bỏ khỏi lượt mở riêng cảnh PEK 2.5D | Byte ảnh |
| ----------------------------------- | -------: |
| `beijing-today.webp`                |  208.282 |
| `landmarks.webp`                    |  224.588 |
| Tổng                                |  432.870 |

Phép thử mới chặn service worker để chỉ quan sát yêu cầu của cảnh.
Trên Chromium desktop và 375 px, hai case 2.5D đỏ trên bản cũ, còn hai
case legacy đạt. Tắt hai lượt tải ở Phaser không đồng nghĩa giảm dung
lượng tải lúc PWA cài cache hay tăng FPS. Bộ kiểm kê gói offline vẫn
đủ 14 cặp map, 152 tệp và URL precache như trước.

## Kiểm tra local

- Build (bao gồm typecheck), lint/format phần sửa, và kiểm kê offline: PASS.
- 34/34 ca Chromium desktop và 375 px: sân bay mới/legacy, hành lý,
  Airport Express, taxi, kiểm tra tải ở cảnh khác và các hành trình offline.
  Chạy bản preview tĩnh; không kiểm tra API phát hành bài học ở lượt này.
- 12/12 lượt đo theo kịch bản B18: mỗi lượt mở lạnh thấy 42 mục tải
  thay vì 44, và 2.340.832 byte thay vì 2.773.905 byte trước lần vẽ
  đầu (loopback không nén, so với mốc B18). Đây không phải số byte
  Cloudflare. Kết quả thời gian desktop không đồng nhất với 375 px,
  nên không kết luận mở game nhanh hơn. Safari và thiết bị thật chưa thử.

[Ảnh sân bay desktop](evidence/airport-atlas-desktop.jpg) ·
[Ảnh sân bay 375 px](evidence/airport-atlas-375.jpg).
